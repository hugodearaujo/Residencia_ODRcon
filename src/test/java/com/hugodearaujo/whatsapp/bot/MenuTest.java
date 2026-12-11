package com.hugodearaujo.whatsapp.bot;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import com.hugodearaujo.whatsapp.client.WhatsappClient;
import com.hugodearaujo.whatsapp.client.WhatsappClient.Botao;
import com.hugodearaujo.whatsapp.client.WhatsappClient.Opcao;
import com.hugodearaujo.whatsapp.client.WhatsappClient.Secao;
import com.hugodearaujo.whatsapp.mediacao.MediacaoService;
import com.hugodearaujo.whatsapp.odr.Morador;
import com.hugodearaujo.whatsapp.odr.OdrRepository;
import com.hugodearaujo.whatsapp.odr.Requerimento;

@ExtendWith(MockitoExtension.class)
class MenuTest {

    private static final UUID CONDOMINIO = UUID.randomUUID();

    @Mock
    private WhatsappClient wa;
    @Mock
    private MediacaoService mediacao;
    @Mock
    private OdrRepository odr;

    private Menu menu;
    private Morador morador;

    @BeforeEach
    void setUp() {
        menu = new Menu(wa, mediacao, odr);
        morador = morador("100");
    }

    @Test
    @DisplayName("menu inicial mostra nome, unidade e diálogos pendentes")
    void inicialComPendentes() {
        Contexto ctx = ctx(morador);
        when(mediacao.pendentes(morador)).thenReturn(1L);

        menu.inicial(ctx);

        @SuppressWarnings("unchecked")
        ArgumentCaptor<List<Botao>> botoes = ArgumentCaptor.forClass(List.class);
        verify(wa).botoes(eq(ctx.para()), org.mockito.ArgumentMatchers.contains("Olá, *Ana*"), botoes.capture());
        assertThat(botoes.getValue()).extracting(Botao::id).containsExactly("MENU|NOVO", "MENU|MEUS");
        assertThat(botoes.getValue()).extracting(Botao::titulo).containsExactly("Abrir diálogo", "Meus diálogos");
    }

    @Test
    @DisplayName("abrir diálogo limpa o rascunho e manda a introdução e o termo de aceite")
    void abrirDialogo() {
        Contexto ctx = ctx(morador);
        ctx.sessao().etapa(Etapa.CONFIRMANDO_RECLAMACAO);

        menu.abrirDialogo(ctx);

        assertThat(ctx.sessao().etapa()).isEqualTo(Etapa.LIVRE);
        verify(wa).texto(ctx.para(), com.hugodearaujo.whatsapp.mediacao.Textos.INTRO);
        @SuppressWarnings("unchecked")
        ArgumentCaptor<List<Botao>> botoes = ArgumentCaptor.forClass(List.class);
        verify(wa).botoes(eq(ctx.para()), eq(com.hugodearaujo.whatsapp.mediacao.Textos.TERMO), botoes.capture());
        assertThat(botoes.getValue()).extracting(Botao::id).containsExactly("A|PROSSEGUIR", "A|SAIR");
    }

    @Test
    @DisplayName("menu inicial usa singular/plural certo para pendentes")
    void inicialTextoDePendentes() {
        Contexto ctx = ctx(morador);
        when(mediacao.pendentes(morador)).thenReturn(2L);

        menu.inicial(ctx);

        verify(wa).botoes(eq(ctx.para()), org.mockito.ArgumentMatchers.contains("2* diálogos"), any());
    }

    @Test
    @DisplayName("menu inicial com várias residências inclui o botão de trocar unidade")
    void inicialComVariasUnidades() {
        Morador segunda = morador("101");
        Contexto ctx = ctx(morador, segunda);
        ctx.sessao().residenciaAtiva(morador.residenciaId());
        when(mediacao.pendentes(morador)).thenReturn(0L);

        menu.inicial(ctx);

        @SuppressWarnings("unchecked")
        ArgumentCaptor<List<Botao>> botoes = ArgumentCaptor.forClass(List.class);
        verify(wa).botoes(eq(ctx.para()), any(), botoes.capture());
        assertThat(botoes.getValue()).extracting(Botao::id)
                .containsExactly("MENU|NOVO", "MENU|MEUS", "MENU|TROCAR");
    }

