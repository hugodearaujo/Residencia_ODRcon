package com.hugodearaujo.painel.auth;

import static org.assertj.core.api.Assertions.assertThat;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.time.ZoneOffset;

import org.junit.jupiter.api.Test;

class LimiteDeTentativasTest {

    static class Relogio extends Clock {
        Instant agora = Instant.parse("2026-11-06T12:00:00Z");

        @Override
        public java.time.ZoneId getZone() {
            return ZoneOffset.UTC;
        }

        @Override
        public Clock withZone(java.time.ZoneId zone) {
            return this;
        }

        @Override
        public Instant instant() {
            return agora;
        }
    }

    @Test
    void cincoFalhasEmQuinzeMinutosBloqueiamAteAMaisAntigaExpirar() {
        Relogio r = new Relogio();
        LimiteDeTentativas l = new LimiteDeTentativas(r);
        for (int i = 0; i < 5; i++) {
            assertThat(l.bloqueadoPor("A@x.com", "1.1.1.1")).isZero();
            l.falhou("a@x.com ", "1.1.1.1");
            r.agora = r.agora.plus(Duration.ofMinutes(1));
        }
        // falhas em t0..t0+4, agora t0+5: a de t0 expira em t0+15
        assertThat(l.bloqueadoPor("a@x.com", "1.1.1.1")).isEqualTo(Duration.ofMinutes(10).toSeconds());
        assertThat(l.bloqueadoPor("a@x.com", "2.2.2.2")).isZero();
        assertThat(l.bloqueadoPor("b@x.com", "1.1.1.1")).isZero();
        r.agora = r.agora.plus(Duration.ofMinutes(10));
        assertThat(l.bloqueadoPor("a@x.com", "1.1.1.1")).isZero();
    }

    @Test
    void sucessoZeraAsFalhas() {
        LimiteDeTentativas l = new LimiteDeTentativas(new Relogio());
        for (int i = 0; i < 4; i++) {
            l.falhou("a@x.com", "1.1.1.1");
        }
        l.sucesso("a@x.com", "1.1.1.1");
        l.falhou("a@x.com", "1.1.1.1");
        assertThat(l.bloqueadoPor("a@x.com", "1.1.1.1")).isZero();
    }
}
