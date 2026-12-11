package com.hugodearaujo.whatsapp.bot.handlers;

import org.springframework.core.annotation.Order;
import org.springframework.stereotype.Component;

import com.hugodearaujo.whatsapp.bot.Contexto;
import com.hugodearaujo.whatsapp.bot.Menu;
import com.hugodearaujo.whatsapp.bot.MessageHandler;

/** Número com várias residências: pergunta com qual unidade a pessoa está falando. */
@Component
@Order(30)
public class PersonaHandler implements MessageHandler {

    private final Menu menu;

    public PersonaHandler(Menu menu) {
        this.menu = menu;
    }

    @Override
    public boolean aceita(Contexto ctx) {
        return ctx.opcao().startsWith("P|") || ctx.opcao().equals("MENU|TROCAR") || ctx.ativo() == null;
    }

    @Override
    public void tratar(Contexto ctx) {
        if (ctx.opcao().startsWith("P|")) {
            String id = ctx.opcao().substring(2);
            ctx.moradores().stream()
                    .filter(m -> m.residenciaId().toString().equals(id))
                    .findFirst()
                    .ifPresentOrElse(m -> {
                        ctx.ativar(m);
                        menu.inicial(ctx);
                    }, () -> menu.escolherUnidade(ctx));
            return;
        }
        menu.escolherUnidade(ctx);
    }
}
