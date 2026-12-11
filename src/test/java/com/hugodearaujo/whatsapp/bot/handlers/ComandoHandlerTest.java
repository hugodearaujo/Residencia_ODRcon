package com.hugodearaujo.whatsapp.bot.handlers;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;

import java.time.Instant;
import java.util.List;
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
import com.hugodearaujo.whatsapp.odr.Morador;

@ExtendWith(MockitoExtension.class)
class ComandoHandlerTest {

    @Mock
    private Menu menu;

    private ComandoHandler handler;

    @BeforeEach
    void setUp() {
        handler = new ComandoHandler(menu);
    }

    @Test
    @DisplayName("aceita menu, cancelar e trocar mesmo com acento, caixa alta e pontuação")
    void aceitaComandos() {
        assertThat(handler.aceita(ctx("menu"))).isTrue();
        assertThat(handler.aceita(ctx("MENU!!!"))).isTrue();
        assertThat(handler.aceita(ctx("cancelar"))).isTrue();
        assertThat(handler.aceita(ctx("início"))).isTrue();
        assertThat(handler.aceita(ctx("voltar"))).isTrue();
        assertThat(handler.aceita(ctx("sair"))).isTrue();
        assertThat(handler.aceita(ctx("trocar"))).isTrue();
        assertThat(handler.aceita(ctx("Trocar unidade"))).isTrue();
    }

    @Test
    @DisplayName("não aceita texto comum, botão nem mídia")
    void naoAceitaOutros() {
        assertThat(handler.aceita(ctx("quero reclamar do vizinho"))).isFalse();
        assertThat(handler.aceita(ctx("menu", "MENU|NOVO"))).isFalse();
        assertThat(handler.aceita(ctx(null))).isFalse();
    }

    @Test
    @DisplayName("menu limpa o rascunho e volta ao início")
    void tratarMenu() {
        Contexto ctx = ctx("menu");
        ctx.sessao().etapa(Etapa.CONFIRMANDO_RECLAMACAO);

        handler.tratar(ctx);

        assertThat(ctx.sessao().etapa()).isEqualTo(Etapa.LIVRE);
        verify(menu).inicial(ctx);
        verify(menu, never()).escolherUnidade(ctx);
    }

    @Test
    @DisplayName("trocar unidade só troca quando o número tem mais de uma residência")
    void tratarTrocar() {
        Contexto comDuas = ctx("trocar", null, morador("100"), morador("101"));
        handler.tratar(comDuas);
        verify(menu).escolherUnidade(comDuas);

        Contexto comUma = ctx("trocar");
        handler.tratar(comUma);
        verify(menu).inicial(comUma);
    }

    @Test
    @DisplayName("aceita o nome dos botões do menu digitado: meus diálogos e abrir diálogo")
    void aceitaBotoesDigitados() {
        assertThat(handler.aceita(ctx("Meus diálogos"))).isTrue();
        assertThat(handler.aceita(ctx("meus  dialogos"))).isTrue();
        assertThat(handler.aceita(ctx("Abrir diálogo"))).isTrue();
        assertThat(handler.aceita(ctx("novo diálogo"))).isTrue();
        assertThat(handler.aceita(ctx("abrir diálogo com o vizinho do 101"))).isFalse();
    }

    @Test
    @DisplayName("meus diálogos digitado mostra a lista; abrir diálogo digitado abre o diálogo")
    void tratarBotoesDigitados() {
        Contexto meus = ctx("Meus diálogos");
        handler.tratar(meus);
        verify(menu).meusDialogos(meus);

        Contexto novo = ctx("abrir diálogo");
        novo.sessao().etapa(Etapa.CONFIRMANDO_RECLAMACAO);
        handler.tratar(novo);
        verify(menu).abrirDialogo(novo);
        assertThat(novo.sessao().etapa()).isEqualTo(Etapa.LIVRE);
    }

    @Test
    @DisplayName("com várias unidades e nenhuma escolhida, meus diálogos pede a unidade antes")
    void botoesDigitadosSemUnidadeEscolhida() {
        Contexto ctx = ctx("meus diálogos", null, morador("100"), morador("101"));

        handler.tratar(ctx);

        verify(menu).inicial(ctx);
        verify(menu, never()).meusDialogos(ctx);
    }

    private static Contexto ctx(String texto) {
        return ctx(texto, null, morador("100"));
    }

    private static Contexto ctx(String texto, String opcaoId, Morador... moradores) {
        IncomingMessage msg = new IncomingMessage("wamid.1", "5579988361716", "Ana", Instant.now(),
                texto == null ? "image" : "text", texto, opcaoId);
        return new Contexto(msg, new Sessao(), List.of(moradores));
    }

    private static Morador morador(String unidade) {
        return new Morador(UUID.randomUUID(), UUID.randomUUID(), "Ana", "79988361716",
                UUID.randomUUID(), "Jardim", unidade, "Apartamento");
    }
}
