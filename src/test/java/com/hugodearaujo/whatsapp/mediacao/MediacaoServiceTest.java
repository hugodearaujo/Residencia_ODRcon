package com.hugodearaujo.whatsapp.mediacao;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyList;
import static org.mockito.ArgumentMatchers.contains;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.time.Instant;
import java.time.OffsetDateTime;
import java.time.ZoneOffset;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import com.hugodearaujo.whatsapp.bot.Contexto;
import com.hugodearaujo.whatsapp.bot.IncomingMessage;
import com.hugodearaujo.whatsapp.bot.Sessao;
import com.hugodearaujo.whatsapp.bot.SessaoStore;
import com.hugodearaujo.whatsapp.client.WhatsappClient;
import com.hugodearaujo.whatsapp.ia.Mediador;
import com.hugodearaujo.whatsapp.ia.RecusaDaIaException;
import com.hugodearaujo.whatsapp.odr.Condominio;
import com.hugodearaujo.whatsapp.odr.ConversaCaso;
import com.hugodearaujo.whatsapp.odr.Morador;
import com.hugodearaujo.whatsapp.odr.OdrRepository;
import com.hugodearaujo.whatsapp.odr.Requerimento;
import com.hugodearaujo.whatsapp.odr.Unidade;
import com.hugodearaujo.whatsapp.testutil.ExecutorDireto;

@ExtendWith(MockitoExtension.class)
class MediacaoServiceTest {

    private static final UUID CASO = UUID.randomUUID();
    private static final UUID CONDOMINIO = UUID.randomUUID();
    private static final UUID REQUERENTE_ID = UUID.randomUUID();
    private static final UUID REQUERIDO_ID = UUID.randomUUID();
    private static final UUID SINDICO_ID = UUID.randomUUID();
    private static final String TELEFONE = "5579988361716";

    @Mock
    private OdrRepository odr;
    @Mock
    private Mediador ia;
    @Mock
    private WhatsappClient wa;
    @Mock
    private SessaoStore sessoes;

    private MediacaoService service;
    private Morador requerente;
    private Morador requerido;

    @BeforeEach
    void setUp() {
        service = new MediacaoService(odr, ia, wa, sessoes, ExecutorDireto.novo());
        requerente = morador(REQUERENTE_ID, "100");
        requerido = morador(REQUERIDO_ID, "101");
    }

    // ---------- estado ----------

    @Test
    @DisplayName("encerrado com termo, concordância ou resumo conta como acordo")
    void estadoEncerradoComAcordo() {
        assertThat(service.estado(req("encerrado", null, "TERMO", null, "101"), List.of()))
                .isEqualTo(EstadoCaso.ENCERRADO_COM_ACORDO);
        assertThat(service.estado(req("encerrado", null, null, OffsetDateTime.now(), "101"), List.of()))
                .isEqualTo(EstadoCaso.ENCERRADO_COM_ACORDO);
        assertThat(service.estado(req("encerrado", "resumo", null, null, "101"), List.of()))
                .isEqualTo(EstadoCaso.ENCERRADO_COM_ACORDO);
    }

    @Test
    @DisplayName("encerrado sem termo, concordância nem resumo conta como sem acordo")
    void estadoEncerradoSemAcordo() {
        assertThat(service.estado(req("encerrado", null, null, null, "101"), List.of()))
                .isEqualTo(EstadoCaso.ENCERRADO_SEM_ACORDO);
    }

    @Test
    @DisplayName("sem resposta do requerido, a vez é do requerido")
    void estadoAguardandoRequeridoAceitar() {
        assertThat(service.estado(req("aberto", null, null, null, "101"), List.of()))
                .isEqualTo(EstadoCaso.AGUARDANDO_REQUERIDO_ACEITAR);
        assertThat(service.estado(req("aberto", null, null, null, "101"),
                List.of(conversa(REQUERENTE_ID, "minha reclamação", "usuario"))))
                .isEqualTo(EstadoCaso.AGUARDANDO_REQUERIDO_ACEITAR);
        assertThat(service.estado(req("aberto", null, null, null, "101"),
                List.of(conversa(REQUERIDO_ID, "texto da IA", "ia"))))
                .isEqualTo(EstadoCaso.AGUARDANDO_REQUERIDO_ACEITAR);
    }

