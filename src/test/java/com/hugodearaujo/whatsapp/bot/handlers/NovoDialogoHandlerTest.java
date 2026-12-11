package com.hugodearaujo.whatsapp.bot.handlers;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.AdditionalMatchers.and;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.contains;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import com.hugodearaujo.whatsapp.bot.Contexto;
import com.hugodearaujo.whatsapp.bot.Etapa;
import com.hugodearaujo.whatsapp.bot.IncomingMessage;
import com.hugodearaujo.whatsapp.bot.Menu;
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

@ExtendWith(MockitoExtension.class)
class NovoDialogoHandlerTest {

    private static final UUID CONDOMINIO = UUID.randomUUID();

    @Mock
    private WhatsappClient wa;
    @Mock
    private OdrRepository odr;
    @Mock
    private Mediador ia;
    @Mock
    private MediacaoService mediacao;
    @Mock
    private Menu menu;

    private NovoDialogoHandler handler;
    private Morador morador;

    @BeforeEach
    void setUp() {
        handler = new NovoDialogoHandler(wa, odr, ia, mediacao, menu);
        morador = new Morador(UUID.randomUUID(), UUID.randomUUID(), "Ana", "79988361716",
                CONDOMINIO, "Jardim", "100", "Apartamento");
    }

    @Test
    @DisplayName("aceita o menu, opções A| e texto livre nas etapas do fluxo")
    void aceita() {
        assertThat(handler.aceita(ctx("MENU|NOVO", null, Etapa.LIVRE))).isTrue();
        assertThat(handler.aceita(ctx("A|UNID|101", null, Etapa.LIVRE))).isTrue();
        assertThat(handler.aceita(ctx("", "barulho", Etapa.ESCREVENDO_RECLAMACAO))).isTrue();
        assertThat(handler.aceita(ctx("", "barulho", Etapa.CONFIRMANDO_RECLAMACAO))).isTrue();
        assertThat(handler.aceita(ctx("", "barulho", Etapa.LIVRE))).isFalse();
        assertThat(handler.aceita(ctx("X|Y", null, Etapa.LIVRE))).isFalse();
    }

    @Test
    @DisplayName("MENU|NOVO abre o diálogo pelo menu (introdução e termo de aceite)")
    void menuNovo() {
        Contexto ctx = ctx("MENU|NOVO", null, Etapa.LIVRE);

        handler.tratar(ctx);

        verify(menu).abrirDialogo(ctx);
    }

    @Test
    @DisplayName("A|SAIR encerra com a mensagem de despedida")
    void sair() {
        Contexto ctx = ctx("A|SAIR", null, Etapa.LIVRE);

        handler.tratar(ctx);

        verify(wa).texto(ctx.para(), Textos.SAIDA);
    }

    @Test
    @DisplayName("A|PROSSEGUIR pergunta vizinho ou síndico quando há síndico disponível")
    void prosseguirComSindico() {
        Contexto ctx = ctx("A|PROSSEGUIR", null, Etapa.LIVRE);
        when(mediacao.sindicoDisponivel(morador)).thenReturn(true);

        handler.tratar(ctx);

        verify(wa).botoes(eq(ctx.para()), eq(Textos.VIZINHO_OU_SINDICO), any());
    }

    @Test
    @DisplayName("sem síndico disponível, A|PROSSEGUIR já lista as unidades")
    void prosseguirSemSindico() {
        Contexto ctx = ctx("A|PROSSEGUIR", null, Etapa.LIVRE);
        when(mediacao.sindicoDisponivel(morador)).thenReturn(false);
        when(odr.unidades(CONDOMINIO)).thenReturn(List.of(unidade("100"), unidade("101"), unidade("102")));

        handler.tratar(ctx);

        @SuppressWarnings("unchecked")
        ArgumentCaptor<List<Secao>> secoes = ArgumentCaptor.forClass(List.class);
        verify(wa).lista(eq(ctx.para()), eq(Textos.SELECIONE_UNIDADE), eq("Ver unidades"), secoes.capture());
        assertThat(secoes.getValue().getFirst().opcoes()).extracting(Opcao::id)
                .containsExactly("A|UNID|101", "A|UNID|102");
        assertThat(ctx.sessao().etapa()).isEqualTo(Etapa.ESCOLHENDO_UNIDADE);
    }

