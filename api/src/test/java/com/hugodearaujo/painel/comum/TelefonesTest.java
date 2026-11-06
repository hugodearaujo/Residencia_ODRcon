package com.hugodearaujo.painel.comum;

import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.api.Test;

class TelefonesTest {

    @Test
    void aceitaComOuSemMascaraEComOuSem55() {
        assertThat(Telefones.mascara("(79) 98836-1716")).isEqualTo("(79) 98836-1716");
        assertThat(Telefones.mascara("79988361716")).isEqualTo("(79) 98836-1716");
        assertThat(Telefones.mascara("+55 79 98836-1716")).isEqualTo("(79) 98836-1716");
        assertThat(Telefones.mascara("5579988361716")).isEqualTo("(79) 98836-1716");
        // celular antigo sem o 9 (como o WhatsApp às vezes entrega) ganha o 9
        assertThat(Telefones.mascara("557988361716")).isEqualTo("(79) 98836-1716");
        assertThat(Telefones.mascara("79 8836-1716")).isEqualTo("(79) 98836-1716");
        // fixo
        assertThat(Telefones.mascara("79 3211-1234")).isEqualTo("(79) 3211-1234");
        // DDD 55 (RS) não é confundido com o código do país
        assertThat(Telefones.mascara("55 99999-1234")).isEqualTo("(55) 99999-1234");
    }

    @Test
    void exigeDddENumero() {
        assertThat(Telefones.mascara("98836-1716")).isNull();
        assertThat(Telefones.mascara("8836-1716")).isNull();
        assertThat(Telefones.mascara("(00) 98836-1716")).isNull();
        assertThat(Telefones.mascara("(79) 88836-1716")).isNull(); // 11 dígitos sem o 9
        assertThat(Telefones.mascara("(79) 1211-1234")).isNull();
        assertThat(Telefones.mascara("")).isNull();
        assertThat(Telefones.mascara(null)).isNull();
    }

    @Test
    void numeroQueNaoMudouFicaComoEstaGravado() {
        // dados de demonstração usam DDD 00 de propósito; editar só o nome não pode travar no telefone
        assertThat(Telefones.mascaraOuAtual("(00) 92217-2042", "(00) 92217-2042")).isEqualTo("(00) 92217-2042");
        assertThat(Telefones.mascaraOuAtual("00922172042", "(00) 92217-2042")).isEqualTo("(00) 92217-2042");
        assertThat(Telefones.mascaraOuAtual("(00) 92217-2043", "(00) 92217-2042")).isNull();
        assertThat(Telefones.mascaraOuAtual("79988361716", "(00) 92217-2042")).isEqualTo("(79) 98836-1716");
        assertThat(Telefones.mascaraOuAtual("79988361716", null)).isEqualTo("(79) 98836-1716");
    }

    @Test
    void gravadoAquiCasaComOQueOBotRecebe() {
        String gravado = Telefones.mascara("79 98836-1716");
        // as formas em que o WhatsApp entrega o "from"
        assertThat(Telefones.canonico(gravado)).isEqualTo(Telefones.canonico("557988361716"));
        assertThat(Telefones.canonico(gravado)).isEqualTo(Telefones.canonico("5579988361716"));
        // a forma canônica é a mesma do odr/Telefones.java do bot: DDD + número sem o 9 extra
        assertThat(Telefones.canonico(gravado)).isEqualTo("7988361716");
        assertThat(Telefones.mesmo("(79) 98836-1716", "79988361716")).isTrue();
        assertThat(Telefones.mesmo("(79) 98836-1716", "(79) 98836-1717")).isFalse();
    }
}
