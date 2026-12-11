package com.hugodearaujo.painel.auth;

import java.time.OffsetDateTime;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Repository;

import com.hugodearaujo.painel.comum.CondominioResumo;

/** Leituras de conta, papéis e condomínios usadas no login e na sessão. */
@Repository
public class Contas {

    /** Linha de auth.users + nome do perfil. */
    public record Credencial(UUID id, String email, String hash, String nome, boolean bloqueado) {
    }

    private final JdbcClient jdbc;

    public Contas(JdbcClient jdbc) {
        this.jdbc = jdbc;
    }

    public Optional<Credencial> porEmail(String email) {
        return jdbc.sql("""
                select u.id, u.email, u.encrypted_password,
                       coalesce(nullif(trim(p.full_name), ''), nullif(trim(u.raw_user_meta_data->>'full_name'), ''), u.email) as nome,
                       (u.banned_until is not null and u.banned_until > now()) as bloqueado
                  from auth.users u
                  left join public.profiles p on p.user_id = u.id
                 where lower(u.email) = lower(:email) and u.deleted_at is null
                 order by u.created_at
                 limit 1
                """)
                .param("email", email.trim())
                .query((rs, n) -> new Credencial(rs.getObject("id", UUID.class), rs.getString("email"),
                        rs.getString("encrypted_password"), rs.getString("nome"), rs.getBoolean("bloqueado")))
                .optional();
    }

    public Optional<Credencial> porId(UUID id) {
        return jdbc.sql("""
                select u.id, u.email, u.encrypted_password,
                       coalesce(nullif(trim(p.full_name), ''), nullif(trim(u.raw_user_meta_data->>'full_name'), ''), u.email) as nome,
                       (u.banned_until is not null and u.banned_until > now()) as bloqueado
                  from auth.users u
                  left join public.profiles p on p.user_id = u.id
                 where u.id = :id
                """)
                .param("id", id)
                .query((rs, n) -> new Credencial(rs.getObject("id", UUID.class), rs.getString("email"),
                        rs.getString("encrypted_password"), rs.getString("nome"), rs.getBoolean("bloqueado")))
                .optional();
    }

    public boolean temPapel(UUID userId, String papel) {
        return jdbc.sql("select exists (select 1 from public.user_roles where user_id = :u and role::text = :p)")
                .param("u", userId).param("p", papel).query(Boolean.class).single();
    }

    /** Condomínios em que o usuário é síndico (condominios.sindico_id ou condominio_sindicos), por nome. */
    public List<CondominioResumo> condominiosDoSindico(UUID userId) {
        return jdbc.sql("""
                select c.id, c.nome, c.cidade, c.estado
                  from public.condominios c
                 where c.sindico_id = :u
                    or exists (select 1 from public.condominio_sindicos s where s.condominio_id = c.id and s.user_id = :u)
                 order by c.nome, c.id
                """)
                .param("u", userId)
                .query((rs, n) -> CondominioResumo.de(rs.getObject("id", UUID.class), rs.getString("nome"),
                        rs.getString("cidade"), rs.getString("estado")))
                .list();
    }

    /** Telefone do perfil, como está gravado. */
    public Optional<String> telefone(UUID userId) {
        return jdbc.sql("select phone from public.profiles where user_id = :u")
                .param("u", userId).query(String.class).optional();
    }

    /** Registra a visita: anterior_em = última visita, ultima_em = agora. Devolve anterior_em. */
    public OffsetDateTime registrarVisita(UUID userId, String area) {
        return jdbc.sql("""
                insert into painel.visitas (user_id, area, anterior_em, ultima_em)
                values (:u, :a, null, now())
                on conflict (user_id, area)
                do update set anterior_em = painel.visitas.ultima_em, ultima_em = now()
                returning anterior_em
                """)
                .param("u", userId).param("a", area)
                .query((rs, n) -> rs.getObject(1, OffsetDateTime.class)).optional().orElse(null);
    }

    public OffsetDateTime visitaAnterior(UUID userId, String area) {
        return jdbc.sql("select anterior_em from painel.visitas where user_id = :u and area = :a")
                .param("u", userId).param("a", area)
                .query((rs, n) -> rs.getObject(1, OffsetDateTime.class)).optional().orElse(null);
    }
}