    @Test
    @DisplayName("com mais de 10 unidades, pede para digitar o número")
    void listarMaisDeDezUnidades() {
        Contexto ctx = ctx("A|VIZINHO", null, Etapa.LIVRE);
        List<Unidade> unidades = new java.util.ArrayList<>();
        unidades.add(unidade("100"));
        for (int i = 101; i <= 112; i++) {
            unidades.add(unidade(String.valueOf(i)));
        }
        when(odr.unidades(CONDOMINIO)).thenReturn(unidades);

        handler.tratar(ctx);

        verify(wa).texto(eq(ctx.para()), contains("Digite o número da unidade"));
        verify(wa, never()).lista(any(), any(), any(), any());
    }

    @Test
    @DisplayName("A|SINDICO pula a unidade e vai direto para a reclamação")
    void paraSindico() {
        Contexto ctx = ctx("A|SINDICO", null, Etapa.LIVRE);

        handler.tratar(ctx);

        assertThat(ctx.sessao().paraSindico()).isTrue();
        assertThat(ctx.sessao().etapa()).isEqualTo(Etapa.ESCREVENDO_RECLAMACAO);
        verify(wa).texto(ctx.para(), Textos.CONTE_INCOMODO);
    }

    @Test
    @DisplayName("escolher unidade válida guarda o alvo e pede a reclamação")
    void escolherUnidadePorBotao() {
        Contexto ctx = ctx("A|UNID|101", null, Etapa.LIVRE);
        when(odr.unidades(CONDOMINIO)).thenReturn(List.of(unidade("100"), unidade("101")));

        handler.tratar(ctx);

        assertThat(ctx.sessao().unidadeAlvo()).isEqualTo("101");
        assertThat(ctx.sessao().paraSindico()).isFalse();
        assertThat(ctx.sessao().etapa()).isEqualTo(Etapa.ESCREVENDO_RECLAMACAO);
        verify(wa).texto(ctx.para(), Textos.CONTE_INCOMODO);
    }

    @Test
    @DisplayName("escolher a própria unidade avisa e lista de novo")
    void escolherPropriaUnidade() {
        Contexto ctx = ctx("A|UNID|100", null, Etapa.LIVRE);
        when(odr.unidades(CONDOMINIO)).thenReturn(List.of(unidade("100"), unidade("101")));

        handler.tratar(ctx);

        // aviso e pedido numa mensagem só
        verify(wa).lista(eq(ctx.para()), and(contains("própria unidade"), contains(Textos.SELECIONE_UNIDADE)),
                eq("Ver unidades"), any());
        verify(wa, never()).texto(any(), any());
    }

    @Test
    @DisplayName("unidade inexistente avisa e lista de novo")
    void escolherUnidadeInexistente() {
        Contexto ctx = ctx("A|UNID|999", null, Etapa.LIVRE);
        when(odr.unidades(CONDOMINIO)).thenReturn(List.of(unidade("100"), unidade("101")));

        handler.tratar(ctx);

        verify(wa).lista(eq(ctx.para()), and(contains("Não encontrei a unidade \"999\""),
                contains(Textos.SELECIONE_UNIDADE)), eq("Ver unidades"), any());
        verify(wa, never()).texto(any(), any());
    }

    @Test
    @DisplayName("com mais de 10 unidades, pede o número numa mensagem só, com o aviso antes")
    void condominioGrandePedeONumero() {
        Contexto ctx = ctx("", "9999", Etapa.ESCOLHENDO_UNIDADE);
        List<Unidade> muitas = java.util.stream.IntStream.rangeClosed(100, 112)
                .mapToObj(n -> unidade(String.valueOf(n))).toList();
        when(odr.unidades(CONDOMINIO)).thenReturn(muitas);

        handler.tratar(ctx);

        verify(wa).texto(ctx.para(), "Não encontrei a unidade \"9999\" no seu condomínio.\n\n"
                + "Digite o número da unidade do vizinho com quem você deseja dialogar (ex.: 101).");
        verify(wa, never()).lista(any(), any(), any(), any());
        assertThat(ctx.sessao().etapa()).isEqualTo(Etapa.ESCOLHENDO_UNIDADE);
    }

    @Test
    @DisplayName("na etapa de escolha, texto digitado também escolhe a unidade")
    void escolherUnidadePorTexto() {
        Contexto ctx = ctx("", "Apto 101", Etapa.ESCOLHENDO_UNIDADE);
        when(odr.unidades(CONDOMINIO)).thenReturn(List.of(unidade("100"), unidade("101")));

        handler.tratar(ctx);

        assertThat(ctx.sessao().unidadeAlvo()).isEqualTo("101");
    }

