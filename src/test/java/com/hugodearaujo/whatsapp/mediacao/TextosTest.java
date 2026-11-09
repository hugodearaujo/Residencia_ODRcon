package com.hugodearaujo.whatsapp.mediacao;

import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

class TextosTest {

    @Test
    @DisplayName("citação do WhatsApp prefixa todas as linhas")
    void citacao() {
        assertThat(Textos.citacao("linha 1\nlinha 2")).isEqualTo("> linha 1\n> linha 2");
    }

    @Test
    @DisplayName("citação remove espaços das pontas antes de montar")
    void citacaoRemoveEspacos() {
        assertThat(Textos.citacao("  linha 1\nlinha 2  ")).isEqualTo("> linha 1\n> linha 2");
    }

    @Test
    @DisplayName("citação de texto vazio ainda devolve o prefixo")
    void citacaoVazia() {
        assertThat(Textos.citacao("   ")).isEqualTo("> ");
    }

    @Test
    @DisplayName("textos principais estão preenchidos (protege contra remoção acidental)")
    void textosPrincipais() {
        assertThat(Textos.INTRO).contains("SophIA");
        assertThat(Textos.TERMO).contains("LGPD");
        assertThat(Textos.CONVITE).contains("aceita dialogar");
        assertThat(Textos.CRITICO_RECLAMACAO).contains("190");
    }
}
