package com.hugodearaujo.painel.suporte;

import java.time.OffsetDateTime;
import java.util.UUID;

import com.hugodearaujo.painel.comum.CondominioResumo;

/** ChamadoLinha do contrato. {@code naoLido} é do ponto de vista de quem pergunta. */
public record ChamadoLinha(UUID id, CondominioResumo condominio, String assunto, String categoria, String status,
                           OffsetDateTime abertoEm, OffsetDateTime atualizadoEm, String ultimaMensagemDe,
                           boolean naoLido, Integer semRespostaHaHoras) {
}
