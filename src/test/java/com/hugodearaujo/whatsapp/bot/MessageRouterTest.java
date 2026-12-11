package com.hugodearaujo.whatsapp.bot;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatCode;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.contains;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.time.Instant;
import java.util.List;
import java.util.UUID;
import java.util.concurrent.atomic.AtomicInteger;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import com.hugodearaujo.whatsapp.client.WhatsappClient;
import com.hugodearaujo.whatsapp.odr.Morador;
import com.hugodearaujo.whatsapp.odr.OdrRepository;
import com.hugodearaujo.whatsapp.testutil.ExecutorDireto;

@ExtendWith(MockitoExtension.class)
class MessageRouterTest {

    private static final String TELEFONE = "5579988361716";

    @Mock
    private WhatsappClient client;
    @Mock
    private OdrRepository odr;

    private SessaoStore sessoes;
    private Morador morador;

    @BeforeEach
    void setUp() {
        sessoes = new SessaoStore();
        morador = new Morador(UUID.randomUUID(), UUID.randomUUID(), "Ana", "79988361716",
                UUID.randomUUID(), "Condomínio", "101", "Apartamento");
    }

    @Test
    @DisplayName("descarta o reenvio da Meta com o mesmo wamid")
    void descartaReenvio() {
        when(odr.moradoresPorTelefone(TELEFONE)).thenReturn(List.of(morador));
        MessageRouter router = router(new AceitaTudo(1));
        IncomingMessage msg = msg("wamid.1");

        router.rotear(msg);
        router.rotear(msg);

        verify(odr, times(1)).moradoresPorTelefone(TELEFONE);
    }

    @Test
    @DisplayName("número fora do cadastro é ignorado em silêncio")
    void numeroDesconhecido() {
        when(odr.moradoresPorTelefone(TELEFONE)).thenReturn(List.of());
        AceitaTudo handler = new AceitaTudo(1);
        MessageRouter router = router(handler);

        router.rotear(msg("wamid.1"));

        assertThat(handler.tratadas.get()).isZero();
        verify(client, never()).marcarLidaEDigitando(any());
        verify(client, never()).texto(any(), any());
    }

    @Test
    @DisplayName("mensagem válida é marcada como lida e entregue ao primeiro handler que aceita")
    void processaMensagem() {
        when(odr.moradoresPorTelefone(TELEFONE)).thenReturn(List.of(morador));
        AceitaTudo recusa = new AceitaTudo(0);
        AceitaTudo aceita = new AceitaTudo(1);
        MessageRouter router = router(recusa, aceita);

        router.rotear(msg("wamid.1"));

        assertThat(recusa.tratadas.get()).isZero();
        assertThat(aceita.tratadas.get()).isEqualTo(1);
        verify(client).marcarLidaEDigitando("wamid.1");
        assertThat(sessoes.de(TELEFONE).waId()).isEqualTo(TELEFONE);
    }

    @Test
    @DisplayName("falha do banco descarta a mensagem sem marcar como lida")
    void bancoIndisponivel() {
        when(odr.moradoresPorTelefone(TELEFONE)).thenThrow(new IllegalStateException("fora do ar"));
        AceitaTudo handler = new AceitaTudo(1);
        MessageRouter router = router(handler);

        router.rotear(msg("wamid.1"));

        assertThat(handler.tratadas.get()).isZero();
        verify(client, never()).marcarLidaEDigitando(any());
    }

    @Test
    @DisplayName("exceção do handler vira pedido de desculpas ao usuário")
    void handlerQueFalha() {
        when(odr.moradoresPorTelefone(TELEFONE)).thenReturn(List.of(morador));
        MessageHandler quebrado = new MessageHandler() {
            @Override
            public boolean aceita(Contexto ctx) {
                return true;
            }

            @Override
            public void tratar(Contexto ctx) {
                throw new IllegalStateException("boom");
            }
        };
        MessageRouter router = router(quebrado);

        router.rotear(msg("wamid.1"));

        verify(client).texto(eq(TELEFONE), contains("Desculpe, tive um problema aqui"));
    }

    @Test
    @DisplayName("erro ao escolher o handler também vira pedido de desculpas, em vez de silêncio")
    void erroAoEscolherHandler() {
        when(odr.moradoresPorTelefone(TELEFONE)).thenReturn(List.of(morador));
        MessageHandler quebrado = new MessageHandler() {
            @Override
            public boolean aceita(Contexto ctx) {
                throw new IllegalStateException("boom no aceita");
            }

            @Override
            public void tratar(Contexto ctx) {
            }
        };

        router(quebrado).rotear(msg("wamid.1"));

        verify(client).texto(eq(TELEFONE), contains("Desculpe, tive um problema aqui"));
    }

    @Test
    @DisplayName("sem handler que aceite, a mensagem não é marcada como lida")
    void semHandler() {
        when(odr.moradoresPorTelefone(TELEFONE)).thenReturn(List.of(morador));
        MessageRouter router = router(new AceitaTudo(0));

        assertThatCode(() -> router.rotear(msg("wamid.1"))).doesNotThrowAnyException();
        verify(client, never()).marcarLidaEDigitando(any());
    }

    private MessageRouter router(MessageHandler... handlers) {
        return new MessageRouter(List.of(handlers), client, odr, sessoes, ExecutorDireto.novo());
    }

    private static IncomingMessage msg(String id) {
        return new IncomingMessage(id, TELEFONE, "Ana", Instant.now(), "text", "oi", null);
    }

    /** Handler de teste: aceita quando {@code aceitos} > 0 e conta quantas vezes tratou. */
    private static class AceitaTudo implements MessageHandler {

        private final int aceitos;
        private final AtomicInteger tratadas = new AtomicInteger();

        AceitaTudo(int aceitos) {
            this.aceitos = aceitos;
        }

        @Override
        public boolean aceita(Contexto ctx) {
            return aceitos > 0;
        }

        @Override
        public void tratar(Contexto ctx) {
            tratadas.incrementAndGet();
        }
    }
}
