package com.hugodearaujo.whatsapp.bot.handlers;

import java.util.Set;
import java.util.UUID;

import org.springframework.core.annotation.Order;
import org.springframework.stereotype.Component;

import com.hugodearaujo.whatsapp.bot.Contexto;
import com.hugodearaujo.whatsapp.bot.Menu;
import com.hugodearaujo.whatsapp.bot.MessageHandler;
import com.hugodearaujo.whatsapp.client.WhatsappClient;
import com.hugodearaujo.whatsapp.mediacao.MediacaoService;
import com.hugodearaujo.whatsapp.odr.Morador;
import com.hugodearaujo.whatsapp.odr.OdrRepository;
import com.hugodearaujo.whatsapp.odr.Requerimento;

/**
 * Botões de caso ("C|AÇÃO|id"). Não dependem da sessão: o caso vem no id e a residência que
 * age é deduzida dele — por isso funcionam mesmo depois de um reinício, e trocam sozinhos a
 * unidade ativa quando o mesmo número é as duas partes.
 */
@Component
@Order(20)
public class CasoHandler implements MessageHandler {

    private static final Set<String> DO_REQUERIDO = Set.of("ACEITA", "RECUSA", "TERMO_OK", "TERMO_NAO",
            "PROPB_OK", "PROPB_NAO");
    private static final Set<String> DO_REQUERENTE = Set.of("SATISF", "INSATISF", "PROPA_OK", "PROPA_NAO",
            "SINDICO", "NAOSIND");

    private final MediacaoService mediacao;
    private final OdrRepository odr;
    private final WhatsappClient wa;
    private final Menu menu;

    public CasoHandler(MediacaoService mediacao, OdrRepository odr, WhatsappClient wa, Menu menu) {
        this.mediacao = mediacao;
        this.odr = odr;
        this.wa = wa;
        this.menu = menu;
    }

    @Override
    public boolean aceita(Contexto ctx) {
        return ctx.opcao().startsWith("C|");
    }

    @Override
    public void tratar(Contexto ctx) {
        String[] partes = ctx.opcao().split("\\|");
        Requerimento r = partes.length == 3 ? odr.requerimento(UUID.fromString(partes[2])).orElse(null) : null;
        if (r == null) {
            wa.texto(ctx.para(), "Não encontrei esse diálogo.");
            menu.inicial(ctx);
            return;
        }
        String acao = partes[1];
        Morador quem = quemAge(ctx, r, acao);
        if (quem == null) {
            wa.texto(ctx.para(), "Esse diálogo não é com nenhuma das suas unidades.");
            return;
        }
        ctx.ativar(quem);
        switch (acao) {
            case "VER" -> mediacao.ver(ctx, r, quem);
            case "ACEITA" -> mediacao.requeridoAceita(ctx, r, quem);
            case "RECUSA", "TERMO_NAO" -> mediacao.requeridoRecusa(ctx, r, quem);
            case "TERMO_OK" -> mediacao.requeridoAceitaTermo(ctx, r, quem);
            case "SATISF" -> mediacao.satisfeito(ctx, r, quem);
            case "INSATISF" -> mediacao.insatisfeito(ctx, r, quem);
            case "PROPA_OK" -> mediacao.propostaPeloRequerente(ctx, r, quem, true);
            case "PROPA_NAO" -> mediacao.propostaPeloRequerente(ctx, r, quem, false);
            case "PROPB_OK" -> mediacao.propostaPeloRequerido(ctx, r, quem, true);
            case "PROPB_NAO" -> mediacao.propostaPeloRequerido(ctx, r, quem, false);
            case "SINDICO" -> mediacao.levarAoSindico(ctx, r, quem, true);
            case "NAOSIND" -> mediacao.levarAoSindico(ctx, r, quem, false);
            default -> menu.inicial(ctx);
        }
    }

    private Morador quemAge(Contexto ctx, Requerimento r, String acao) {
        if (DO_REQUERIDO.contains(acao)) {
            return ctx.moradores().stream().filter(m -> mediacao.ehRequerido(m, r)).findFirst().orElse(null);
        }
        if (DO_REQUERENTE.contains(acao)) {
            return ctx.moradores().stream().filter(m -> mediacao.ehRequerente(m, r)).findFirst().orElse(null);
        }
        // VER: prefere a unidade ativa, se ela for parte do caso
        Morador ativo = ctx.ativo();
        if (ativo != null && (mediacao.ehRequerente(ativo, r) || mediacao.ehRequerido(ativo, r))) {
            return ativo;
        }
        return ctx.moradores().stream()
                .filter(m -> mediacao.ehRequerente(m, r) || mediacao.ehRequerido(m, r))
                .findFirst().orElse(null);
    }
}