    @Test
    @DisplayName("com resposta do requerido e sem proposta, a vez é do requerente")
    void estadoAguardandoRequerenteAvaliar() {
        assertThat(service.estado(req("aberto", null, null, null, "101"),
                List.of(conversa(REQUERIDO_ID, "minha resposta", "usuario"))))
                .isEqualTo(EstadoCaso.AGUARDANDO_REQUERENTE_AVALIAR);
    }

    @Test
    @DisplayName("com proposta gravada, a vez é do requerido")
    void estadoAguardandoRequeridoProposta() {
        assertThat(service.estado(req("aberto", "proposta da SophIA", null, null, "101"),
                List.of(conversa(REQUERIDO_ID, "minha resposta", "usuario"))))
                .isEqualTo(EstadoCaso.AGUARDANDO_REQUERIDO_PROPOSTA);
    }

    @Test
    @DisplayName("identifica requerente e requerido pelo usuário, condomínio e unidade")
    void partesDoCaso() {
        Requerimento r = req("aberto", null, null, null, "101");

        assertThat(service.ehRequerente(requerente, r)).isTrue();
        assertThat(service.ehRequerente(requerido, r)).isFalse();
        assertThat(service.ehRequerido(requerido, r)).isTrue();
        assertThat(service.ehRequerente(morador(REQUERENTE_ID, "101"), r)).isTrue();
        assertThat(service.ehRequerido(morador(UUID.randomUUID(), "101"), r)).isTrue();
        assertThat(service.ehRequerido(morador(UUID.randomUUID(), "102"), r)).isFalse();
        assertThat(service.ehRequerido(new Morador(UUID.randomUUID(), REQUERIDO_ID, "Ana", null,
                UUID.randomUUID(), "Outro", "101", "Apartamento"), r)).isFalse();
    }

    @Test
    @DisplayName("a vez de agir segue o estado do caso")
    void vezDe() {
        Requerimento r = req("aberto", null, null, null, "101");

        assertThat(service.vezDe(requerido, r, EstadoCaso.AGUARDANDO_REQUERIDO_ACEITAR)).isTrue();
        assertThat(service.vezDe(requerente, r, EstadoCaso.AGUARDANDO_REQUERIDO_ACEITAR)).isFalse();
        assertThat(service.vezDe(requerente, r, EstadoCaso.AGUARDANDO_REQUERENTE_AVALIAR)).isTrue();
        assertThat(service.vezDe(requerido, r, EstadoCaso.AGUARDANDO_REQUERIDO_PROPOSTA)).isTrue();
        assertThat(service.vezDe(requerente, r, EstadoCaso.ENCERRADO_SEM_ACORDO)).isFalse();
    }

    // ---------- moderação ----------

    @Test
    @DisplayName("moderar reescreve e devolve a avaliação de gravidade comum")
    void moderarCasoComum() {
        when(ia.avaliarGravidade("barulho")).thenReturn(Mediador.Avaliacao.COMUM);

        MediacaoService.Moderacao moderacao = service.moderar("barulho", () -> "texto limpo");

        assertThat(moderacao.texto()).isEqualTo("texto limpo");
        assertThat(moderacao.critico()).isFalse();
    }

    @Test
    @DisplayName("moderar marca caso crítico quando o detector aponta gravidade")
    void moderarCasoCritico() {
        when(ia.avaliarGravidade("agressão")).thenReturn(new Mediador.Avaliacao(true, "crime", "agressão"));

        MediacaoService.Moderacao moderacao = service.moderar("agressão", () -> "texto limpo");

        assertThat(moderacao.critico()).isTrue();
        assertThat(moderacao.gravidade().categoria()).isEqualTo("crime");
    }

    @Test
    @DisplayName("recusa da IA na reescrita vira caso crítico, mesmo sem avaliação")
    void moderarComRecusaDaReescrita() {
        when(ia.avaliarGravidade("x")).thenReturn(Mediador.Avaliacao.COMUM);

        MediacaoService.Moderacao moderacao = service.moderar("x", () -> {
            throw new RecusaDaIaException("violence");
        });

        assertThat(moderacao.texto()).isNull();
        assertThat(moderacao.critico()).isTrue();
        assertThat(moderacao.gravidade().motivo()).contains("violence");
    }

