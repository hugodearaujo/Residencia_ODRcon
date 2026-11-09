package com.hugodearaujo.painel.sindicos;

import java.sql.ResultSet;
import java.sql.SQLException;
import java.time.OffsetDateTime;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Repository;

import com.hugodearaujo.painel.comum.CondominioResumo;
import com.hugodearaujo.painel.comum.Telefones;
import com.hugodearaujo.painel.metricas.CarteiraRepo;
import com.hugodearaujo.painel.metricas.Tempo;

/**
 * Síndicos no banco da ODRCon: login (auth.users + auth.identities, como o GoTrue grava), perfil,
 * papel em user_roles e vínculo com o condomínio (condominios.sindico_id + condominio_sindicos).
 */
@Repository
public class SindicosRepo {

    /** Síndico = tem o papel sindico ou está vinculado a algum condomínio. */
    private static final String PESSOAS = "with " + CarteiraRepo.SINDICOS_CTE + """
            ,
            pessoas as (
              select ur.user_id from public.user_roles ur where ur.role = 'sindico'
              union
              select s.user_id from sind s
            )
            """;

    private static final String LINHAS = PESSOAS + """
            select pe.user_id,
                   coalesce(nullif(trim(p.full_name), ''), u.email, 'Síndico') as nome,
                   coalesce(u.email, '') as email, p.phone,
                   coalesce(u.created_at, p.created_at) as criado_em,
                   v.ultima_em as ultimo_acesso,
                   (select count(*) from painel.chamados ch
                     where ch.aberto_por = pe.user_id and ch.status <> 'resolvido') as chamados_abertos
              from pessoas pe
              left join public.profiles p on p.user_id = pe.user_id
              left join auth.users u on u.id = pe.user_id
              left join painel.visitas v on v.user_id = pe.user_id and v.area = 'sindico'
             where true /*filtro*/
             order by nome, pe.user_id
            """;

    private final JdbcClient jdbc;

    public SindicosRepo(JdbcClient jdbc) {
        this.jdbc = jdbc;
    }

    /** Dados de cadastro de um síndico; pendentes e condomínios entram depois. */
    record Pessoa(UUID userId, String nome, String email, String telefone, OffsetDateTime criadoEm,
                  OffsetDateTime ultimoAcesso, long chamadosAbertos) {
    }

    record Vinculo(UUID userId, CondominioResumo condominio) {
    }

    List<Pessoa> pessoas(UUID condominioId) {
        if (condominioId == null) {
            return jdbc.sql(LINHAS.replace("/*filtro*/", "")).query(SindicosRepo::pessoa).list();
        }
        return jdbc.sql(LINHAS.replace("/*filtro*/",
                        "and exists (select 1 from sind s where s.user_id = pe.user_id and s.condominio_id = :c)"))
                .param("c", condominioId).query(SindicosRepo::pessoa).list();
    }

    Optional<Pessoa> pessoa(UUID userId) {
        return jdbc.sql(LINHAS.replace("/*filtro*/", "and pe.user_id = :u")).param("u", userId)
                .query(SindicosRepo::pessoa).optional();
    }

    List<Vinculo> vinculos() {
        return jdbc.sql("with " + CarteiraRepo.SINDICOS_CTE + """

                select s.user_id, c.id, c.nome, c.cidade, c.estado as uf
                  from sind s join public.condominios c on c.id = s.condominio_id
                 order by c.nome, c.id
                """).query((rs, n) -> new Vinculo(rs.getObject("user_id", UUID.class),
                        CondominioResumo.de(rs.getObject("id", UUID.class), rs.getString("nome"),
                                rs.getString("cidade"), rs.getString("uf"))))
                .list();
    }

    boolean condominioExiste(UUID condominioId) {
        return jdbc.sql("select exists (select 1 from public.condominios where id = :c)")
                .param("c", condominioId).query(Boolean.class).single();
    }

    boolean ehSindico(UUID userId) {
        return pessoa(userId).isPresent();
    }

    /** O telefone como está gravado no perfil (sem máscara aplicada), ou null. */
    String telefoneGravado(UUID userId) {
        return jdbc.sql("select phone from public.profiles where user_id = :u").param("u", userId)
                .query(String.class).optional().orElse(null);
    }

    Optional<UUID> usuarioPorEmail(String email) {
        return jdbc.sql("select id from auth.users where lower(email) = lower(:e) order by created_at limit 1")
                .param("e", email).query(UUID.class).optional();
    }

    boolean temLogin(UUID userId) {
        return jdbc.sql("select exists (select 1 from auth.users where id = :u)")
                .param("u", userId).query(Boolean.class).single();
    }

    /**
     * Cria o login como o GoTrue (auth admin createUser com email_confirm) grava: e-mail confirmado,
     * senha bcrypt, tokens como texto vazio (o GoTrue não lê NULL nessas colunas) e a identidade
     * "email". O gatilho on_auth_user_created cria o perfil e o papel condomino.
     */
    void criarLogin(UUID userId, String email, String senha, String nome) {
        jdbc.sql("""
                insert into auth.users (instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
                                        confirmation_token, recovery_token, email_change_token_new, email_change,
                                        email_change_token_current, phone_change, phone_change_token,
                                        reauthentication_token, email_change_confirm_status,
                                        raw_app_meta_data, raw_user_meta_data, is_sso_user, is_anonymous,
                                        created_at, updated_at)
                values ('00000000-0000-0000-0000-000000000000', :id, 'authenticated', 'authenticated', :email,
                        extensions.crypt(:senha, extensions.gen_salt('bf', 10)), now(),
                        '', '', '', '', '', '', '', '', 0,
                        '{"provider": "email", "providers": ["email"]}'::jsonb,
                        jsonb_build_object('full_name', cast(:nome as text), 'email_verified', true),
                        false, false, now(), now())
                """).param("id", userId).param("email", email).param("senha", senha).param("nome", nome).update();
        jdbc.sql("""
                insert into auth.identities (provider_id, user_id, identity_data, provider, last_sign_in_at,
                                             created_at, updated_at)
                values (cast(:id as text), :id,
                        jsonb_build_object('sub', cast(:id as text), 'email', cast(:email as text),
                                           'email_verified', false, 'phone_verified', false),
                        'email', now(), now(), now())
                """).param("id", userId).param("email", email).update();
    }

