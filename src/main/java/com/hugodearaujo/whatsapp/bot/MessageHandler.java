package com.hugodearaujo.whatsapp.bot;

/**
 * Um comportamento do bot. O {@link MessageRouter} entrega cada mensagem ao primeiro
 * handler (na ordem de {@code @Order}) cujo {@link #aceita} devolver true.
 */
public interface MessageHandler {

    boolean aceita(Contexto ctx);

    void tratar(Contexto ctx);
}
