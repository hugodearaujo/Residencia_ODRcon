package com.hugodearaujo.whatsapp.bot.handlers;

import java.text.Normalizer;
import java.util.Set;

import org.springframework.core.annotation.Order;
import org.springframework.stereotype.Component;

import com.hugodearaujo.whatsapp.bot.Contexto;
import com.hugodearaujo.whatsapp.bot.Menu;
import com.hugodearaujo.whatsapp.bot.MessageHandler;

/** Palavras que funcionam a qualquer momento: "menu"/"cancelar" recomeçam, "trocar" muda de unidade. */
@Component
@Order(10)
public class ComandoHandler implements MessageHandler {

    private static final Set<String> RECOMECAR = Set.of("menu", "cancelar", "sair", "voltar", "inicio");
    private static final Set<String> TROCAR = Set.of("trocar", "trocar unidade");

    private final Menu menu;

    public ComandoHandler(Menu menu) {
        this.menu = menu;
    }

    @Override
    public boolean aceita(Contexto ctx) {
        if (ctx.msg().escolheuOpcao() || !ctx.msg().temTexto()) {
            return false;
        }
        String t = normalizar(ctx.msg().texto());
        return RECOMECAR.contains(t) || TROCAR.contains(t);
    }

    @Override
    public void tratar(Contexto ctx) {
        ctx.sessao().limpar();
        if (TROCAR.contains(normalizar(ctx.msg().texto())) && ctx.moradores().size() > 1) {
            menu.escolherUnidade(ctx);
        } else {
            menu.inicial(ctx);
        }
    }

    private static String normalizar(String texto) {
        return Normalizer.normalize(texto.strip().toLowerCase(), Normalizer.Form.NFD)
                .replaceAll("\\p{M}", "").replaceAll("[^a-z ]", "").strip();
    }
}
