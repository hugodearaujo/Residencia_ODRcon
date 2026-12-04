package com.hugodearaujo.painel.email;

import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.api.Test;

class CorreioCloudflareTest {

    @Test
    void remetenteComNomeViraNomeEEndereco() {
        assertThat(CorreioCloudflare.remetente("nao-responda@exemplo.com", "ODRCon")).isEqualTo("ODRCon <nao-responda@exemplo.com>");
    }

    @Test
    void semNomeFicaSoOEndereco() {
        assertThat(CorreioCloudflare.remetente("nao-responda@exemplo.com", "  ")).isEqualTo("nao-responda@exemplo.com");
        assertThat(CorreioCloudflare.remetente("nao-responda@exemplo.com", null)).isEqualTo("nao-responda@exemplo.com");
    }

    @Test
    void nomeNaoQuebraOCabecalho() {
        assertThat(CorreioCloudflare.remetente("a@exemplo.com", "Equipe \"X\" <y>\r\nBcc: z")).isEqualTo("Equipe X yBcc: z <a@exemplo.com>");
    }
}
