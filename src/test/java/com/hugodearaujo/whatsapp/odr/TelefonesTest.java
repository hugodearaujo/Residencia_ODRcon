package com.hugodearaujo.whatsapp.odr;

import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

class TelefonesTest {

    @Test
    @DisplayName("remove tudo que não é dígito")
    void digitos() {
        assertThat(Telefones.digitos("(79) 98836-1716")).isEqualTo("79988361716");
        assertThat(Telefones.digitos("+55 79 98836-1716")).isEqualTo("5579988361716");
        assertThat(Telefones.digitos("abc")).isEmpty();
        assertThat(Telefones.digitos(null)).isEmpty();
    }

    @Test
    @DisplayName("canoniza para DDD + número sem o 9 do celular")
    void canonico() {
        assertThat(Telefones.canonico("(79) 98836-1716")).isEqualTo("7988361716");
        assertThat(Telefones.canonico("79988361716")).isEqualTo("7988361716");
        assertThat(Telefones.canonico("5579988361716")).isEqualTo("7988361716");
        assertThat(Telefones.canonico("557988361716")).isEqualTo("7988361716");
    }

    @Test
    @DisplayName("não mexe em números que não são celulares de 11 dígitos")
    void canonicoPreservaOutrosFormatos() {
        assertThat(Telefones.canonico("7933334444")).isEqualTo("7933334444");
        assertThat(Telefones.canonico("7998836171")).isEqualTo("7998836171");
        assertThat(Telefones.canonico(null)).isEmpty();
    }

    @Test
    @DisplayName("devolve os últimos 8 dígitos, já sem formatação")
    void final8() {
        assertThat(Telefones.final8("(79) 98836-1716")).isEqualTo("88361716");
        assertThat(Telefones.final8("123456789")).isEqualTo("23456789");
        assertThat(Telefones.final8("12345678")).isEqualTo("12345678");
        assertThat(Telefones.final8("123")).isEqualTo("123");
        assertThat(Telefones.final8(null)).isEmpty();
    }

    @Test
    @DisplayName("monta o número E.164 sem '+' para a Cloud API")
    void paraEnvio() {
        assertThat(Telefones.paraEnvio("(79) 98836-1716")).isEqualTo("5579988361716");
        assertThat(Telefones.paraEnvio("79988361716")).isEqualTo("5579988361716");
        assertThat(Telefones.paraEnvio("5579988361716")).isEqualTo("5579988361716");
        assertThat(Telefones.paraEnvio("123")).isEqualTo("55123");
    }
}
