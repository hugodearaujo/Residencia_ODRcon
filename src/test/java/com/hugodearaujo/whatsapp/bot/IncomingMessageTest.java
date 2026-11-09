package com.hugodearaujo.whatsapp.bot;

import static org.assertj.core.api.Assertions.assertThat;

import java.time.Instant;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

class IncomingMessageTest {

    @Test
    @DisplayName("temTexto ignora nulo, vazio e só espaços")
    void temTexto() {
        assertThat(msg("oi", null).temTexto()).isTrue();
        assertThat(msg("  oi  ", null).temTexto()).isTrue();
        assertThat(msg(null, null).temTexto()).isFalse();
        assertThat(msg("", null).temTexto()).isFalse();
        assertThat(msg("   ", null).temTexto()).isFalse();
    }

    @Test
    @DisplayName("escolheuOpcao é true para qualquer id não nulo")
    void escolheuOpcao() {
        assertThat(msg(null, "MENU|NOVO").escolheuOpcao()).isTrue();
        assertThat(msg(null, "").escolheuOpcao()).isTrue();
        assertThat(msg("texto", null).escolheuOpcao()).isFalse();
    }

    private static IncomingMessage msg(String texto, String opcaoId) {
        return new IncomingMessage("wamid.1", "5579988361716", "Ana", Instant.now(),
                texto == null ? "interactive" : "text", texto, opcaoId);
    }
}
