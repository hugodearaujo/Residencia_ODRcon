package com.hugodearaujo.painel.comum;

import java.util.UUID;

import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Service;

/** Confere se o síndico logado administra o condomínio pedido na URL. */
@Service
public class AcessoCondominio {

    private final JdbcClient jdbc;

    public AcessoCondominio(JdbcClient jdbc) {
        this.jdbc = jdbc;
    }

    public boolean sindicoDe(UUID userId, UUID condominioId) {
        return jdbc.sql("""
                select exists (
                  select 1 from public.condominios c where c.id = :c and c.sindico_id = :u
                  union all
                  select 1 from public.condominio_sindicos s where s.condominio_id = :c and s.user_id = :u)
                """).param("c", condominioId).param("u", userId).query(Boolean.class).single();
    }

    /** 403 se o usuário não for síndico do condomínio. */
    public void exigirSindico(UUID userId, UUID condominioId) {
        if (!sindicoDe(userId, condominioId)) {
            throw ApiException.proibido();
        }
    }
}
