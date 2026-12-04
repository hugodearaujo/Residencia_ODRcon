package com.hugodearaujo.whatsapp.bot.handlers;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.contains;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.never;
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
import com.hugodearaujo.whatsapp.bot.IncomingMessage;
import com.hugodearaujo.whatsapp.bot.Menu;
import com.hugodearaujo.whatsapp.bot.Sessao;
import com.hugodearaujo.whatsapp.client.WhatsappClient;
import com.hugodearaujo.whatsapp.mediacao.MediacaoService;
import com.hugodearaujo.whatsapp.odr.Morador;
import com.hugodearaujo.whatsapp.odr.OdrRepository;
import com.hugodearaujo.whatsapp.odr.Requerimento;

@ExtendWith(MockitoExtension.class)
class CasoHandlerTest {

    private static final UUID CASO = UUID.randomUUID();
    private static final UUID CONDOMINIO = UUID.randomUUID();
    private static final UUID REQUERENTE_ID = UUID.randomUUID();
    private static final UUID REQUERIDO_ID = UUID.randomUUID();

    @Mock
    private MediacaoService mediacao;
    @Mock
    private OdrRepository odr;
    @Mock
    private WhatsappClient wa;
    @Mock
    private Menu menu;

    private CasoHandler handler;
    private Morador requerente;
    private Morador requerido;

    @BeforeEach
    void setUp() {
        handler = new CasoHandler(mediacao, odr, wa, menu);
        requerente = morador(REQUERENTE_ID, "100");
        requerido = morador(REQUERIDO_ID, "101");
    }

    @Test
    @DisplayName("só aceita opções que começam com C|")
    void aceita() {
        assertThat(handler.aceita(ctx(requerente, "C|VER|" + CASO))).isTrue();
        assertThat(handler.aceita(ctx(requerente, "MENU|NOVO"))).isFalse();
        assertThat(handler.aceita(ctx(requerente, "P|1"))).isFalse();
    }

    @Test
    @DisplayName("caso inexistente avisa e volta ao menu")
    void casoInexistente() {
        Contexto ctx = ctx(requerente, "C|VER");

        handler.tratar(ctx);

        verify(wa).texto(ctx.para(), "Não encontrei esse diálogo.");
        verify(menu).inicial(ctx);
    }

    @Test
    @DisplayName("ação do requerido age como a residência requerida")
    void acaoDoRequerido() {
        Contexto ctx = ctx(requerido, "C|ACEITA|" + CASO);
        Requerimento r = req();
        when(odr.requerimento(CASO)).thenReturn(Optional.of(r));
        when(mediacao.ehRequerido(requerido, r)).thenReturn(true);

        handler.tratar(ctx);

        assertThat(ctx.sessao().residenciaAtiva()).isEqualTo(requerido.residenciaId());
        verify(mediacao).requeridoAceita(ctx, r, requerido);
        verify(mediacao, never()).ver(any(), any(), any());
    }

    @Test
    @DisplayName("ação do requerente age como a residência requerente")
    void acaoDoRequerente() {
        Contexto ctx = ctx(requerente, "C|SATISF|" + CASO);
        Requerimento r = req();
        when(odr.requerimento(CASO)).thenReturn(Optional.of(r));
        when(mediacao.ehRequerente(requerente, r)).thenReturn(true);

        handler.tratar(ctx);

        verify(mediacao).satisfeito(ctx, r, requerente);
    }

    @Test
    @DisplayName("quando nenhuma residência é parte do caso, avisa")
    void nenhumaParte() {
        Contexto ctx = ctx(requerente, "C|ACEITA|" + CASO);
        Requerimento r = req();
        when(odr.requerimento(CASO)).thenReturn(Optional.of(r));
        when(mediacao.ehRequerido(requerente, r)).thenReturn(false);

        handler.tratar(ctx);

        verify(wa).texto(ctx.para(), "Esse diálogo não é com nenhuma das suas unidades.");
    }

    @Test
    @DisplayName("VER prefere a unidade ativa quando ela é parte do caso")
    void verPrefereUnidadeAtiva() {
        Contexto ctx = ctx(requerente, requerido, "C|VER|" + CASO);
        ctx.sessao().residenciaAtiva(requerido.residenciaId());
        Requerimento r = req();
        when(odr.requerimento(CASO)).thenReturn(Optional.of(r));
        when(mediacao.ehRequerido(requerido, r)).thenReturn(true);

        handler.tratar(ctx);

        verify(mediacao).ver(ctx, r, requerido);
    }

    @Test
    @DisplayName("VER cai para a primeira residência que for parte")
    void verSemUnidadeAtiva() {
        Contexto ctx = ctx(requerente, requerido, "C|VER|" + CASO);
        Requerimento r = req();
        when(odr.requerimento(CASO)).thenReturn(Optional.of(r));
        when(mediacao.ehRequerente(requerente, r)).thenReturn(false);
        when(mediacao.ehRequerido(requerente, r)).thenReturn(false);
        when(mediacao.ehRequerente(requerido, r)).thenReturn(true);

        handler.tratar(ctx);

        verify(mediacao).ver(ctx, r, requerido);
    }

    @Test
    @DisplayName("ações de proposta e de síndico chegam ao serviço com o booleano certo")
    void demaisAcoes() {
        Requerimento r = req();
        when(odr.requerimento(CASO)).thenReturn(Optional.of(r));
        when(mediacao.ehRequerido(requerido, r)).thenReturn(true);
        when(mediacao.ehRequerente(requerente, r)).thenReturn(true);

        Contexto proposta = ctx(requerido, "C|PROPB_NAO|" + CASO);
        handler.tratar(proposta);
        verify(mediacao).propostaPeloRequerido(proposta, r, requerido, false);

        Contexto sindico = ctx(requerente, "C|SINDICO|" + CASO);
        handler.tratar(sindico);
        verify(mediacao).levarAoSindico(sindico, r, requerente, true);
    }

    @Test
    @DisplayName("ação desconhecida volta ao menu depois de identificar a parte")
    void acaoDesconhecida() {
        Contexto ctx = ctx(requerente, "C|FOO|" + CASO);
        Requerimento r = req();
        when(odr.requerimento(CASO)).thenReturn(Optional.of(r));
        when(mediacao.ehRequerente(requerente, r)).thenReturn(true);

        handler.tratar(ctx);

        verify(menu).inicial(ctx);
    }

    private static Contexto ctx(Morador... moradores) {
        return ctx(moradores[0], "C|VER|" + CASO, moradores);
    }

    private static Contexto ctx(Morador morador, String opcao) {
        return ctx(morador, opcao, morador);
    }

    private static Contexto ctx(Morador primeiro, Morador segundo, String opcao) {
        return ctx(primeiro, opcao, primeiro, segundo);
    }

    private static Contexto ctx(Morador morador, String opcao, Morador... moradores) {
        IncomingMessage msg = new IncomingMessage("wamid.1", "5579988361716", "Ana", Instant.now(),
                "interactive", "título", opcao);
        return new Contexto(msg, new Sessao(), List.of(moradores));
    }

    private static Requerimento req() {
        return new Requerimento(CASO, CONDOMINIO, REQUERENTE_ID, REQUERIDO_ID, "101", "Barulho",
                "mediacao", "Música alta", "aberto", null, null, null, null, OffsetDateTime.now());
    }

    private static Morador morador(UUID userId, String unidade) {
        return new Morador(UUID.randomUUID(), userId, "Ana", "79988361716",
                CONDOMINIO, "Jardim", unidade, "Apartamento");
    }
}
