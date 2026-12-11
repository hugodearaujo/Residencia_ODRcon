package com.hugodearaujo.whatsapp.bot;

import java.util.ArrayList;
import java.util.List;

import org.springframework.stereotype.Component;

import com.hugodearaujo.whatsapp.client.WhatsappClient;
import com.hugodearaujo.whatsapp.client.WhatsappClient.Botao;
import com.hugodearaujo.whatsapp.client.WhatsappClient.Opcao;
import com.hugodearaujo.whatsapp.client.WhatsappClient.Secao;
import com.hugodearaujo.whatsapp.mediacao.MediacaoService;
import com.hugodearaujo.whatsapp.mediacao.Textos;
import com.hugodearaujo.whatsapp.odr.Morador;
import com.hugodearaujo.whatsapp.odr.OdrRepository;
import com.hugodearaujo.whatsapp.odr.Requerimento;

/** Telas de navegação: menu inicial, escolha de unidade (persona) e "Meus diálogos". */
@Component
public class Menu {

    private final WhatsappClient wa;
    private final MediacaoService mediacao;
    private final OdrRepository odr;

    public Menu(WhatsappClient wa, MediacaoService mediacao, OdrRepository odr) {
        this.wa = wa;
        this.mediacao = mediacao;
        this.odr = odr;
    }

    public void inicial(Contexto ctx) {
        Morador eu = ctx.ativo();
        if (eu == null) {
            escolherUnidade(ctx);
            return;
        }
        StringBuilder texto = new StringBuilder()
                .append("Olá, *").append(eu.primeiroNome()).append("*! 👋 Eu sou a SophIA, a assistente de diálogo do *")
                .append(eu.condominioNome()).append("*.\n🏠 Você está falando como *").append(eu.rotulo()).append("*.");
        long pendentes = mediacao.pendentes(eu);
        if (pendentes > 0) {
            texto.append("\n\n📬 Você tem *").append(pendentes).append(pendentes == 1 ? "* diálogo" : "* diálogos")
                    .append(" aguardando sua resposta — veja em *Meus diálogos*.");
        }
        texto.append("\n\nO que você quer fazer?");
        List<Botao> botoes = new ArrayList<>(List.of(
                new Botao("MENU|NOVO", "Abrir diálogo"), new Botao("MENU|MEUS", "Meus diálogos")));
        if (ctx.moradores().size() > 1) {
            botoes.add(new Botao("MENU|TROCAR", "Trocar unidade"));
        }
        wa.botoes(ctx.para(), texto.toString(), botoes);
    }

    /** "Abrir diálogo" (botão ou digitado): apresentação [1] e o termo de aceite no lugar do "Podemos prosseguir?". */
    public void abrirDialogo(Contexto ctx) {
        ctx.sessao().limpar();
        wa.texto(ctx.para(), Textos.INTRO);
        wa.botoes(ctx.para(), Textos.TERMO, List.of(
                new Botao("A|PROSSEGUIR", "Aceito"), new Botao("A|SAIR", "Não aceito")));
    }

    public void escolherUnidade(Contexto ctx) {
        List<Opcao> opcoes = ctx.moradores().stream().limit(10)
                .map(m -> new Opcao("P|" + m.residenciaId(), m.rotulo(), m.nome() + " · " + m.condominioNome()))
                .toList();
        wa.lista(ctx.para(), "Este número está cadastrado em mais de uma unidade. Com qual delas você quer falar agora?",
                "Escolher unidade", List.of(new Secao(null, opcoes)));
    }

    public void meusDialogos(Contexto ctx) {
        Morador eu = ctx.ativo();
        List<Requerimento> casos = odr.casosDo(eu);
        if (casos.isEmpty()) {
            wa.botoes(ctx.para(), "Você ainda não tem diálogos como *" + eu.rotulo() + "*.",
                    List.of(new Botao("MENU|NOVO", "Abrir diálogo")));
            return;
        }
        List<Opcao> itens = casos.stream().map(r -> mediacao.itemDaLista(r, eu)).toList();
        wa.lista(ctx.para(), "Seus diálogos como *" + eu.rotulo() + "*:", "Ver diálogos",
                List.of(new Secao(null, itens)));
    }
}