    @Test
    @DisplayName("falha na avaliação de gravidade não impede a reescrita")
    void moderarComFalhaNaGravidade() {
        when(ia.avaliarGravidade("x")).thenThrow(new IllegalStateException("fora do ar"));

        MediacaoService.Moderacao moderacao = service.moderar("x", () -> "texto");

        assertThat(moderacao.texto()).isEqualTo("texto");
        assertThat(moderacao.critico()).isFalse();
    }

    // ---------- abertura do diálogo ----------

    @Test
    @DisplayName("abrir para um vizinho grava o requerimento e avisa quando não há WhatsApp")
    void abrirParaVizinho() {
        Contexto ctx = contexto(requerente);
        Requerimento r = req("aberto", null, null, null, "101");
        when(odr.criarRequerimento(requerente, "101", "barulho")).thenReturn(CASO);
        when(odr.requerimento(CASO)).thenReturn(Optional.of(r));

        service.abrir(ctx, requerente, "101", "barulho");

        verify(odr).criarRequerimento(requerente, "101", "barulho");
        verify(wa).texto(ctx.para(), Textos.CONFIRMACAO_FINAL);
        verify(wa).texto(eq(ctx.para()), contains("ainda não tem WhatsApp"));
    }

    @Test
    @DisplayName("abrir para o síndico cria o requerimento sem unidade requerida")
    void abrirParaSindico() {
        Contexto ctx = contexto(requerente);
        Requerimento r = req(SINDICO_ID, "aberto", null, null, null, null);
        when(odr.sindicoDe(CONDOMINIO)).thenReturn(Optional.of(SINDICO_ID));
        when(odr.criarRequerimentoComSindico(requerente, SINDICO_ID, "barulho")).thenReturn(CASO);
        when(odr.requerimento(CASO)).thenReturn(Optional.of(r));
        when(odr.residenciasDoUsuario(SINDICO_ID, CONDOMINIO)).thenReturn(List.of());

        service.abrir(ctx, requerente, null, "barulho");

        verify(odr).criarRequerimentoComSindico(requerente, SINDICO_ID, "barulho");
        verify(wa).texto(ctx.para(), Textos.CONFIRMACAO_FINAL_SINDICO);
        verify(wa, never()).texto(any(), eq(Textos.CONFIRMACAO_FINAL));
    }

    @Test
    @DisplayName("abrir para o síndico falha quando o condomínio não tem síndico")
    void abrirSemSindico() {
        Contexto ctx = contexto(requerente);
        when(odr.sindicoDe(CONDOMINIO)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> service.abrir(ctx, requerente, null, "barulho"))
                .isInstanceOf(IllegalStateException.class)
                .hasMessageContaining("síndico");
    }

    @Test
    @DisplayName("requerido recusando encerra sem acordo e responde")
    void requeridoRecusa() {
        Contexto ctx = contexto(requerido);
        Requerimento r = req("aberto", null, null, null, "101");
        when(odr.conversas(CASO)).thenReturn(List.of());
        when(odr.encerrarSemAcordo(CASO, REQUERIDO_ID, false)).thenReturn(true);
        when(odr.residenciasDoUsuario(REQUERENTE_ID, CONDOMINIO)).thenReturn(List.of(requerente));

        service.requeridoRecusa(ctx, r, requerido);

        verify(odr).encerrarSemAcordo(CASO, REQUERIDO_ID, false);
        verify(wa).texto(eq(ctx.para()), contains(Textos.SAIDA));
    }

    @Test
    @DisplayName("requerido aceitando o termo mostra a reclamação e entra na etapa de resposta")
    void requeridoAceitaTermo() {
        Contexto ctx = contexto(requerido);
        Requerimento r = req("aberto", null, null, null, "101");
        when(odr.conversas(CASO)).thenReturn(List.of());
        when(odr.residenciasDoUsuario(REQUERENTE_ID, CONDOMINIO)).thenReturn(List.of(requerente));

        service.requeridoAceitaTermo(ctx, r, requerido);

        assertThat(ctx.sessao().casoId()).isEqualTo(CASO);
        assertThat(ctx.sessao().etapa()).isEqualTo(com.hugodearaujo.whatsapp.bot.Etapa.ESCREVENDO_RESPOSTA);
        verify(wa).texto(eq(ctx.para()), contains("Música alta"));
        verify(wa).texto(eq(ctx.para()), contains(Textos.COMO_RESOLVER));
    }

