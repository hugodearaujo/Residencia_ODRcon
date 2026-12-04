package com.hugodearaujo.whatsapp.bot.handlers;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.contains;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.time.Instant;
import java.time.OffsetDateTime;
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
import com.hugodearaujo.whatsapp.bot.Etapa;
import com.hugodearaujo.whatsapp.bot.IncomingMessage;
import com.hugodearaujo.whatsapp.bot.Menu;
import com.hugodearaujo.whatsapp.bot.Sessao;
import com.hugodearaujo.whatsapp.client.WhatsappClient;
import com.hugodearaujo.whatsapp.ia.Mediador;
import com.hugodearaujo.whatsapp.mediacao.MediacaoService;
import com.hugodearaujo.whatsapp.mediacao.Textos;
import com.hugodearaujo.whatsapp.odr.Morador;
import com.hugodearaujo.whatsapp.odr.OdrRepository;
import com.hugodearaujo.whatsapp.odr.Requerimento;

@ExtendWith(MockitoExtension.class)
class RespostaHandlerTest {

    private static final UUID CASO = UUID.randomUUID();
    private static final UUID CONDOMINIO = UUID.randomUUID();
    private static final UUID REQUERIDO_ID = UUID.randomUUID();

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

    private RespostaHandler handler;
    private Morador requerido;

    @BeforeEach
    void setUp() {
        handler = new RespostaHandler(wa, odr, ia, mediacao, menu);
        requerido = new Morador(UUID.randomUUID(), REQUERIDO_ID, "João", "79988361716",
                CONDOMINIO, "Jardim", "101", "Apartamento");
    }

    @Test
    @DisplayName("aceita opções R| e texto livre nas etapas de resposta")
    void aceita() {
        assertThat(handler.aceita(ctx("R|OK", null, Etapa.CONFIRMANDO_RESPOSTA, CASO))).isTrue();
        assertThat(handler.aceita(ctx("", "texto", Etapa.ESCREVENDO_RESPOSTA, CASO))).isTrue();
        assertThat(handler.aceita(ctx("", "texto", Etapa.CONFIRMANDO_RESPOSTA, CASO))).isTrue();
        assertThat(handler.aceita(ctx("", "texto", Etapa.LIVRE, CASO))).isFalse();
        assertThat(handler.aceita(ctx("A|OK", null, Etapa.LIVRE, CASO))).isFalse();
    }

    @Test
    @DisplayName("sem caso na sessão, a opção expira")
    void semCaso() {
        Contexto ctx = ctx("R|OK", null, Etapa.CONFIRMANDO_RESPOSTA, null);

        handler.tratar(ctx);

        verify(wa).texto(ctx.para(), "Essa opção não vale mais. 🙂");
        verify(menu).inicial(ctx);
    }

    @Test
    @DisplayName("R|OK com etapa errada expira")
    void okForaDeHora() {
        Contexto ctx = ctx("R|OK", null, Etapa.ESCREVENDO_RESPOSTA, CASO);

        handler.tratar(ctx);

        verify(wa).texto(ctx.para(), "Essa opção não vale mais. 🙂");
        verify(menu).inicial(ctx);
    }

    @Test
    @DisplayName("R|OK confirma a resposta no caso")
    void okConfirma() {
        Contexto ctx = ctx("R|OK", null, Etapa.CONFIRMANDO_RESPOSTA, CASO);
        ctx.sessao().textoModerado("Vou evitar barulho após as 22h.");

        handler.tratar(ctx);

        verify(mediacao).registrarResposta(ctx, CASO, requerido, "Vou evitar barulho após as 22h.");
        assertThat(ctx.sessao().etapa()).isEqualTo(Etapa.LIVRE);
    }

