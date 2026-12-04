package com.hugodearaujo.painel.comum;

import java.util.UUID;

import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Component;
import org.springframework.transaction.support.TransactionSynchronizationManager;

/**
 * Faz as escritas aparecerem no audit_log da ODRCon em nome de quem agiu: os gatilhos deles
 * gravam auth.uid(), que vem de request.jwt.claims (como o bot do WhatsApp faz). Chame no começo
 * de um método @Transactional, antes de escrever; a configuração vale só para a transação.
 */
@Component
public class Auditoria {

    private final JdbcClient jdbc;

    public Auditoria(JdbcClient jdbc) {
        this.jdbc = jdbc;
    }

    public void como(UUID userId) {
        if (!TransactionSynchronizationManager.isActualTransactionActive()) {
            throw new IllegalStateException("Auditoria.como precisa de uma transação ativa");
        }
        jdbc.sql("select set_config('request.jwt.claims', :c, true)")
                .param("c", "{\"sub\":\"" + userId + "\",\"role\":\"authenticated\"}")
                .query(String.class).single();
    }
}