    @Test
    @DisplayName("sem residência ativa, o menu pede para escolher a unidade")
    void inicialSemUnidadeAtiva() {
        Contexto ctx = ctx(morador, morador("101"));

        menu.inicial(ctx);

        verify(wa).lista(eq(ctx.para()), org.mockito.ArgumentMatchers.contains("mais de uma unidade"),
                eq("Escolher unidade"), any());
    }

    @Test
    @DisplayName("escolherUnidade lista no máximo 10 residências com id P|residencia")
    void escolherUnidadeLimitaA10() {
        List<Morador> moradores = new ArrayList<>();
        for (int i = 0; i < 12; i++) {
            moradores.add(morador(String.valueOf(100 + i)));
        }
        Contexto ctx = ctx(moradores.toArray(Morador[]::new));

        menu.escolherUnidade(ctx);

        @SuppressWarnings("unchecked")
        ArgumentCaptor<List<Secao>> secoes = ArgumentCaptor.forClass(List.class);
        verify(wa).lista(eq(ctx.para()), any(), eq("Escolher unidade"), secoes.capture());
        List<Opcao> opcoes = secoes.getValue().getFirst().opcoes();
        assertThat(opcoes).hasSize(10);
        assertThat(opcoes.getFirst().id()).isEqualTo("P|" + moradores.getFirst().residenciaId());
        assertThat(opcoes.getFirst().descricao()).contains("Ana").contains("Jardim");
    }

    @Test
    @DisplayName("sem diálogos, Meus diálogos convida a abrir um")
    void meusDialogosVazio() {
        Contexto ctx = ctx(morador);
        ctx.sessao().residenciaAtiva(morador.residenciaId());
        when(odr.casosDo(morador)).thenReturn(List.of());

        menu.meusDialogos(ctx);

        verify(wa).botoes(eq(ctx.para()), org.mockito.ArgumentMatchers.contains("ainda não tem diálogos"), any());
    }

    @Test
    @DisplayName("com diálogos, Meus diálogos monta a lista a partir do serviço")
    void meusDialogosComCasos() {
        Contexto ctx = ctx(morador);
        ctx.sessao().residenciaAtiva(morador.residenciaId());
        Requerimento r = new Requerimento(UUID.randomUUID(), CONDOMINIO, morador.userId(), UUID.randomUUID(),
                "101", "Barulho", "mediacao", "Música", "aberto", null, null, null, null,
                java.time.OffsetDateTime.now());
        Opcao item = new Opcao("C|VER|" + r.id(), "Com Apto 101", "Você abriu · aguardando o vizinho");
        when(odr.casosDo(morador)).thenReturn(List.of(r));
        when(mediacao.itemDaLista(r, morador)).thenReturn(item);

        menu.meusDialogos(ctx);

        @SuppressWarnings("unchecked")
        ArgumentCaptor<List<Secao>> secoes = ArgumentCaptor.forClass(List.class);
        verify(wa).lista(eq(ctx.para()), org.mockito.ArgumentMatchers.contains("Seus diálogos"), eq("Ver diálogos"),
                secoes.capture());
        assertThat(secoes.getValue().getFirst().opcoes()).containsExactly(item);
    }

    private static Contexto ctx(Morador... moradores) {
        IncomingMessage msg = new IncomingMessage("wamid.1", "5579988361716", "Ana", Instant.now(),
                "text", "oi", null);
        return new Contexto(msg, new Sessao(), List.of(moradores));
    }

    private static Morador morador(String unidade) {
        return new Morador(UUID.randomUUID(), UUID.randomUUID(), "Ana", "79988361716",
                CONDOMINIO, "Jardim", unidade, "Apartamento");
    }
}
