package com.hugodearaujo.whatsapp.odr;

import java.time.OffsetDateTime;
import java.util.UUID;

/** Linha de public.conversas. */
public record ConversaCaso(UUID userId, String mensagem, String tipo, OffsetDateTime createdAt) {
}
