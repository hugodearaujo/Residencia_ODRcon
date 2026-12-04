
package com.hugodearaujo.whatsapp.ia;

import static org.assertj.core.api.Assertions.assertThat;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

class RecusaDaIaExceptionTest {

    @Test
    @DisplayName("Verifica mensagem e categoria de recusa da IA")
    void recusaIa() {
        RecusaDaIaException ex = new RecusaDaIaException("linguagem_ofensiva");

        assertThat(ex.categoria()).isEqualTo("linguagem_ofensiva");
        assertThat(ex.getMessage()).contains("linguagem_ofensiva");
    }

    @Test
    @DisplayName("Verifica recusa da IA por conteúdo inadequado")
    void recusaConteudoInadequado() {
        RecusaDaIaException ex = new RecusaDaIaException("conteudo_inadequado");

        assertThat(ex.categoria()).isEqualTo("conteudo_inadequado");
        assertThat(ex.getMessage()).contains("conteudo_inadequado");
    }

    @Test
    @DisplayName("Verifica se a mensagem da exceção não está vazia")
    void mensagemNaoVazia() {
        RecusaDaIaException ex = new RecusaDaIaException("spam");

        assertThat(ex.getMessage())
                .isNotNull()
                .isNotEmpty();
    }
}
