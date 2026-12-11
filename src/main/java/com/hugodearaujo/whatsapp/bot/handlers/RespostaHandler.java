package com.hugodearaujo.whatsapp.bot.handlers;

import static com.hugodearaujo.whatsapp.mediacao.Textos.citacao;

import java.util.List;
import java.util.Set;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.core.annotation.Order;
import org.springframework.stereotype.Component;

import com.hugodearaujo.whatsapp.bot.Contexto;
import com.hugodearaujo.whatsapp.bot.Etapa;
import com.hugodearaujo.whatsapp.bot.Menu;
import com.hugodearaujo.whatsapp.bot.MessageHandler;
import com.hugodearaujo.whatsapp.bot.Sessao;
import com.hugodearaujo.whatsapp.client.WhatsappClient;
import com.hugodearaujo.whatsapp.client.WhatsappClient.Botao;
import com.hugodearaujo.whatsapp.ia.Mediador;
import com.hugodearaujo.whatsapp.mediacao.MediacaoService;
import com.hugodearaujo.whatsapp.mediacao.Textos;
import com.hugodearaujo.whatsapp.odr.OdrRepository;
import com.hugodearaujo.whatsapp.odr.Requerimento;

/** Bloco B — o requerido escreve como acha que o problema pode ser resolvido (SophiaAcceptanceDialog 3-6). */
@Component
@Order(50)
public class RespostaHandler implements MessageHandler {

    private static final Logger log = LoggerFactory.getLogger(RespostaHandler.class);
    private static final Set<Etapa> ETAPAS = Set.of(Etapa.ESCREVENDO_RESPOSTA, Etapa.CONFIRMANDO_RESPOSTA);

    private final WhatsappClient wa;
    private final OdrRepository odr;
    private final Mediador ia;
    private final MediacaoService mediacao;
    private final Menu menu;

    public RespostaHandler(WhatsappClient wa, OdrRepository odr, Mediador ia, MediacaoService mediacao, Menu menu) {
        this.wa = wa;
        this.odr = odr;
        this.ia = ia;
        this.mediacao = mediacao;
        this.menu = menu;
    }

    @Override
    public boolean aceita(Contexto ctx) {
        String op = ctx.opcao();
        return op.startsWith("R|") || (op.isEmpty() && ETAPAS.contains(ctx.sessao().etapa()));
    }

    @Override
    public void tratar(Contexto ctx) {
        Sessao s = ctx.sessao();
        if (s.casoId() == null || !ETAPAS.contains(s.etapa())) {
            expirou(ctx);
            return;
        }
        switch (ctx.opcao()) {
            case "R|OK" -> {
                if (s.etapa() != Etapa.CONFIRMANDO_RESPOSTA) {
                    expirou(ctx);
                    return;
                }
                mediacao.registrarResposta(ctx, s.casoId(), ctx.ativo(), s.textoModerado());
                s.limpar();
            }
            case "R|OUTRA" -> moderar(ctx, s.textoOriginal());
            case "R|REESCREVER" -> {
                s.etapa(Etapa.ESCREVENDO_RESPOSTA);
                wa.texto(ctx.para(), "Tudo bem. " + Textos.COMO_RESOLVER);
            }
            default -> {
                if (!ctx.msg().temTexto()) {
                    wa.texto(ctx.para(), "Por enquanto eu só entendo mensagens de texto. ✍️ Pode escrever?");
                } else {
                    moderar(ctx, ctx.msg().texto());
                }
            }
        }
    }

    private void moderar(Contexto ctx, String texto) {
        Sessao s = ctx.sessao();
        s.textoOriginal(texto);
        String moderado;
        try {
            Requerimento r = odr.requerimento(s.casoId()).orElseThrow();
            // Sem unidade requerida, o caso foi direcionado ao síndico: é ele quem está respondendo.
            var moderacao = mediacao.moderar(texto,
                    () -> ia.reescreverResposta(r.descricao(), texto, r.unidadeRequerida() == null));
            if (moderacao.critico()) {
                java.util.UUID caso = s.casoId();
                s.limpar();
                mediacao.criticoNaResposta(ctx, caso, ctx.ativo(), moderacao.gravidade());
                return;
            }
            moderado = moderacao.texto();
        } catch (Exception e) {
            log.error("IA falhou ao reescrever resposta", e);
            s.etapa(Etapa.ESCREVENDO_RESPOSTA);
            wa.texto(ctx.para(), "Não consegui falar com a SophIA agora. 😕 Pode mandar sua mensagem de novo em instantes?");
            return;
        }
        s.textoModerado(moderado);
        s.etapa(Etapa.CONFIRMANDO_RESPOSTA);
        wa.botoes(ctx.para(), Textos.COMPREENDI + "\n\n" + citacao(moderado) + "\n\n" + Textos.POSSO_CONFIRMAR, List.of(
                new Botao("R|OK", "Sim, pode enviar"), new Botao("R|OUTRA", "Outra versão"),
                new Botao("R|REESCREVER", "Escrever de novo")));
    }

    private void expirou(Contexto ctx) {
        wa.texto(ctx.para(), "Essa opção não vale mais. 🙂");
        ctx.sessao().limpar();
        menu.inicial(ctx);
    }
}