    // ---------- caso direcionado ao síndico ----------

    @Test
    @DisplayName("síndico recebe convite próprio, com a unidade de quem trouxe a situação")
    void conviteDoSindico() {
        Morador sindico = morador(SINDICO_ID, "1501");
        Requerimento r = req(SINDICO_ID, "aberto", null, null, null, null);
        when(sessoes.destinoPara("79988361716")).thenReturn(TELEFONE);
        when(odr.conversas(CASO)).thenReturn(List.of());
        when(odr.residenciasDoUsuario(REQUERENTE_ID, CONDOMINIO)).thenReturn(List.of(requerente));

        service.apresentar(r, sindico);

        @SuppressWarnings("unchecked")
        org.mockito.ArgumentCaptor<List<WhatsappClient.Botao>> botoes = org.mockito.ArgumentCaptor.forClass(List.class);
        verify(wa).botoes(eq(TELEFONE), contains("O morador do *Apto 100* trouxe uma situação para você, como síndico"),
                botoes.capture());
        assertThat(botoes.getValue()).extracting(WhatsappClient.Botao::titulo).containsExactly("Ver e responder", "Agora não");
        verify(wa, never()).botoes(any(), contains("dialogar com o seu vizinho"), any());
    }

    @Test
    @DisplayName("síndico que aceita vai direto à situação, sem o termo de uso dos moradores")
    void sindicoNaoRecebeTermoDeUso() {
        Morador sindico = morador(SINDICO_ID, "1501");
        Contexto ctx = contexto(sindico);
        Requerimento r = req(SINDICO_ID, "aberto", null, null, null, null);
        when(odr.conversas(CASO)).thenReturn(List.of());
        when(odr.residenciasDoUsuario(REQUERENTE_ID, CONDOMINIO)).thenReturn(List.of(requerente));

        service.requeridoAceita(ctx, r, sindico);

        verify(wa, never()).botoes(any(), contains(Textos.TERMO), any());
        verify(wa).texto(eq(ctx.para()), contains("trouxe a seguinte situação ao síndico"));
        assertThat(ctx.sessao().etapa()).isEqualTo(com.hugodearaujo.whatsapp.bot.Etapa.ESCREVENDO_RESPOSTA);
    }

    @Test
    @DisplayName("síndico que não responde: o morador é avisado e não recebe a oferta de levar ao síndico")
    void sindicoRecusa() {
        Morador sindico = morador(SINDICO_ID, "1501");
        Contexto ctx = contexto(sindico);
        Requerimento r = req(SINDICO_ID, "aberto", null, null, null, null);
        when(odr.conversas(CASO)).thenReturn(List.of());
        when(odr.residenciasDoUsuario(REQUERENTE_ID, CONDOMINIO)).thenReturn(List.of(requerente));
        when(sessoes.destinoPara("79988361716")).thenReturn(TELEFONE);

        service.requeridoRecusa(ctx, r, sindico);

        verify(odr).encerrarSemAcordo(CASO, SINDICO_ID, false);
        verify(wa).texto(eq(ctx.para()), contains(Textos.SINDICO_NAO_RESPONDE));
        verify(wa).texto(eq(TELEFONE), contains(Textos.SINDICO_RECUSOU));
        verify(wa, never()).texto(any(), contains("O vizinho preferiu"));
        verify(wa, never()).botoes(any(), contains(Textos.OFERTA_SINDICO), any());
    }

