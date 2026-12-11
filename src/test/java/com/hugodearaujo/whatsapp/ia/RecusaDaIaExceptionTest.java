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
}
