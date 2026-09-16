package com.hugodearaujo.whatsapp.bot;

import org.springframework.core.Ordered;
import org.springframework.core.annotation.Order;
import org.springframework.stereotype.Component;

import com.hugodearaujo.whatsapp.client.WhatsappClient;

/** Fallback: responde "em manutenção" pra qualquer mensagem que nenhum outro handler pegou. */
@Component
@Order(Ordered.LOWEST_PRECEDENCE)
public class ManutencaoHandler implements MessageHandler {

    static final String RESPOSTA = "Aplicativo em manutenção, mande mensagem mais tarde";

    private final WhatsappClient client;

    public ManutencaoHandler(WhatsappClient client) {
        this.client = client;
    }

    @Override
    public boolean aceita(IncomingMessage mensagem) {
        return true;
    }

    @Override
    public void tratar(IncomingMessage mensagem) {
        client.texto(mensagem.from(), RESPOSTA);
    }
}
