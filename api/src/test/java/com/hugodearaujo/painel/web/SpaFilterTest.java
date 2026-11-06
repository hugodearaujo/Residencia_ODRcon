package com.hugodearaujo.painel.web;

import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.api.Test;
import org.springframework.mock.web.MockHttpServletRequest;

class SpaFilterTest {

    private static boolean rota(String metodo, String caminho) {
        return SpaFilter.ehRotaDasTelas(new MockHttpServletRequest(metodo, caminho));
    }

    @Test
    void rotasDasTelasVaoProIndex() {
        assertThat(rota("GET", "/")).isTrue();
        assertThat(rota("GET", "/sindico/dialogos")).isTrue();
        assertThat(rota("GET", "/odrcon/condominios/4f7df3d0-a410-44f6-aa6d-dd4ef33dedc5")).isTrue();
    }

    @Test
    void apiArquivosEOutrosMetodosNao() {
        assertThat(rota("GET", "/api/auth/sessao")).isFalse();
        assertThat(rota("GET", "/api")).isFalse();
        assertThat(rota("GET", "/assets/index-abc123.js")).isFalse();
        assertThat(rota("GET", "/favicon.svg")).isFalse();
        assertThat(rota("GET", "/index.html")).isFalse();
        assertThat(rota("GET", "/error")).isFalse();
        assertThat(rota("POST", "/sindico")).isFalse();
    }
}