    @Test
    @DisplayName("morador satisfeito com o síndico: o síndico lê que o morador ficou satisfeito")
    void satisfeitoComOSindico() {
        Morador sindico = morador(SINDICO_ID, "1501");
        Contexto ctx = contexto(requerente);
        Requerimento r = req(SINDICO_ID, "aberto", null, null, null, null);
        when(odr.conversas(CASO)).thenReturn(List.of(conversa(SINDICO_ID, "resposta", "usuario")));
        when(odr.residenciasDoUsuario(REQUERENTE_ID, CONDOMINIO)).thenReturn(List.of(requerente));
        when(odr.residenciasDoUsuario(SINDICO_ID, CONDOMINIO)).thenReturn(List.of(sindico));
        when(sessoes.destinoPara("79988361716")).thenReturn(TELEFONE);

        service.satisfeito(ctx, r, requerente);

        verify(wa).texto(eq(TELEFONE), contains("o morador do *Apto 100* ficou satisfeito com sua resposta"));
        verify(wa, never()).texto(any(), contains("seu vizinho ficou satisfeito"));
    }

    // ---------- avaliação da resposta e propostas ----------

    @Test
    @DisplayName("requerente satisfeito encerra com acordo e manda o termo")
    void satisfeitoGeraTermo() {
        Contexto ctx = contexto(requerente);
        Requerimento r = req("aberto", null, null, null, "101");
        when(odr.conversas(CASO)).thenReturn(List.of(conversa(REQUERIDO_ID, "resposta", "usuario")));
        when(odr.requerenteSatisfeito(CASO, REQUERENTE_ID)).thenReturn(true);
        when(odr.requerimento(CASO)).thenReturn(Optional.of(r));
        when(odr.condominio(CONDOMINIO)).thenReturn(new Condominio("Jardim", "Rua 1", null, "Aracaju"));
        when(odr.nomeDoUsuario(REQUERENTE_ID)).thenReturn("Ana");
        when(odr.nomeDoUsuario(REQUERIDO_ID)).thenReturn("João");
        when(odr.residenciasDoUsuario(REQUERIDO_ID, CONDOMINIO)).thenReturn(List.of(requerido));
        when(odr.documentos(CONDOMINIO)).thenReturn(List.of());
        when(ia.redigirTermo(any(), anyList())).thenReturn("TERMO");

        service.satisfeito(ctx, r, requerente);

        verify(odr).requerenteSatisfeito(CASO, REQUERENTE_ID);
        verify(odr).salvarTermo(CASO, "TERMO");
        verify(wa).texto(eq(ctx.para()), contains(Textos.SUCESSO_REQUERENTE));
    }

    @Test
    @DisplayName("requerente insatisfeito gera proposta e, concordando, envia ao requerido")
    void insatisfeitoEPropostaAceita() {
        Contexto ctx = contexto(requerente);
        Requerimento r = req("aberto", null, null, null, "101");
        when(odr.conversas(CASO)).thenReturn(List.of(conversa(REQUERIDO_ID, "resposta", "usuario")));
        when(odr.documentos(CONDOMINIO)).thenReturn(List.of());
        when(ia.proporSolucao(eq("Música alta"), anyList(), anyList())).thenReturn("proposta de meio-termo");
        when(odr.salvarProposta(CASO, REQUERENTE_ID, "proposta de meio-termo")).thenReturn(true);
        when(odr.requerimento(CASO)).thenReturn(Optional.of(r));
        when(odr.residenciasDoUsuario(REQUERIDO_ID, CONDOMINIO)).thenReturn(List.of(requerido));

        service.insatisfeito(ctx, r, requerente);
        service.propostaPeloRequerente(ctx, r, requerente, true);

        verify(ia).proporSolucao(eq("Música alta"), anyList(), anyList());
        verify(odr).salvarProposta(CASO, REQUERENTE_ID, "proposta de meio-termo");
        verify(wa).texto(eq(ctx.para()), contains(Textos.AGUARDANDO));
    }

    @Test
    @DisplayName("requerente recusando a proposta encerra sem acordo")
    void propostaRecusadaPeloRequerente() {
        Contexto ctx = contexto(requerente);
        Requerimento r = req("aberto", null, null, null, "101");
        when(odr.conversas(CASO)).thenReturn(List.of(conversa(REQUERIDO_ID, "resposta", "usuario")));
        when(odr.encerrarSemAcordo(CASO, REQUERENTE_ID, false)).thenReturn(true);
        when(odr.residenciasDoUsuario(REQUERIDO_ID, CONDOMINIO)).thenReturn(List.of(requerido));

        service.propostaPeloRequerente(ctx, r, requerente, false);

        verify(odr).encerrarSemAcordo(CASO, REQUERENTE_ID, false);
        verify(wa).texto(eq(ctx.para()), contains(Textos.SEM_ACORDO));
    }

