package com.hugodearaujo.painel.condominios;

import java.util.UUID;

import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Component;

import com.hugodearaujo.painel.comum.ApiException;

/** Rotas da ODRCon por id de condomínio: 404 se ele não existe. */
@Component
public class CondominioExiste {

    private final JdbcClient jdbc;

    public CondominioExiste(JdbcClient jdbc) {
        this.jdbc = jdbc;
    }

    public void exigir(UUID id) {
        boolean existe = jdbc.sql("select exists (select 1 from public.condominios where id = :id)")
                .param("id", id).query(Boolean.class).single();
        if (!existe) {
            throw ApiException.naoEncontrado("Condomínio");
        }
    }
}
