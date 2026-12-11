package com.hugodearaujo.whatsapp.bot.handlers;

import java.text.Normalizer;
import java.util.Set;

import org.springframework.core.annotation.Order;
import org.springframework.stereotype.Component;

import com.hugodearaujo.whatsapp.bot.Contexto;
import com.hugodearaujo.whatsapp.bot.Menu;
import com.hugodearaujo.whatsapp.bot.MessageHandler;

/**
 * Palavras que funcionam a qualquer momento: "menu"/"cancelar" recomeçam, "trocar" muda de unidade.
 * Quem digita o nome de um botão do menu em vez de tocar nele ("meus diálogos", "abrir diálogo")
 * vai para o mesmo lugar que o botão.
 */
@Component
@Order(10)
public class ComandoHandler implements MessageHandler {

    private static final Set<String> RECOMECAR = Set.of("menu", "cancelar", "sair", "voltar", "inicio");
    private static final Set<String> TROCAR = Set.of("trocar", "trocar unidade");
    private static final Set<String> MEUS = Set.of("meus dialogos", "meu dialogo", "meus dialogo", "ver dialogos",
            "dialogos");
    private static final Set<String> NOVO = Set.of("abrir dialogo", "abrir um dialogo", "novo dialogo", "abrir");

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
        return RECOMECAR.contains(t) || TROCAR.contains(t) || MEUS.contains(t) || NOVO.contains(t);
    }

    @Override
    public void tratar(Contexto ctx) {
        String t = normalizar(ctx.msg().texto());
        ctx.sessao().limpar();
        if (TROCAR.contains(t) && ctx.moradores().size() > 1) {
            menu.escolherUnidade(ctx);
        } else if (ctx.ativo() == null) {
            // número com várias unidades que ainda não escolheu com qual está falando
            menu.inicial(ctx);
        } else if (MEUS.contains(t)) {
            menu.meusDialogos(ctx);
        } else if (NOVO.contains(t)) {
            menu.abrirDialogo(ctx);
        } else {
            menu.inicial(ctx);
        }
    }

    private static String normalizar(String texto) {
        return Normalizer.normalize(texto.strip().toLowerCase(), Normalizer.Form.NFD)
                .replaceAll("\\p{M}", "").replaceAll("[^a-z ]", "").replaceAll("\\s+", " ").strip();
    }
}
