package com.hugodearaujo.whatsapp.odr;

import static org.assertj.core.api.Assertions.assertThat;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

class CondominioTest {

    @Test
    @DisplayName("Cria record de condomínio com os dados corretos")
    void recordCondominio() {
        Condominio c = new Condominio("Residencial Sol", "Rua das Flores, 100", "12.345.678/0001-90", "Aracaju");
        assertThat(c.nome()).isEqualTo("Residencial Sol");
        assertThat(c.cidade()).isEqualTo("Aracaju");
    }
}
