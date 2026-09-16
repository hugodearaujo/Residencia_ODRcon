package com.hugodearaujo.whatsapp.bot;

import java.util.List;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Component;

import com.hugodearaujo.whatsapp.client.WhatsappClient;

/** Escolhe o handler de cada mensagem recebida e cuida do que é comum a todos (lida + digitando). */
@Component
public class MessageRouter {

    private static final Logger log = LoggerFactory.getLogger(MessageRouter.class);

    private final List<MessageHandler> handlers; // Spring injeta todos os handlers, na ordem de @Order
    private final WhatsappClient client;

    public MessageRouter(List<MessageHandler> handlers, WhatsappClient client) {
        this.handlers = handlers;
        this.client = client;
    }

    public void rotear(IncomingMessage mensagem) {
        MessageHandler handler = handlers.stream()
                .filter(h -> h.aceita(mensagem))
                .findFirst()
                .orElse(null);
        if (handler == null) {
            log.warn("Nenhum handler aceitou a mensagem {} de {} (tipo={})", mensagem.id(), mensagem.from(), mensagem.tipo());
            return;
        }
        log.info("Mensagem {} de {} (tipo={}) -> {}", mensagem.id(), mensagem.from(), mensagem.tipo(),
                handler.getClass().getSimpleName());
        client.marcarLidaEDigitando(mensagem.id());
        try {
            handler.tratar(mensagem);
        } catch (Exception e) {
            // Um handler quebrado não pode derrubar as outras mensagens do mesmo evento
            log.error("{} falhou na mensagem {}", handler.getClass().getSimpleName(), mensagem.id(), e);
        }
    }
}
