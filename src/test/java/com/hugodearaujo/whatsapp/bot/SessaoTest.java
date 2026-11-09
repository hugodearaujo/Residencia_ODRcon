package com.hugodearaujo.whatsapp.bot;

import static org.assertj.core.api.Assertions.assertThat;

import java.util.UUID;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

class SessaoTest {

    @Test
    @DisplayName("começa livre, sem rascunho e sem caso")
    void valoresIniciais() {
        Sessao s = new Sessao();

        assertThat(s.etapa()).isEqualTo(Etapa.LIVRE);
        assertThat(s.paraSindico()).isFalse();
        assertThat(s.residenciaAtiva()).isNull();
        assertThat(s.unidadeAlvo()).isNull();
        assertThat(s.textoOriginal()).isNull();
        assertThat(s.textoModerado()).isNull();
        assertThat(s.casoId()).isNull();
        assertThat(s.waId()).isNull();
    }

    @Test
    @DisplayName("guarda e devolve todos os campos do rascunho")
    void gettersESetters() {
        Sessao s = new Sessao();
        UUID residencia = UUID.randomUUID();
        UUID caso = UUID.randomUUID();

        s.waId("5579988361716");
        s.residenciaAtiva(residencia);
        s.etapa(Etapa.CONFIRMANDO_RECLAMACAO);
        s.unidadeAlvo("101");
        s.textoOriginal("texto original");
        s.textoModerado("texto moderado");
        s.casoId(caso);
        s.paraSindico(true);

        assertThat(s.waId()).isEqualTo("5579988361716");
        assertThat(s.residenciaAtiva()).isEqualTo(residencia);
        assertThat(s.etapa()).isEqualTo(Etapa.CONFIRMANDO_RECLAMACAO);
        assertThat(s.unidadeAlvo()).isEqualTo("101");
        assertThat(s.textoOriginal()).isEqualTo("texto original");
        assertThat(s.textoModerado()).isEqualTo("texto moderado");
        assertThat(s.casoId()).isEqualTo(caso);
        assertThat(s.paraSindico()).isTrue();
    }

    @Test
    @DisplayName("limpar zera o rascunho, mas preserva o telefone e a residência ativa")
    void limpar() {
        Sessao s = new Sessao();
        UUID residencia = UUID.randomUUID();
        s.waId("5579988361716");
        s.residenciaAtiva(residencia);
        s.etapa(Etapa.ESCREVENDO_RESPOSTA);
        s.unidadeAlvo("101");
        s.textoOriginal("a");
        s.textoModerado("b");
        s.casoId(UUID.randomUUID());
        s.paraSindico(true);

        s.limpar();

        assertThat(s.etapa()).isEqualTo(Etapa.LIVRE);
        assertThat(s.unidadeAlvo()).isNull();
        assertThat(s.textoOriginal()).isNull();
        assertThat(s.textoModerado()).isNull();
        assertThat(s.casoId()).isNull();
        assertThat(s.paraSindico()).isFalse();
        assertThat(s.waId()).isEqualTo("5579988361716");
        assertThat(s.residenciaAtiva()).isEqualTo(residencia);
    }
}
