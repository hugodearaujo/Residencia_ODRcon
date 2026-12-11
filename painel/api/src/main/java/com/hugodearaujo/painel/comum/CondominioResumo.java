package com.hugodearaujo.painel.comum;

import java.util.UUID;

/** O CondominioResumo do contrato: { id, nome, cidade, uf, demo }. */
public record CondominioResumo(UUID id, String nome, String cidade, String uf, boolean demo) {

    public static CondominioResumo de(UUID id, String nome, String cidade, String uf) {
        return new CondominioResumo(id, nome, cidade, uf, Ids.demo(id));
    }
}
