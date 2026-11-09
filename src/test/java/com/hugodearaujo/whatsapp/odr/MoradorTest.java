package com.hugodearaujo.whatsapp.odr;

import static org.assertj.core.api.Assertions.assertThat;

import java.util.UUID;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

class MoradorTest {

    @Test
    @DisplayName("monta o rótulo conforme o tipo da unidade")
    void rotulo() {
        assertThat(Morador.rotulo("Apartamento", "101")).isEqualTo("Apto 101");
        assertThat(Morador.rotulo("Casa", "3")).isEqualTo("Casa 3");
        assertThat(Morador.rotulo("Terreno", "X")).isEqualTo("Unidade X");
        assertThat(Morador.rotulo(null, "9")).isEqualTo("Unidade 9");
    }

    @Test
    @DisplayName("usa o tipo e a unidade da própria residência")
    void rotuloDaResidencia() {
        Morador m = morador("Apartamento", "202");
        assertThat(m.rotulo()).isEqualTo("Apto 202");
    }

    @Test
    @DisplayName("primeiro nome tolera espaços e nome ausente")
    void primeiroNome() {
        assertThat(morador("Casa", "1").primeiroNome()).isEqualTo("Ana");
        assertThat(new Morador(UUID.randomUUID(), UUID.randomUUID(), "  João   Pedro  ", null,
                UUID.randomUUID(), "Condomínio", "2", "Casa").primeiroNome()).isEqualTo("João");
        assertThat(new Morador(UUID.randomUUID(), UUID.randomUUID(), null, null,
                UUID.randomUUID(), "Condomínio", "2", "Casa").primeiroNome()).isEmpty();
        assertThat(new Morador(UUID.randomUUID(), UUID.randomUUID(), "   ", null,
                UUID.randomUUID(), "Condomínio", "2", "Casa").primeiroNome()).isEmpty();
    }

    @Test
    @DisplayName("Unidade usa o mesmo rótulo de Morador")
    void unidade() {
        assertThat(new Unidade("101", "Apartamento").rotulo()).isEqualTo("Apto 101");
        assertThat(new Unidade("7", "Casa").rotulo()).isEqualTo("Casa 7");
        assertThat(new Unidade("9", null).rotulo()).isEqualTo("Unidade 9");
    }

    private static Morador morador(String tipo, String unidade) {
        return new Morador(UUID.randomUUID(), UUID.randomUUID(), "Ana Maria", "79999999999",
                UUID.randomUUID(), "Condomínio Jardim", unidade, tipo);
    }
}
