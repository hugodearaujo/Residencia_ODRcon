package com.hugodearaujo.whatsapp.odr;

import static org.assertj.core.api.Assertions.assertThat;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

class UnidadeTest {

    @Test
    @DisplayName("Gera rótulo correto para Apartamento")
    void rotuloApartamento() {
        Unidade u = new Unidade("101", "Apartamento");
        assertThat(u.rotulo()).isEqualTo("Apto 101");
    }

    @Test
    @DisplayName("Gera rótulo correto para Casa")
    void rotuloCasa() {
        Unidade u = new Unidade("42", "Casa");
        assertThat(u.rotulo()).isEqualTo("Casa 42");
    }

    @Test
    @DisplayName("Gera rótulo genérico para outros tipos")
    void rotuloGenerico() {
        Unidade u = new Unidade("B-03", "Lote");
        assertThat(u.rotulo()).isEqualTo("Unidade B-03");
    }
}