    @Test
    @DisplayName("R|REESCREVER volta para a etapa de escrever")
    void reescrever() {
        Contexto ctx = ctx("R|REESCREVER", null, Etapa.CONFIRMANDO_RESPOSTA, CASO);

        handler.tratar(ctx);

        assertThat(ctx.sessao().etapa()).isEqualTo(Etapa.ESCREVENDO_RESPOSTA);
        verify(wa).texto(eq(ctx.para()), contains(Textos.COMO_RESOLVER));
    }

    @Test
    @DisplayName("mensagem que não é texto é recusada educadamente")
    void mensagemNaoTexto() {
        Contexto ctx = ctx("", null, Etapa.ESCREVENDO_RESPOSTA, CASO);

        handler.tratar(ctx);

        verify(wa).texto(eq(ctx.para()), contains("só entendo mensagens de texto"));
    }

    @Test
    @DisplayName("resposta é reescrita com a reclamação como contexto e confirmada")
    void moderarResposta() {
        Contexto ctx = ctx("", "vou parar com o barulho", Etapa.ESCREVENDO_RESPOSTA, CASO);
        Requerimento r = req();
        when(odr.requerimento(CASO)).thenReturn(Optional.of(r));
        when(mediacao.moderar(eq("vou parar com o barulho"), any()))
                .thenReturn(new MediacaoService.Moderacao("Vou evitar barulho após as 22h.", Mediador.Avaliacao.COMUM));

        handler.tratar(ctx);

        assertThat(ctx.sessao().textoOriginal()).isEqualTo("vou parar com o barulho");
        assertThat(ctx.sessao().textoModerado()).isEqualTo("Vou evitar barulho após as 22h.");
        assertThat(ctx.sessao().etapa()).isEqualTo(Etapa.CONFIRMANDO_RESPOSTA);
        verify(wa).botoes(eq(ctx.para()), contains(Textos.COMPREENDI), any());
    }

    @Test
    @DisplayName("resposta crítica encerra o diálogo e não é repassada")
    void respostaCritica() {
        Contexto ctx = ctx("", "vou quebrar tudo", Etapa.ESCREVENDO_RESPOSTA, CASO);
        Requerimento r = req();
        Mediador.Avaliacao avaliacao = new Mediador.Avaliacao(true, "crime", "ameaça");
        when(odr.requerimento(CASO)).thenReturn(Optional.of(r));
        when(mediacao.moderar(eq("vou quebrar tudo"), any()))
                .thenReturn(new MediacaoService.Moderacao(null, avaliacao));

        handler.tratar(ctx);

        verify(mediacao).criticoNaResposta(ctx, CASO, requerido, avaliacao);
        assertThat(ctx.sessao().etapa()).isEqualTo(Etapa.LIVRE);
    }

    @Test
    @DisplayName("falha da IA pede para o morador tentar de novo")
    void falhaDaIA() {
        Contexto ctx = ctx("", "vou parar", Etapa.ESCREVENDO_RESPOSTA, CASO);
        when(odr.requerimento(CASO)).thenReturn(Optional.of(req()));
        when(mediacao.moderar(eq("vou parar"), any())).thenThrow(new IllegalStateException("fora do ar"));

        handler.tratar(ctx);

        assertThat(ctx.sessao().etapa()).isEqualTo(Etapa.ESCREVENDO_RESPOSTA);
        verify(wa).texto(eq(ctx.para()), contains("Não consegui falar com a SophIA"));
    }

    private Contexto ctx(String opcao, String texto, Etapa etapa, UUID casoId) {
        IncomingMessage msg = new IncomingMessage("wamid.1", "5579988361716", "João", Instant.now(),
                "text", texto, opcao.isEmpty() ? null : opcao);
        Sessao sessao = new Sessao();
        sessao.etapa(etapa);
        sessao.casoId(casoId);
        return new Contexto(msg, sessao, List.of(requerido));
    }

    private static Requerimento req() {
        return new Requerimento(CASO, CONDOMINIO, UUID.randomUUID(), REQUERIDO_ID, "101", "Barulho",
                "mediacao", "Música alta", "aberto", null, null, null, null, OffsetDateTime.now());
    }
}