    @Test
    @DisplayName("mensagem que não é texto é recusada educadamente")
    void mensagemNaoTexto() {
        Contexto ctx = ctx("", null, Etapa.LIVRE);
        ctx = new Contexto(ctx.msg(), ctx.sessao(), ctx.moradores());

        handler.tratar(ctx);

        verify(wa).texto(eq(ctx.para()), contains("só entendo mensagens de texto"));
    }

    @Test
    @DisplayName("texto no fluxo é reescrito e confirmado com botões")
    void moderarReclamacao() {
        Contexto ctx = ctx("", "o vizinho é um babaca", Etapa.ESCREVENDO_RECLAMACAO);
        when(mediacao.moderar(eq("o vizinho é um babaca"), any()))
                .thenReturn(new MediacaoService.Moderacao("O vizinho faz barulho.", Mediador.Avaliacao.COMUM));

        handler.tratar(ctx);

        assertThat(ctx.sessao().textoOriginal()).isEqualTo("o vizinho é um babaca");
        assertThat(ctx.sessao().textoModerado()).isEqualTo("O vizinho faz barulho.");
        assertThat(ctx.sessao().etapa()).isEqualTo(Etapa.CONFIRMANDO_RECLAMACAO);
        verify(wa).botoes(eq(ctx.para()), contains(Textos.COMPREENDI), any());
    }

    @Test
    @DisplayName("caso crítico encerra a reclamação sem criar requerimento")
    void reclamacaoCritica() {
        Contexto ctx = ctx("", "meu vizinho me agrediu", Etapa.ESCREVENDO_RECLAMACAO);
        Mediador.Avaliacao avaliacao = new Mediador.Avaliacao(true, "crime", "agressão");
        when(mediacao.moderar(eq("meu vizinho me agrediu"), any()))
                .thenReturn(new MediacaoService.Moderacao(null, avaliacao));

        handler.tratar(ctx);

        verify(mediacao).criticoNaReclamacao(ctx, morador, avaliacao);
        assertThat(ctx.sessao().etapa()).isEqualTo(Etapa.LIVRE);
        verify(mediacao, never()).abrir(any(), any(), any(), any());
    }

    @Test
    @DisplayName("falha da IA pede para o morador tentar de novo")
    void falhaDaIA() {
        Contexto ctx = ctx("", "barulho", Etapa.ESCREVENDO_RECLAMACAO);
        when(mediacao.moderar(eq("barulho"), any())).thenThrow(new IllegalStateException("fora do ar"));

        handler.tratar(ctx);

        assertThat(ctx.sessao().etapa()).isEqualTo(Etapa.ESCREVENDO_RECLAMACAO);
        verify(wa).texto(eq(ctx.para()), contains("Não consegui falar com a SophIA"));
    }

    @Test
    @DisplayName("A|OK com etapa errada expira e volta ao menu")
    void okForaDeHora() {
        Contexto ctx = ctx("A|OK", null, Etapa.LIVRE);

        handler.tratar(ctx);

        verify(wa).texto(ctx.para(), "Essa opção não vale mais. 🙂");
        verify(menu).inicial(ctx);
    }

    @Test
    @DisplayName("A|OK confirma a reclamação e abre o diálogo")
    void okConfirma() {
        Contexto ctx = ctx("A|OK", null, Etapa.CONFIRMANDO_RECLAMACAO);
        ctx.sessao().unidadeAlvo("101");
        ctx.sessao().textoModerado("O vizinho faz barulho.");

        handler.tratar(ctx);

        verify(mediacao).abrir(ctx, morador, "101", "O vizinho faz barulho.");
        assertThat(ctx.sessao().etapa()).isEqualTo(Etapa.LIVRE);
    }

    @Test
    @DisplayName("A|REESCREVER volta para a etapa de escrever")
    void reescrever() {
        Contexto ctx = ctx("A|REESCREVER", null, Etapa.CONFIRMANDO_RECLAMACAO);

        handler.tratar(ctx);

        assertThat(ctx.sessao().etapa()).isEqualTo(Etapa.ESCREVENDO_RECLAMACAO);
        verify(wa).texto(eq(ctx.para()), contains(Textos.CONTE_INCOMODO));
    }

    private Contexto ctx(String opcao, String texto, Etapa etapa) {
        IncomingMessage msg = new IncomingMessage("wamid.1", "5579988361716", "Ana", Instant.now(),
                "text", texto, opcao.isEmpty() ? null : opcao);
        Sessao sessao = new Sessao();
        sessao.etapa(etapa);
        return new Contexto(msg, sessao, List.of(morador));
    }

    private static Unidade unidade(String nome) {
        return new Unidade(nome, "Apartamento");
    }
}
