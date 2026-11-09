package com.hugodearaujo.whatsapp.bot;

import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

class SessaoStoreTest {

    @Test
    @DisplayName("o mesmo número em formatos diferentes recupera a mesma sessão")
    void deCanonizaOTelefone() {
        SessaoStore store = new SessaoStore();

        Sessao primeira = store.de("(79) 98836-1716");
        Sessao segunda = store.de("5579988361716");
        Sessao terceira = store.de("79988361716");

        assertThat(segunda).isSameAs(primeira);
        assertThat(terceira).isSameAs(primeira);
    }

    @Test
    @DisplayName("destinoPara usa o wa_id já visto, se houver")
    void destinoUsaWaIdDaSessao() {
        SessaoStore store = new SessaoStore();
        store.de("557988361716").waId("557988361716");

        assertThat(store.destinoPara("(79) 98836-1716")).isEqualTo("557988361716");
    }

    @Test
    @DisplayName("sem wa_id conhecido, destinoPara monta o E.164 do cadastro")
    void destinoMontaE164() {
        SessaoStore store = new SessaoStore();

        assertThat(store.destinoPara("(79) 98836-1716")).isEqualTo("5579988361716");
        assertThat(store.destinoPara(null)).isNull();
        assertThat(store.destinoPara("   ")).isNull();
    }
}