    @Test
    @DisplayName("requerido aceitando a proposta registra a concordância e gera o termo")
    void propostaAceitaPeloRequerido() {
        Contexto ctx = contexto(requerido);
        Requerimento r = req("aberto", "proposta", null, null, "101");
        when(odr.conversas(CASO)).thenReturn(List.of(conversa(REQUERIDO_ID, "resposta", "usuario")));
        when(odr.requerimento(CASO)).thenReturn(Optional.of(r));
        when(odr.condominio(CONDOMINIO)).thenReturn(new Condominio("Jardim", "Rua 1", null, "Aracaju"));
        when(odr.nomeDoUsuario(REQUERENTE_ID)).thenReturn("Ana");
        when(odr.nomeDoUsuario(REQUERIDO_ID)).thenReturn("João");
        when(odr.residenciasDoUsuario(REQUERENTE_ID, CONDOMINIO)).thenReturn(List.of(requerente));
        when(odr.residenciasDoUsuario(REQUERIDO_ID, CONDOMINIO)).thenReturn(List.of(requerido));
        when(odr.documentos(CONDOMINIO)).thenReturn(List.of());
        when(ia.redigirTermo(any(), anyList())).thenReturn("TERMO");

        service.propostaPeloRequerido(ctx, r, requerido, true);

        verify(odr).concordarComProposta(CASO, REQUERIDO_ID);
        verify(odr).salvarTermo(CASO, "TERMO");
        verify(wa).texto(eq(ctx.para()), contains(Textos.PROPOSTA_SUCESSO_REQUERIDO));
    }

    @Test
    @DisplayName("requerido recusando a proposta encerra sem acordo e limpa a proposta")
    void propostaRecusadaPeloRequerido() {
        Contexto ctx = contexto(requerido);
        Requerimento r = req("aberto", "proposta", null, null, "101");
        when(odr.conversas(CASO)).thenReturn(List.of(conversa(REQUERIDO_ID, "resposta", "usuario")));
        when(odr.encerrarSemAcordo(CASO, REQUERIDO_ID, true)).thenReturn(true);
        when(odr.residenciasDoUsuario(REQUERENTE_ID, CONDOMINIO)).thenReturn(List.of(requerente));

        service.propostaPeloRequerido(ctx, r, requerido, false);

        verify(odr).encerrarSemAcordo(CASO, REQUERIDO_ID, true);
        verify(wa).texto(eq(ctx.para()), contains(Textos.SEM_ACORDO));
    }

    @Test
    @DisplayName("estado que já avançou avisa e mostra a situação atual")
    void estadoQueMudou() {
        Contexto ctx = contexto(requerente);
        Requerimento r = req("encerrado", "resumo", null, null, "101");
        when(odr.conversas(CASO)).thenReturn(List.of());
        when(odr.requerimento(CASO)).thenReturn(Optional.of(r));

        service.satisfeito(ctx, r, requerente);

        verify(wa).texto(ctx.para(), "Esse diálogo já avançou desde aquela mensagem. Veja como ele está agora:");
        verify(wa).texto(eq(ctx.para()), contains("*Situação:* encerrado com acordo"));
        verify(odr, never()).requerenteSatisfeito(any(), any());
    }

    // ---------- levar ao síndico ----------

    @Test
    @DisplayName("recusar levar ao síndico só responde ao requerente")
    void naoLevarAoSindico() {
        Contexto ctx = contexto(requerente);
        Requerimento r = req("encerrado", null, null, null, "101");
        when(odr.sindicoDe(CONDOMINIO)).thenReturn(Optional.of(SINDICO_ID));

        service.levarAoSindico(ctx, r, requerente, false);

        verify(wa).texto(ctx.para(), Textos.SEM_SINDICO_AGORA);
        verify(odr, never()).criarRequerimentoComSindico(any(), any(), any());
    }

