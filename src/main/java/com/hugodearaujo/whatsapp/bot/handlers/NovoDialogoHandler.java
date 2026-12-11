package com.hugodearaujo.whatsapp.bot.handlers;

import static com.hugodearaujo.whatsapp.mediacao.Textos.citacao;

import java.util.Comparator;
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
import com.hugodearaujo.whatsapp.client.WhatsappClient.Opcao;
import com.hugodearaujo.whatsapp.client.WhatsappClient.Secao;
import com.hugodearaujo.whatsapp.ia.Mediador;
import com.hugodearaujo.whatsapp.mediacao.MediacaoService;
import com.hugodearaujo.whatsapp.mediacao.Textos;
import com.hugodearaujo.whatsapp.odr.Morador;
import com.hugodearaujo.whatsapp.odr.OdrRepository;
import com.hugodearaujo.whatsapp.odr.Unidade;

/** Bloco A — o requerente abre um diálogo (Telas 1 a 6 do SophiaIntroDialog). */
@Component
@Order(40)
public class NovoDialogoHandler implements MessageHandler {

    private static final Logger log = LoggerFactory.getLogger(NovoDialogoHandler.class);
    private static final Set<Etapa> ETAPAS = Set.of(Etapa.ESCOLHENDO_UNIDADE, Etapa.ESCREVENDO_RECLAMACAO,
            Etapa.CONFIRMANDO_RECLAMACAO);

    private final WhatsappClient wa;
    private final OdrRepository odr;
    private final Mediador ia;
    private final MediacaoService mediacao;
    private final Menu menu;

    public NovoDialogoHandler(WhatsappClient wa, OdrRepository odr, Mediador ia, MediacaoService mediacao, Menu menu) {
        this.wa = wa;
        this.odr = odr;
        this.ia = ia;
        this.mediacao = mediacao;
        this.menu = menu;
    }

    @Override
    public boolean aceita(Contexto ctx) {
        String op = ctx.opcao();
        return op.equals("MENU|NOVO") || op.startsWith("A|") || (op.isEmpty() && ETAPAS.contains(ctx.sessao().etapa()));
    }

    @Override
    public void tratar(Contexto ctx) {
        Sessao s = ctx.sessao();
        String op = ctx.opcao();
        switch (op) {
            case "MENU|NOVO" -> menu.abrirDialogo(ctx);
            case "A|SAIR" -> {
                s.limpar();
                wa.texto(ctx.para(), Textos.SAIDA);
            }
            case "A|PROSSEGUIR" -> {
                // Tela [2]: só pergunta se há um síndico que não seja o próprio morador
                if (mediacao.sindicoDisponivel(ctx.ativo())) {
                    wa.botoes(ctx.para(), Textos.VIZINHO_OU_SINDICO, List.of(
                            new Botao("A|VIZINHO", "Com um vizinho"), new Botao("A|SINDICO", "Com o síndico")));
                } else {
                    listarUnidades(ctx);
                }
            }
            case "A|VIZINHO" -> listarUnidades(ctx);
            case "A|SINDICO" -> {
                // Tela [2] -> síndico: pula a escolha de unidade e vai direto à Tela [4]
                s.limpar();
                s.paraSindico(true);
                s.etapa(Etapa.ESCREVENDO_RECLAMACAO);
                wa.texto(ctx.para(), Textos.CONTE_INCOMODO);
            }
            case "A|OK" -> {
                if (s.etapa() != Etapa.CONFIRMANDO_RECLAMACAO) {
                    expirou(ctx);
                    return;
                }
                mediacao.abrir(ctx, ctx.ativo(), s.paraSindico() ? null : s.unidadeAlvo(), s.textoModerado());
                s.limpar();
            }
            case "A|OUTRA" -> {
                if (s.etapa() != Etapa.CONFIRMANDO_RECLAMACAO) {
                    expirou(ctx);
                    return;
                }
                moderar(ctx, s.textoOriginal());
            }
            case "A|REESCREVER" -> {
                s.etapa(Etapa.ESCREVENDO_RECLAMACAO);
                wa.texto(ctx.para(), "Tudo bem. " + Textos.CONTE_INCOMODO);
            }
            default -> {
                if (op.startsWith("A|UNID|")) {
                    escolherUnidade(ctx, op.substring("A|UNID|".length()));
                } else if (!ctx.msg().temTexto()) {
                    wa.texto(ctx.para(), "Por enquanto eu só entendo mensagens de texto. ✍️ Pode escrever?");
                } else if (s.etapa() == Etapa.ESCOLHENDO_UNIDADE) {
                    escolherUnidade(ctx, ctx.msg().texto());
                } else {
                    moderar(ctx, ctx.msg().texto());
                }
            }
        }
    }

