package com.hugodearaujo.whatsapp.webhook;

import static org.assertj.core.api.Assertions.assertThat;

import java.time.Instant;
import java.util.List;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import com.hugodearaujo.whatsapp.bot.IncomingMessage;

import tools.jackson.databind.DeserializationFeature;
import tools.jackson.databind.ObjectMapper;
import tools.jackson.databind.json.JsonMapper;

class WebhookPayloadTest {

    private final ObjectMapper json = JsonMapper.builder()
            .disable(DeserializationFeature.FAIL_ON_UNKNOWN_PROPERTIES)
            .build();

    @Test
    @DisplayName("achata mensagem de texto com contato, timestamp e campos ignorados")
    void mensagemDeTexto() {
        WebhookPayload payload = ler("""
                {
                  "object": "whatsapp_business_account",
                  "entry": [{
                    "id": "1",
                    "changes": [{
                      "field": "messages",
                      "value": {
                        "messaging_product": "whatsapp",
                        "metadata": {"display_phone_number": "0", "phone_number_id": "0"},
                        "contacts": [{"profile": {"name": "Ana"}, "wa_id": "5579988361716"}],
                        "messages": [{
                          "from": "5579988361716",
                          "id": "wamid.TEXTO",
                          "timestamp": "1749416383",
                          "type": "text",
                          "text": {"body": "oi"}
                        }]
                      }
                    }]
                  }]
                }
                """);

        List<IncomingMessage> mensagens = payload.mensagens();

        assertThat(mensagens).hasSize(1);
        IncomingMessage m = mensagens.getFirst();
        assertThat(m.id()).isEqualTo("wamid.TEXTO");
        assertThat(m.from()).isEqualTo("5579988361716");
        assertThat(m.nome()).isEqualTo("Ana");
        assertThat(m.timestamp()).isEqualTo(Instant.ofEpochSecond(1749416383L));
        assertThat(m.tipo()).isEqualTo("text");
        assertThat(m.texto()).isEqualTo("oi");
        assertThat(m.opcaoId()).isNull();
    }

    @Test
    @DisplayName("toque em botão vira texto + id da opção")
    void botaoRespondido() {
        WebhookPayload payload = ler(payloadInteractive("""
                "button_reply": {"id": "MENU|NOVO", "title": "Abrir diálogo"}
                """));

        IncomingMessage m = payload.mensagens().getFirst();

        assertThat(m.texto()).isEqualTo("Abrir diálogo");
        assertThat(m.opcaoId()).isEqualTo("MENU|NOVO");
        assertThat(m.tipo()).isEqualTo("interactive");
    }

    @Test
    @DisplayName("escolha em lista vira texto + id da opção")
    void opcaoDeListaRespondida() {
        WebhookPayload payload = ler(payloadInteractive("""
                "list_reply": {"id": "A|UNID|101", "title": "Apto 101"}
                """));

        IncomingMessage m = payload.mensagens().getFirst();

        assertThat(m.texto()).isEqualTo("Apto 101");
        assertThat(m.opcaoId()).isEqualTo("A|UNID|101");
    }

    @Test
    @DisplayName("interactive sem reply fica sem texto e sem opção")
    void interactiveSemReply() {
        WebhookPayload payload = ler(payloadInteractive("""
                "button_reply": null
                """));

        IncomingMessage m = payload.mensagens().getFirst();

        assertThat(m.texto()).isNull();
        assertThat(m.opcaoId()).isNull();
    }

    @Test
    @DisplayName("evento de status (sem messages) não gera mensagens")
    void eventoDeStatus() {
        WebhookPayload payload = ler("""
                {"object": "whatsapp_business_account", "entry": [{
                  "id": "1", "changes": [{"field": "messages", "value": {
                    "messaging_product": "whatsapp",
                    "statuses": [{"id": "wamid.1", "status": "read"}]
                  }}]
                }]}
                """);

        assertThat(payload.mensagens()).isEmpty();
    }

