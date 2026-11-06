package com.hugodearaujo.painel.moradores;

import java.text.Normalizer;
import java.time.OffsetDateTime;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.Comparator;
import java.util.List;
import java.util.Locale;
import java.util.UUID;

import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.hugodearaujo.painel.comum.ApiException;
import com.hugodearaujo.painel.comum.Auditoria;
import com.hugodearaujo.painel.comum.Telefones;
import com.hugodearaujo.painel.predio.PredioService;

/**
 * Moradores de um condomínio, gravados como o portal grava: perfil (public.profiles), residência
 * (condomino_residencias) e papel condomino. O telefone vai na máscara do portal e é comparado
 * pela forma canônica do bot, então o morador é reconhecido quando escreve no WhatsApp.
 */
@Service
public class MoradoresService {

    public record MoradorLinha(UUID userId, String nome, String telefone, List<String> unidades, boolean usouSophia,
                               OffsetDateTime ultimoDialogoEm, boolean temLogin) {
    }

    private static final String LINHAS = """
            select p.user_id, p.full_name, p.phone,
                   array_agg(distinct cr.unidade) as unidades,
                   exists (select 1 from auth.users u where u.id = p.user_id) as tem_login,
                   (exists (select 1 from public.requerimentos r
                             where r.condominio_id = :cid and r.tipo = 'mediacao' and r.requerente_id = p.user_id)
                    or exists (select 1 from public.conversas c join public.requerimentos r on r.id = c.requerimento_id
                                where r.condominio_id = :cid and r.tipo = 'mediacao' and c.tipo = 'usuario'
                                  and c.user_id = p.user_id)) as usou,
                   (select max(r.created_at) from public.requerimentos r
                     where r.condominio_id = :cid and r.tipo = 'mediacao'
                       and (r.requerente_id = p.user_id or r.requerido_id = p.user_id)) as ultimo
              from public.condomino_residencias cr
              join public.profiles p on p.user_id = cr.user_id
             where cr.condominio_id = :cid %s
             group by p.user_id, p.full_name, p.phone
            """;

    private final JdbcClient jdbc;
    private final Auditoria auditoria;

    public MoradoresService(JdbcClient jdbc, Auditoria auditoria) {
        this.jdbc = jdbc;
        this.auditoria = auditoria;
    }

    public List<MoradorLinha> listar(UUID cid, String busca, String unidade) {
        List<MoradorLinha> todos = new ArrayList<>(jdbc.sql(LINHAS.formatted("")).param("cid", cid)
                .query((rs, n) -> linha(rs)).list());
        if (unidade != null && !unidade.isBlank()) {
            String u = unidade.trim();
            todos.removeIf(m -> m.unidades().stream().noneMatch(x -> x.equalsIgnoreCase(u)));
        }
        if (busca != null && !busca.isBlank()) {
            String b = semAcento(busca.trim());
            String digitos = Telefones.digitos(busca);
            todos.removeIf(m -> !(semAcento(m.nome()).contains(b)
                    || m.unidades().stream().anyMatch(x -> semAcento(x).contains(b))
                    || (digitos.length() >= 3 && Telefones.digitos(m.telefone()).contains(digitos))));
        }
        todos.sort(Comparator.comparing((MoradorLinha m) -> m.unidades().isEmpty() ? "" : m.unidades().getFirst(),
                        PredioService::natural)
                .thenComparing(m -> semAcento(m.nome())));
        return todos;
    }

    public MoradorLinha morador(UUID cid, UUID userId) {
        return jdbc.sql(LINHAS.formatted("and cr.user_id = :u")).param("cid", cid).param("u", userId)
                .query((rs, n) -> linha(rs)).optional()
                .orElseThrow(() -> ApiException.naoEncontrado("Morador"));
    }

    /** Perfil novo + residência + papel condomino, numa transação. Sem login: ele usa a SophIA pelo WhatsApp. */
    @Transactional
    public MoradorLinha criar(UUID cid, UUID autor, String nome, String unidade, String telefone) {
        String n = nome(nome);
        String tel = telefoneObrigatorio(telefone);
        String u = unidadeAtiva(cid, unidade);
        travar(cid, u);
        exigirTelefoneLivre(cid, u, tel, null);
        auditoria.como(autor);
        UUID userId = jdbc.sql("""
                insert into public.profiles (user_id, full_name, phone) values (gen_random_uuid(), :n, :t)
                returning user_id
                """).param("n", n).param("t", tel).query(UUID.class).single();
        jdbc.sql("insert into public.condomino_residencias (user_id, condominio_id, unidade) values (:u, :c, :unid)")
                .param("u", userId).param("c", cid).param("unid", u).update();
        jdbc.sql("insert into public.user_roles (user_id, role) values (:u, 'condomino') on conflict (user_id, role) do nothing")
                .param("u", userId).update();
        return morador(cid, userId);
    }

    @Transactional
    public MoradorLinha editar(UUID cid, UUID autor, UUID userId, String nome, String telefone) {
        MoradorLinha atual = morador(cid, userId);
        String n = nome(nome);
        String tel = null;
        if (telefone != null && !telefone.isBlank()) {
            tel = Telefones.mascara(telefone);
            if (tel == null) {
                throw ApiException.invalido("telefone", Telefones.MENSAGEM_INVALIDO);
            }
            for (String u : atual.unidades()) {
                travar(cid, u);
                exigirTelefoneLivre(cid, u, tel, userId);
            }
        }
        auditoria.como(autor);
        jdbc.sql("update public.profiles set full_name = :n, phone = :t, updated_at = now() where user_id = :u")
                .param("n", n).param("t", tel).param("u", userId).update();
        return morador(cid, userId);
    }

