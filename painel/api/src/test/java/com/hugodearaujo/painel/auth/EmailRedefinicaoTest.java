package com.hugodearaujo.painel.auth;

import static org.assertj.core.api.Assertions.assertThat;

import java.nio.file.Files;
import java.nio.file.Path;

import org.junit.jupiter.api.Test;

class EmailRedefinicaoTest {

    private static final String LINK = "https://painel.exemplo.test/sindico/redefinir-senha#abc_DEF-123";

    @Test
    void sindicoComNome() throws Exception {
        var m = EmailRedefinicao.montar("Sandra Regina Farias", "sandra@exemplo.test", "sindico", LINK, 60);
        assertThat(m.para()).isEqualTo("sandra@exemplo.test");
        assertThat(m.assunto()).isEqualTo("Crie uma senha nova para o Painel do síndico da ODRCon");
        assertThat(m.texto()).startsWith("Olá, Sandra.").contains("vale por 1 hora").contains(LINK)
                .contains("ignore este e-mail");
        assertThat(m.html()).contains("href=\"" + LINK + "\"").contains("Criar senha nova").contains("width=\"100%\"");
        // Prévia para olhar no navegador: -Demail.previa=/caminho/arquivo.html
        String previa = System.getProperty("email.previa");
        if (previa != null) {
            Files.writeString(Path.of(previa), m.html());
        }
    }

    @Test
    void equipeSemNomeEComNomeQueTentaInjetarHtml() {
        var semNome = EmailRedefinicao.montar("equipe@exemplo.test", "equipe@exemplo.test", "odrcon", LINK, 30);
        assertThat(semNome.texto()).startsWith("Olá.\n").contains("painel da equipe ODRCon").contains("vale por 30 minutos");

        var html = EmailRedefinicao.montar("<b>Ana</b> Lima", "ana@exemplo.test", "sindico", LINK, 60).html();
        assertThat(html).contains("Olá, &lt;b&gt;Ana&lt;/b&gt;.").doesNotContain("<b>Ana");
    }
}
