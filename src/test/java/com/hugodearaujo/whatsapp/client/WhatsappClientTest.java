package com.hugodearaujo.whatsapp.client;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.header;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.jsonPath;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.method;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.requestTo;
import static org.springframework.test.web.client.response.MockRestResponseCreators.withStatus;
import static org.springframework.test.web.client.response.MockRestResponseCreators.withSuccess;

import java.util.List;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpMethod;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.test.web.client.MockRestServiceServer;
import org.springframework.web.client.RestClient;

import com.hugodearaujo.whatsapp.client.WhatsappClient.Botao;
import com.hugodearaujo.whatsapp.client.WhatsappClient.Opcao;
import com.hugodearaujo.whatsapp.client.WhatsappClient.Secao;

class WhatsappClientTest {

    private static final String URL = "https://graph.test/v24.0/123/messages";

    private MockRestServiceServer server;
    private WhatsappClient client;

    @BeforeEach
    void setUp() {
        RestClient.Builder builder = RestClient.builder();
        server = MockRestServiceServer.bindTo(builder).build();
        client = new WhatsappClient(builder, "https://graph.test/v24.0", "123", "token-secreto");
    }

    @Test
    @DisplayName("texto envia POST com destinatário, tipo e corpo, e autentica com Bearer")
    void texto() {
        server.expect(requestTo(URL))
                .andExpect(method(HttpMethod.POST))
                .andExpect(header(HttpHeaders.AUTHORIZATION, "Bearer token-secreto"))
                .andExpect(jsonPath("$.messaging_product").value("whatsapp"))
                .andExpect(jsonPath("$.recipient_type").value("individual"))
                .andExpect(jsonPath("$.to").value("5511999999999"))
                .andExpect(jsonPath("$.type").value("text"))
                .andExpect(jsonPath("$.text.body").value("oi"))
                .andRespond(withSuccess("{}", MediaType.APPLICATION_JSON));

        assertThat(client.texto("5511999999999", "oi")).isTrue();
        server.verify();
    }

    @Test
    @DisplayName("Markdown da IA vira formatação do WhatsApp: negrito com um asterisco, sem # nem ===")
    void markdownViraWhatsapp() {
        assertThat(WhatsappClient.paraWhatsapp("**Proposta de meio termo:**\n1) Vistoria em 5 dias."))
                .isEqualTo("*Proposta de meio termo:*\n1) Vistoria em 5 dias.");
        assertThat(WhatsappClient.paraWhatsapp("TERMO DE ACORDO\n===============\n\n### Cláusula 1\ntexto"))
                .isEqualTo("TERMO DE ACORDO\n\n*Cláusula 1*\ntexto");
        assertThat(WhatsappClient.paraWhatsapp("Olá, *Ana*! Rodapé:\n---\nfim")).isEqualTo("Olá, *Ana*! Rodapé:\n---\nfim");
    }

    @Test
    @DisplayName("texto com Markdown chega ao WhatsApp já convertido")
    void textoComMarkdown() {
        server.expect(requestTo(URL))
                .andExpect(jsonPath("$.text.body").value("*Proposta:* dividir o custo"))
                .andRespond(withSuccess("{}", MediaType.APPLICATION_JSON));

        client.texto("5511999999999", "**Proposta:** dividir o custo");
        server.verify();
    }

    @Test
    @DisplayName("texto longo é dividido em partes, preferindo quebras de parágrafo")
    void textoLongoEhDividido() {
        String primeira = "a".repeat(3000);
        String segunda = "b".repeat(3000);

        server.expect(requestTo(URL))
                .andExpect(jsonPath("$.text.body").value(primeira))
                .andRespond(withSuccess("{}", MediaType.APPLICATION_JSON));
        server.expect(requestTo(URL))
                .andExpect(jsonPath("$.text.body").value(segunda))
                .andRespond(withSuccess("{}", MediaType.APPLICATION_JSON));

        assertThat(client.texto("5511999999999", primeira + "\n\n" + segunda)).isTrue();
        server.verify();
    }

    @Test
    @DisplayName("falha da Graph API vira false, sem lançar exceção")
    void falhaDaApiViraFalse() {
        server.expect(requestTo(URL))
                .andRespond(withStatus(HttpStatus.BAD_REQUEST).contentType(MediaType.APPLICATION_JSON)
                        .body("{\"error\":{\"message\":\"token expirado\"}}"));

        assertThat(client.texto("5511999999999", "oi")).isFalse();
        server.verify();
    }