    @Test
    @DisplayName("levar ao síndico cria um novo requerimento uma vez só")
    void levarAoSindicoUmaVez() {
        Contexto ctx = contexto(requerente);
        Requerimento r = req("encerrado", null, null, null, "101");
        Requerimento novo = req(SINDICO_ID, "aberto", null, null, null, null);
        when(odr.sindicoDe(CONDOMINIO)).thenReturn(Optional.of(SINDICO_ID));
        when(odr.nomeDoUsuario(REQUERENTE_ID)).thenReturn("Ana");
        when(odr.nomeDoUsuario(REQUERIDO_ID)).thenReturn("João");
        when(odr.conversas(CASO)).thenReturn(List.of(conversa(REQUERIDO_ID, "resposta", "usuario")));
        when(odr.condominio(CONDOMINIO)).thenReturn(new Condominio("Jardim", "Rua 1", null, "Aracaju"));
        when(odr.documentos(CONDOMINIO)).thenReturn(List.of());
        when(ia.resumirParaSindico(any(), anyList())).thenReturn("RESUMO");
        when(odr.criarRequerimentoComSindico(eq(requerente), eq(SINDICO_ID), any())).thenReturn(UUID.randomUUID());
        when(odr.requerimento(any())).thenReturn(Optional.of(novo));
        when(odr.residenciasDoUsuario(SINDICO_ID, CONDOMINIO)).thenReturn(List.of());

        service.levarAoSindico(ctx, r, requerente, true);
        service.levarAoSindico(ctx, r, requerente, true);

        verify(odr, times(1)).criarRequerimentoComSindico(eq(requerente), eq(SINDICO_ID), any());
        verify(wa).texto(eq(ctx.para()), contains("já foi levado ao síndico"));
    }

    @Test
    @DisplayName("meus diálogos monta a linha com a unidade e a situação")
    void itemDaLista() {
        Requerimento r = req("aberto", null, null, null, "101");
        when(odr.conversas(CASO)).thenReturn(List.of());
        when(odr.unidades(CONDOMINIO)).thenReturn(List.of(new Unidade("101", "Apartamento")));

        var opcao = service.itemDaLista(r, requerente);

        assertThat(opcao.id()).isEqualTo("C|VER|" + CASO);
        assertThat(opcao.titulo()).isEqualTo("Com Apto 101 · 01/02");
        assertThat(opcao.descricao()).isEqualTo("Você abriu · aguardando o vizinho");
    }

    @Test
    @DisplayName("pendentes conta os casos em que é a vez do morador")
    void pendentes() {
        Requerimento r = req("aberto", null, null, null, "101");
        when(odr.casosDo(requerido)).thenReturn(List.of(r));
        when(odr.conversas(CASO)).thenReturn(List.of());

        assertThat(service.pendentes(requerido)).isEqualTo(1);
        assertThat(service.pendentes(requerente)).isZero();
    }

    // ---------- helpers ----------

    private static Contexto contexto(Morador... moradores) {
        Sessao sessao = new Sessao();
        IncomingMessage msg = new IncomingMessage("wamid.1", TELEFONE, "Ana", Instant.now(), "text", "oi", null);
        return new Contexto(msg, sessao, List.of(moradores));
    }

    private static Morador morador(UUID userId, String unidade) {
        return new Morador(UUID.randomUUID(), userId, "Ana", "79988361716",
                CONDOMINIO, "Jardim", unidade, "Apartamento");
    }

    private static Requerimento req(String status, String resumo, String documento,
                                    OffsetDateTime requerenteConcordouEm, String unidade) {
        return req(REQUERIDO_ID, status, resumo, documento, requerenteConcordouEm, unidade);
    }

    private static Requerimento req(UUID requeridoId, String status, String resumo, String documento,
                                    OffsetDateTime requerenteConcordouEm, String unidade) {
        return new Requerimento(CASO, CONDOMINIO, REQUERENTE_ID, requeridoId, unidade, "Barulho",
                "mediacao", "Música alta", status, resumo, documento, requerenteConcordouEm, null,
                OffsetDateTime.of(2026, 2, 1, 10, 0, 0, 0, ZoneOffset.ofHours(-3)));
    }

    private static ConversaCaso conversa(UUID userId, String mensagem, String tipo) {
        return new ConversaCaso(userId, mensagem, tipo,
                OffsetDateTime.of(2026, 2, 1, 10, 0, 0, 0, ZoneOffset.ofHours(-3)));
    }
}