    @Test
    @DisplayName("tolera entry, changes, value, messages e contacts ausentes")
    void estruturasAusentes() {
        assertThat(ler("{}").mensagens()).isEmpty();
        assertThat(ler("{\"entry\": null}").mensagens()).isEmpty();
        assertThat(ler("{\"entry\": [{\"changes\": null}]}").mensagens()).isEmpty();
        assertThat(ler("{\"entry\": [{\"changes\": [{\"value\": null}]}]}").mensagens()).isEmpty();
        assertThat(ler("{\"entry\": [{\"changes\": [{\"value\": {\"messages\": null}}]}]}")
                .mensagens()).isEmpty();
    }

    @Test
    @DisplayName("sem contato ou com contato de outro número, o nome fica nulo")
    void nomeDoContato() {
        assertThat(ler(payloadTexto(null, null)).mensagens().getFirst().nome()).isNull();

        assertThat(ler(payloadTexto("Outra Pessoa", "5511999999999")).mensagens().getFirst().nome())
                .isNull();

        assertThat(ler(payloadTexto("Ana", null)).mensagens().getFirst().nome()).isEqualTo("Ana");
    }

    @Test
    @DisplayName("timestamp nulo ou ausente não quebra o parse")
    void timestampOpcional() {
        assertThat(ler(payloadTexto(null, "5579988361716", null)).mensagens().getFirst().timestamp())
                .isNull();
    }

    @Test
    @DisplayName("várias entradas, changes e mensagens são todas achatadas na ordem")
    void variasMensagens() {
        WebhookPayload payload = ler("""
                {"entry": [
                  {"changes": [{"value": {"contacts": [{"profile": {"name": "Ana"}, "wa_id": "1"}],
                    "messages": [
                      {"from": "1", "id": "a", "timestamp": "1", "type": "text", "text": {"body": "oi"}},
                      {"from": "1", "id": "b", "timestamp": "2", "type": "text", "text": {"body": "tudo bem?"}}
                    ]}}]},
                  {"changes": [{"value": {"messages": [
                      {"from": "2", "id": "c", "timestamp": "3", "type": "text", "text": {"body": "olá"}}
                  ]}}]}
                ]}
                """);

        assertThat(payload.mensagens()).extracting(IncomingMessage::id).containsExactly("a", "b", "c");
    }

    private WebhookPayload ler(String jsonText) {
        return json.readValue(jsonText, WebhookPayload.class);
    }

    private static String payloadInteractive(String interactiveContent) {
        return """
                {"entry": [{"changes": [{"value": {
                  "contacts": [{"profile": {"name": "Ana"}, "wa_id": "5579988361716"}],
                  "messages": [{
                    "from": "5579988361716", "id": "wamid.INT", "timestamp": "1749416383",
                    "type": "interactive", "interactive": {\"type\": \"button_reply\", %s}
                  }]
                }}]}]}
                """.formatted(interactiveContent);
    }

    private static String payloadTexto(String nomeContato, String waIdContato) {
        return payloadTexto(nomeContato, waIdContato, "1749416383");
    }

    private static String payloadTexto(String nomeContato, String waIdContato, String timestamp) {
        String contato = nomeContato == null ? ""
                : waIdContato == null
                        ? "{\"profile\": {\"name\": \"" + nomeContato + "\"}}"
                        : "{\"profile\": {\"name\": \"" + nomeContato + "\"}, \"wa_id\": \"" + waIdContato + "\"}";
        String contatos = contato.isEmpty() ? "" : "\"contacts\": [" + contato + "],";
        String ts = timestamp == null ? "" : ",\"timestamp\": \"" + timestamp + "\"";
        return """
                {"entry": [{"changes": [{"value": {%s
                  "messages": [{
                    "from": "5579988361716", "id": "wamid.1"%s, "type": "text", "text": {"body": "oi"}
                  }]
                }}]}]}
                """.formatted(contatos, ts);
    }
}
