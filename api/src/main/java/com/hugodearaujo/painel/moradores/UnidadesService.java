package com.hugodearaujo.painel.moradores;

import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.UUID;

import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.hugodearaujo.painel.comum.ApiException;
import com.hugodearaujo.painel.comum.Auditoria;
import com.hugodearaujo.painel.predio.PredioService;

/** Cadastro de unidades (public.unidades), igual nas áreas do síndico e da ODRCon. */
@Service
public class UnidadesService {

    public static final Set<String> TIPOS = Set.of("Apartamento", "Casa", "Outro");

    public record UnidadeLinha(String nome, String tipo, boolean ativa, int moradores) {
    }

    private final JdbcClient jdbc;
    private final Auditoria auditoria;

    public UnidadesService(JdbcClient jdbc, Auditoria auditoria) {
        this.jdbc = jdbc;
        this.auditoria = auditoria;
    }

    public List<UnidadeLinha> listar(UUID cid) {
        List<UnidadeLinha> lista = new ArrayList<>(jdbc.sql("""
                select u.nome_numero, u.tipo::text, u.ativo,
                       (select count(distinct cr.user_id) from public.condomino_residencias cr
                         where cr.condominio_id = u.condominio_id and cr.unidade = u.nome_numero) as moradores
                  from public.unidades u
                 where u.condominio_id = :c
                """).param("c", cid)
                .query((rs, n) -> new UnidadeLinha(rs.getString(1), rs.getString(2), rs.getBoolean(3), rs.getInt(4)))
                .list());
        lista.sort((a, b) -> PredioService.natural(a.nome(), b.nome()));
        return lista;
    }

    /**
     * Cria as que não existem e reativa as desativadas; as que já estão ativas ficam como estão.
     * Nomes repetidos (sem diferenciar maiúsculas) contam uma vez.
     */
    @Transactional
    public List<UnidadeLinha> criar(UUID cid, UUID autor, List<String> nomes, String tipo) {
        if (tipo == null || !TIPOS.contains(tipo)) {
            throw ApiException.invalido("tipo", "Escolha o tipo: Apartamento, Casa ou Outro.");
        }
        Map<String, String> novos = normalizar(nomes);
        auditoria.como(autor);
        jdbc.sql("select pg_advisory_xact_lock(hashtextextended(:k, 0))").param("k", "painel:unidades:" + cid)
                .query((rs, n) -> 1).list();
        Map<String, Boolean> existentes = new LinkedHashMap<>();
        jdbc.sql("select nome_numero, ativo from public.unidades where condominio_id = :c").param("c", cid)
                .query((rs, n) -> existentes.merge(rs.getString(1).trim().toLowerCase(Locale.ROOT), rs.getBoolean(2),
                        Boolean::logicalOr))
                .list();
        for (var e : novos.entrySet()) {
            Boolean ativa = existentes.get(e.getKey());
            if (ativa == null) {
                jdbc.sql("""
                        insert into public.unidades (condominio_id, nome_numero, tipo, ativo)
                        values (:c, :n, cast(:t as public.unidade_tipo), true)
                        """).param("c", cid).param("n", e.getValue()).param("t", tipo).update();
            } else if (!ativa) {
                jdbc.sql("""
                        update public.unidades set ativo = true, updated_at = now()
                         where condominio_id = :c and lower(trim(nome_numero)) = :k
                        """).param("c", cid).param("k", e.getKey()).update();
            }
        }
        return listar(cid);
    }

    @Transactional
    public void ativar(UUID cid, UUID autor, String nome, boolean ativa) {
        auditoria.como(autor);
        int n = jdbc.sql("""
                update public.unidades set ativo = :a, updated_at = now()
                 where condominio_id = :c and nome_numero = :n
                """).param("a", ativa).param("c", cid).param("n", nome).update();
        if (n == 0) {
            throw ApiException.naoEncontrado("Unidade");
        }
    }

    /** chave (minúsculas) → nome como digitado, sem repetidos; 400 se vazio ou grande demais. */
    public static Map<String, String> normalizar(List<String> nomes) {
        if (nomes == null || nomes.isEmpty()) {
            throw ApiException.invalido("nomes", "Informe pelo menos uma unidade.");
        }
        if (nomes.size() > 2000) {
            throw ApiException.invalido("nomes", "No máximo 2000 unidades de uma vez.");
        }
        Map<String, String> m = new LinkedHashMap<>();
        for (String nome : nomes) {
            String n = nome == null ? "" : nome.trim().replaceAll("\\s+", " ");
            if (n.isEmpty()) {
                continue;
            }
            if (n.length() > 40) {
                throw ApiException.invalido("nomes", "O nome \"" + n.substring(0, 20) + "…\" passa de 40 caracteres.");
            }
            m.putIfAbsent(n.toLowerCase(Locale.ROOT), n);
        }
        if (m.isEmpty()) {
            throw ApiException.invalido("nomes", "Informe pelo menos uma unidade.");
        }
        return m;
    }
}
