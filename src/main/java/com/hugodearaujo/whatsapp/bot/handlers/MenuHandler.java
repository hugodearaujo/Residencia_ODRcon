package com.hugodearaujo.whatsapp.bot.handlers;

import org.springframework.core.Ordered;
import org.springframework.core.annotation.Order;
import org.springframework.stereotype.Component;

import com.hugodearaujo.whatsapp.bot.Contexto;
import com.hugodearaujo.whatsapp.bot.Menu;
import com.hugodearaujo.whatsapp.bot.MessageHandler;

/** Fallback: qualquer coisa fora de um fluxo mostra o menu ("Meus diálogos" inclusive). */
@Component
@Order(Ordered.LOWEST_PRECEDENCE)
public class MenuHandler implements MessageHandler {

    private final Menu menu;

    public MenuHandler(Menu menu) {
        this.menu = menu;
    }

    @Override
    public boolean aceita(Contexto ctx) {
        return true;
    }

    @Override
    public void tratar(Contexto ctx) {
        if (ctx.opcao().equals("MENU|MEUS")) {
            menu.meusDialogos(ctx);
        } else {
            ctx.sessao().limpar();
            menu.inicial(ctx);
        }
    }
}
