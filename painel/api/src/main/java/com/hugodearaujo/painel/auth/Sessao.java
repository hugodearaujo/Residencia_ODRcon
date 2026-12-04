package com.hugodearaujo.painel.auth;

import java.time.OffsetDateTime;
import java.util.List;
import java.util.UUID;

import com.hugodearaujo.painel.comum.CondominioResumo;

/** A Sessao do contrato. */
public record Sessao(Usuario usuario, String area, List<CondominioResumo> condominios,
                     OffsetDateTime ultimoAcessoAnterior) {

    public record Usuario(UUID id, String nome, String email, String telefone) {
    }
}