    /** Tela [3]. */
    private void listarUnidades(Contexto ctx) {
        listarUnidades(ctx, null);
    }

    /**
     * Tela [3]: até 10 unidades, uma lista para tocar; mais que isso, o pedido para digitar o número.
     * {@code aviso} (unidade não encontrada, a própria unidade) vai na mesma mensagem, antes do pedido.
     */
    private void listarUnidades(Contexto ctx, String aviso) {
        Morador eu = ctx.ativo();
        List<Unidade> outras = odr.unidades(eu.condominioId()).stream()
                .filter(u -> !u.nome().equals(eu.unidade())).toList();
        if (outras.isEmpty()) {
            wa.texto(ctx.para(), "Não há outras unidades cadastradas no seu condomínio.");
            return;
        }
        ctx.sessao().limpar();
        ctx.sessao().etapa(Etapa.ESCOLHENDO_UNIDADE);
        String antes = aviso == null ? "" : aviso + "\n\n";
        if (outras.size() <= 10) {
            List<Opcao> opcoes = outras.stream().map(u -> new Opcao("A|UNID|" + u.nome(), u.rotulo(), null)).toList();
            wa.lista(ctx.para(), antes + Textos.SELECIONE_UNIDADE, "Ver unidades", List.of(new Secao(null, opcoes)));
        } else {
            wa.texto(ctx.para(), antes + "Digite o número da unidade do vizinho com quem você deseja dialogar (ex.: "
                    + outras.getFirst().nome() + ").");
        }
    }

    private void escolherUnidade(Contexto ctx, String entrada) {
        Morador eu = ctx.ativo();
        String alvo = simplificar(entrada);
        Unidade escolhida = odr.unidades(eu.condominioId()).stream()
                .filter(u -> alvo.equals(simplificar(u.nome())) || alvo.endsWith(simplificar(u.nome())))
                .max(Comparator.comparingInt(u -> u.nome().length()))
                .orElse(null);
        if (escolhida == null) {
            listarUnidades(ctx, "Não encontrei a unidade \"" + entrada.strip() + "\" no seu condomínio.");
            return;
        }
        if (escolhida.nome().equals(eu.unidade())) {
            listarUnidades(ctx, "Essa é a sua própria unidade. 🙂");
            return;
        }
        ctx.sessao().paraSindico(false);
        ctx.sessao().unidadeAlvo(escolhida.nome());
        ctx.sessao().etapa(Etapa.ESCREVENDO_RECLAMACAO);
        wa.texto(ctx.para(), Textos.CONTE_INCOMODO);
    }

    /** Tela [4] -> IA (reescrita + detector de caso crítico) -> Tela [5]. */
    private void moderar(Contexto ctx, String texto) {
        Sessao s = ctx.sessao();
        s.textoOriginal(texto);
        String moderado;
        try {
            var moderacao = mediacao.moderar(texto,
                    () -> ia.reescrever(texto, s.paraSindico(), odr.documentos(ctx.ativo().condominioId())));
            if (moderacao.critico()) {
                s.limpar();
                mediacao.criticoNaReclamacao(ctx, ctx.ativo(), moderacao.gravidade());
                return;
            }
            moderado = moderacao.texto();
        } catch (Exception e) {
            log.error("IA falhou ao reescrever reclamação", e);
            s.etapa(Etapa.ESCREVENDO_RECLAMACAO);
            wa.texto(ctx.para(), "Não consegui falar com a SophIA agora. 😕 Pode mandar sua mensagem de novo em instantes?");
            return;
        }
        s.textoModerado(moderado);
        s.etapa(Etapa.CONFIRMANDO_RECLAMACAO);
        wa.botoes(ctx.para(), Textos.COMPREENDI + "\n\n" + citacao(moderado) + "\n\n" + Textos.POSSO_CONFIRMAR, List.of(
                new Botao("A|OK", "Sim, pode enviar"), new Botao("A|OUTRA", "Outra versão"),
                new Botao("A|REESCREVER", "Escrever de novo")));
    }

    private void expirou(Contexto ctx) {
        wa.texto(ctx.para(), "Essa opção não vale mais. 🙂");
        ctx.sessao().limpar();
        menu.inicial(ctx);
    }

    private static String simplificar(String texto) {
        return texto == null ? "" : texto.toLowerCase().replaceAll("[^a-z0-9]", "");
    }
}