    void trocarSenha(UUID userId, String senha) {
        jdbc.sql("""
                update auth.users
                   set encrypted_password = extensions.crypt(:senha, extensions.gen_salt('bf', 10)), updated_at = now()
                 where id = :u
                """).param("senha", senha).param("u", userId).update();
    }

    /** Grava nome e telefone; com {@code sobrescrever} = false só cria o perfil se não existir. */
    void gravarPerfil(UUID userId, String nome, String telefone, boolean sobrescrever) {
        jdbc.sql("""
                insert into public.profiles (user_id, full_name, phone) values (:u, :nome, :tel)
                on conflict (user_id) do
                """ + (sobrescrever ? " update set full_name = excluded.full_name, phone = excluded.phone, updated_at = now()"
                        : " nothing"))
                .param("u", userId).param("nome", nome).param("tel", telefone).update();
        if (sobrescrever) {
            jdbc.sql("""
                    update auth.users
                       set raw_user_meta_data = coalesce(raw_user_meta_data, '{}'::jsonb)
                                                || jsonb_build_object('full_name', cast(:nome as text)),
                           updated_at = now()
                     where id = :u
                    """).param("nome", nome).param("u", userId).update();
        }
    }

    /** Perfil mínimo para quem tem login mas nenhum perfil (nome do metadado do GoTrue ou o e-mail). */
    void garantirPerfil(UUID userId) {
        jdbc.sql("""
                insert into public.profiles (user_id, full_name)
                select u.id, coalesce(nullif(trim(u.raw_user_meta_data ->> 'full_name'), ''), u.email, 'Síndico')
                  from auth.users u where u.id = :u
                on conflict (user_id) do nothing
                """).param("u", userId).update();
    }

    void darPapelSindico(UUID userId) {
        jdbc.sql("insert into public.user_roles (user_id, role) values (:u, 'sindico') on conflict (user_id, role) do nothing")
                .param("u", userId).update();
    }

    /** O gatilho do GoTrue dá o papel condomino a todo login novo; quem não mora em lugar nenhum não é condômino. */
    void tirarCondominoSeNaoMora(UUID userId) {
        jdbc.sql("""
                delete from public.user_roles ur
                 where ur.user_id = :u and ur.role = 'condomino'
                   and not exists (select 1 from public.condomino_residencias cr where cr.user_id = :u)
                """).param("u", userId).update();
    }

    boolean sindicoDe(UUID userId, UUID condominioId) {
        return jdbc.sql("""
                select exists (
                  select 1 from public.condominios c where c.id = :c and c.sindico_id = :u
                  union all
                  select 1 from public.condominio_sindicos s where s.condominio_id = :c and s.user_id = :u)
                """).param("c", condominioId).param("u", userId).query(Boolean.class).single();
    }

    /**
     * Vincula e torna o síndico principal (condominios.sindico_id, para quem o bot leva os casos). O
     * principal anterior continua síndico, em condominio_sindicos, até ser desvinculado.
     */
    void vincular(UUID condominioId, UUID userId, UUID por) {
        jdbc.sql("""
                insert into public.condominio_sindicos (condominio_id, user_id, promovido_por)
                select c.id, c.sindico_id, :por from public.condominios c
                 where c.id = :c and c.sindico_id is not null and c.sindico_id <> :u
                on conflict (condominio_id, user_id) do nothing
                """).param("c", condominioId).param("u", userId).param("por", por).update();
        jdbc.sql("""
                insert into public.condominio_sindicos (condominio_id, user_id, promovido_por)
                values (:c, :u, :por)
                on conflict (condominio_id, user_id) do nothing
                """).param("c", condominioId).param("u", userId).param("por", por).update();
        jdbc.sql("""
                update public.condominios set sindico_id = :u, updated_at = now()
                 where id = :c and sindico_id is distinct from :u
                """).param("c", condominioId).param("u", userId).update();
    }

    /** Tira o vínculo; se era o principal, o síndico vinculado mais recente assume (ou ninguém). */
    void desvincular(UUID condominioId, UUID userId) {
        jdbc.sql("delete from public.condominio_sindicos where condominio_id = :c and user_id = :u")
                .param("c", condominioId).param("u", userId).update();
        jdbc.sql("""
                update public.condominios c
                   set sindico_id = (select cs.user_id from public.condominio_sindicos cs
                                      where cs.condominio_id = c.id
                                      order by cs.created_at desc, cs.user_id limit 1),
                       updated_at = now()
                 where c.id = :c and c.sindico_id = :u
                """).param("c", condominioId).param("u", userId).update();
    }

    private static Pessoa pessoa(ResultSet rs, int n) throws SQLException {
        return new Pessoa(rs.getObject("user_id", UUID.class), rs.getString("nome"), rs.getString("email"),
                Telefones.exibir(rs.getString("phone")), Tempo.ts(rs, "criado_em"), Tempo.ts(rs, "ultimo_acesso"),
                rs.getLong("chamados_abertos"));
    }
}
