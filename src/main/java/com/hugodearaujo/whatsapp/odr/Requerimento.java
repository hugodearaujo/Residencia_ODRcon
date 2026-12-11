package com.hugodearaujo.whatsapp.odr;

import java.time.OffsetDateTime;
import java.util.UUID;

/** Linha de public.requerimentos (o "caso" de mediação), só com o que o bot usa. */
public record Requerimento(UUID id, UUID condominioId, UUID requerenteId, UUID requeridoId,
                           String unidadeRequerida, String titulo, String tipo, String descricao,
                           String status, String resumoConversa, String documentoFinal,
                           OffsetDateTime requerenteConcordouEm, OffsetDateTime requeridoConcordouEm,
                           OffsetDateTime createdAt) {
}