    @Transactional
    public MoradorLinha adicionarUnidade(UUID cid, UUID autor, UUID userId, String unidade) {
        MoradorLinha atual = morador(cid, userId);
        String u = unidadeAtiva(cid, unidade);
        if (atual.unidades().contains(u)) {
            throw new ApiException(HttpStatus.CONFLICT, "Esse morador já está nessa unidade.");
        }
        travar(cid, u);
        String tel = telefoneDe(userId);
        if (tel != null && !tel.isBlank()) {
            exigirTelefoneLivre(cid, u, tel, userId);
        }
        auditoria.como(autor);
        jdbc.sql("""
                insert into public.condomino_residencias (user_id, condominio_id, unidade) values (:u, :c, :unid)
                on conflict (user_id, condominio_id, unidade) do nothing
                """).param("u", userId).param("c", cid).param("unid", u).update();
        return morador(cid, userId);
    }

    /** Tira a residência; o perfil fica (pode morar em outra unidade ou em outro condomínio). */
    @Transactional
    public void removerUnidade(UUID cid, UUID autor, UUID userId, String unidade) {
        auditoria.como(autor);
        int n = jdbc.sql("delete from public.condomino_residencias where user_id = :u and condominio_id = :c and unidade = :unid")
                .param("u", userId).param("c", cid).param("unid", unidade).update();
        if (n == 0) {
            throw ApiException.naoEncontrado("Morador nessa unidade");
        }
    }

    // ---------- regras ----------

    private static String nome(String nome) {
        String n = nome == null ? "" : nome.trim().replaceAll("\\s+", " ");
        if (n.length() < 2 || n.length() > 120) {
            throw ApiException.invalido("nome", "Informe o nome (de 2 a 120 caracteres).");
        }
        return n;
    }

    private static String telefoneObrigatorio(String telefone) {
        String t = Telefones.mascara(telefone);
        if (t == null) {
            throw ApiException.invalido("telefone", Telefones.MENSAGEM_INVALIDO);
        }
        return t;
    }

    /** A unidade tem de existir no condomínio e estar ativa. Devolve o nome como está cadastrado. */
    private String unidadeAtiva(UUID cid, String unidade) {
        if (unidade == null || unidade.isBlank()) {
            throw ApiException.invalido("unidade", "Escolha a unidade.");
        }
        record U(String nome, boolean ativa) {
        }
        List<U> achadas = jdbc.sql("""
                select nome_numero, ativo from public.unidades
                 where condominio_id = :c and lower(trim(nome_numero)) = lower(trim(:u))
                 order by (nome_numero = :u) desc, ativo desc
                """).param("c", cid).param("u", unidade)
                .query((rs, n) -> new U(rs.getString(1), rs.getBoolean(2))).list();
        if (achadas.isEmpty()) {
            throw ApiException.invalido("unidade", "Essa unidade não existe neste condomínio.");
        }
        if (!achadas.getFirst().ativa()) {
            throw ApiException.invalido("unidade", "Essa unidade está desativada.");
        }
        return achadas.getFirst().nome();
    }

    /** 409 se outro morador da unidade já tem esse telefone (comparando como o bot compara). */
    private void exigirTelefoneLivre(UUID cid, String unidade, String telefone, UUID excetoUserId) {
        List<String> telefones = jdbc.sql("""
                select p.phone from public.condomino_residencias cr join public.profiles p on p.user_id = cr.user_id
                 where cr.condominio_id = :c and cr.unidade = :u and p.phone is not null
                   and (cast(:exceto as uuid) is null or cr.user_id <> cast(:exceto as uuid))
                """).param("c", cid).param("u", unidade).param("exceto", excetoUserId == null ? null : excetoUserId.toString())
                .query(String.class).list();
        if (telefones.stream().anyMatch(t -> Telefones.mesmo(t, telefone))) {
            throw new ApiException(HttpStatus.CONFLICT, "A unidade " + unidade + " já tem um morador com esse telefone.",
                    java.util.Map.of("telefone", "Já cadastrado nesta unidade."));
        }
    }

    private String telefoneDe(UUID userId) {
        return jdbc.sql("select phone from public.profiles where user_id = :u").param("u", userId)
                .query(String.class).optional().orElse(null);
    }

    /** Evita dois cadastros simultâneos do mesmo telefone na mesma unidade. */
    private void travar(UUID cid, String unidade) {
        jdbc.sql("select pg_advisory_xact_lock(hashtextextended(:k, 0))")
                .param("k", "painel:unidade:" + cid + ":" + unidade.toLowerCase(Locale.ROOT))
                .query((rs, n) -> 1).list();
    }

    private static MoradorLinha linha(java.sql.ResultSet rs) throws java.sql.SQLException {
        String[] unidades = (String[]) rs.getArray("unidades").getArray();
        List<String> lista = new ArrayList<>(Arrays.asList(unidades));
        lista.removeIf(java.util.Objects::isNull);
        lista.sort(PredioService::natural);
        return new MoradorLinha(rs.getObject("user_id", UUID.class), rs.getString("full_name"),
                Telefones.exibir(rs.getString("phone")), lista, rs.getBoolean("usou"),
                rs.getObject("ultimo", OffsetDateTime.class), rs.getBoolean("tem_login"));
    }

    static String semAcento(String s) {
        if (s == null) {
            return "";
        }
        return Normalizer.normalize(s, Normalizer.Form.NFD).replaceAll("\\p{M}", "").toLowerCase(Locale.ROOT);
    }
}
