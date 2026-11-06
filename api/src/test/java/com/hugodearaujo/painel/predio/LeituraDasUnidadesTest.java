package com.hugodearaujo.painel.predio;

import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.api.Test;

class LeituraDasUnidadesTest {

    @Test
    void exemplosDoContrato() {
        var l = PredioService.Leitura.de("101", "Apartamento");
        assertThat(l.andar()).isEqualTo(1);
        assertThat(l.fim()).isEqualTo("01");
        assertThat(l.bloco()).isNull();

        l = PredioService.Leitura.de("1203", "Apartamento");
        assertThat(l.andar()).isEqualTo(12);
        assertThat(l.fim()).isEqualTo("03");

        l = PredioService.Leitura.de("B-304", "Apartamento");
        assertThat(l.bloco()).isEqualTo("B");
        assertThat(l.andar()).isEqualTo(3);
        assertThat(l.fim()).isEqualTo("04");
    }

    @Test
    void variacoes() {
        assertThat(PredioService.Leitura.de("Apto 502", "Apartamento").andar()).isEqualTo(5);
        assertThat(PredioService.Leitura.de("apartamento A/101", "Apartamento").bloco()).isEqualTo("A");
        assertThat(PredioService.Leitura.de("1 101", "Apartamento").bloco()).isEqualTo("1");
        assertThat(PredioService.Leitura.de("Casa 3", "Casa").casa()).isEqualTo(3);
        assertThat(PredioService.Leitura.de("lote 12", "Outro").casa()).isEqualTo(12);
        // tipo Casa com nome só de número também é casa
        assertThat(PredioService.Leitura.de("7", "Casa").ehCasa()).isTrue();
        var outra = PredioService.Leitura.de("Portaria", "Outro");
        assertThat(outra.apartamento()).isFalse();
        assertThat(outra.ehCasa()).isFalse();
        assertThat(PredioService.Leitura.de("Bloco A 101", "Apartamento").apartamento()).isFalse();
        assertThat(PredioService.Leitura.de("12", "Apartamento").apartamento()).isFalse();
    }

    @Test
    void ordemNatural() {
        assertThat(PredioService.natural("2", "10")).isNegative();
        assertThat(PredioService.natural("A-2", "A-10")).isNegative();
        assertThat(PredioService.natural("Casa 2", "Casa 10")).isNegative();
        assertThat(PredioService.natural("B", "A")).isPositive();
    }
}
