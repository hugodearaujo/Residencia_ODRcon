package com.hugodearaujo.whatsapp.bot;

/** Em que ponto da conversa o número está, quando o bot espera texto livre. */
public enum Etapa {
    LIVRE,
    ESCOLHENDO_UNIDADE,
    ESCREVENDO_RECLAMACAO,
    CONFIRMANDO_RECLAMACAO,
    ESCREVENDO_RESPOSTA,
    CONFIRMANDO_RESPOSTA
}