    @Test
    @DisplayName("botoes envia mensagem interativa com no máximo 20 caracteres no título")
    void botoes() {
        server.expect(requestTo(URL))
                .andExpect(jsonPath("$.type").value("interactive"))
                .andExpect(jsonPath("$.interactive.type").value("button"))
                .andExpect(jsonPath("$.interactive.body.text").value("Escolha"))
                .andExpect(jsonPath("$.interactive.action.buttons[0].reply.id").value("A|OK"))
                .andExpect(jsonPath("$.interactive.action.buttons[0].reply.title").value("Título muito compri…"))
                .andRespond(withSuccess("{}", MediaType.APPLICATION_JSON));

        assertThat(client.botoes("5511999999999", "Escolha", List.of(
                new Botao("A|OK", "Título muito comprido demais")))).isTrue();
        server.verify();
    }

    @Test
    @DisplayName("corpo maior que 1024 em botoes vira texto + botões com corpo curto")
    void botoesComCorpoLongo() {
        String corpo = "x".repeat(1025);

        server.expect(requestTo(URL))
                .andExpect(jsonPath("$.type").value("text"))
                .andExpect(jsonPath("$.text.body").value(corpo))
                .andRespond(withSuccess("{}", MediaType.APPLICATION_JSON));
        server.expect(requestTo(URL))
                .andExpect(jsonPath("$.type").value("interactive"))
                .andExpect(jsonPath("$.interactive.body.text").value("Escolha uma opção:"))
                .andRespond(withSuccess("{}", MediaType.APPLICATION_JSON));

        assertThat(client.botoes("5511999999999", corpo, List.of(new Botao("A|OK", "Ok")))).isTrue();
        server.verify();
    }

    @Test
    @DisplayName("lista trunca título da seção, título da linha e descrição nos limites da API")
    void lista() {
        String tituloSecao = "Seção muito comprida demais";
        String tituloLinha = "Apartamento 101 muito comprido";
        String descricao = "d".repeat(80);

        server.expect(requestTo(URL))
                .andExpect(jsonPath("$.type").value("interactive"))
                .andExpect(jsonPath("$.interactive.type").value("list"))
                .andExpect(jsonPath("$.interactive.action.button").value("Ver opções"))
                .andExpect(jsonPath("$.interactive.action.sections[0].title").value("Seção muito comprida de…"))
                .andExpect(jsonPath("$.interactive.action.sections[0].rows[0].id").value("A|UNID|101"))
                .andExpect(jsonPath("$.interactive.action.sections[0].rows[0].title").value("Apartamento 101 muito c…"))
                .andExpect(jsonPath("$.interactive.action.sections[0].rows[0].description").value("d".repeat(71) + "…"))
                .andRespond(withSuccess("{}", MediaType.APPLICATION_JSON));

        assertThat(client.lista("5511999999999", "Escolha", "Ver opções",
                List.of(new Secao(tituloSecao, List.of(new Opcao("A|UNID|101", tituloLinha, descricao))))))
                .isTrue();
        server.verify();
    }

    @Test
    @DisplayName("lista sem descrição não inclui o campo description")
    void listaSemDescricao() {
        server.expect(requestTo(URL))
                .andExpect(jsonPath("$.interactive.action.sections[0].rows[0].description").doesNotExist())
                .andRespond(withSuccess("{}", MediaType.APPLICATION_JSON));

        assertThat(client.lista("5511999999999", "Escolha", "Ver",
                List.of(new Secao(null, List.of(new Opcao("P|1", "Apto 101", null)))))).isTrue();
        server.verify();
    }

    @Test
    @DisplayName("marcarLidaEDigitando envia status read com o id da mensagem")
    void marcarLidaEDigitando() {
        server.expect(requestTo(URL))
                .andExpect(jsonPath("$.status").value("read"))
                .andExpect(jsonPath("$.message_id").value("wamid.1"))
                .andExpect(jsonPath("$.typing_indicator.type").value("text"))
                .andRespond(withSuccess("{}", MediaType.APPLICATION_JSON));

        client.marcarLidaEDigitando("wamid.1");
        server.verify();
    }

    @Test
    @DisplayName("marcarLida envia status read")
    void marcarLida() {
        server.expect(requestTo(URL))
                .andExpect(jsonPath("$.status").value("read"))
                .andExpect(jsonPath("$.message_id").value("wamid.1"))
                .andRespond(withSuccess("{}", MediaType.APPLICATION_JSON));

        client.marcarLida("wamid.1");
        server.verify();
    }
}
