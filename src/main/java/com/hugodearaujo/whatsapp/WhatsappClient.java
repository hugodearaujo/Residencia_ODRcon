package com.hugodearaujo.whatsapp;

import java.util.Map;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientResponseException;

/** Envia mensagens de texto pela Graph API: POST /{PHONE_NUMBER_ID}/messages */
@Component
public class WhatsappClient {

    private static final Logger log = LoggerFactory.getLogger(WhatsappClient.class);

    private final RestClient restClient;

    public WhatsappClient(RestClient.Builder builder,
                          @Value("${whatsapp.api-url}") String apiUrl,
                          @Value("${whatsapp.phone-number-id}") String phoneNumberId,
                          @Value("${whatsapp.token}") String token) {
        this.restClient = builder
                .baseUrl(apiUrl + "/" + phoneNumberId + "/messages")
                .defaultHeader(HttpHeaders.AUTHORIZATION, "Bearer " + token)
                .defaultHeader(HttpHeaders.CONTENT_TYPE, MediaType.APPLICATION_JSON_VALUE)
                .build();
    }

    public void enviarTexto(String para, String texto) {
        Map<String, Object> payload = Map.of(
                "messaging_product", "whatsapp",
                "to", para,
                "type", "text",
                "text", Map.of("body", texto));
        post(payload, "texto para " + para);
    }

    /**
     * Marca a mensagem recebida como lida (tique azul) e mostra "digitando..." pro usuário.
     * O indicador some quando enviamos a próxima mensagem ou após 25 s, o que vier primeiro.
     */
    public void marcarLidaEDigitando(String messageId) {
        Map<String, Object> payload = Map.of(
                "messaging_product", "whatsapp",
                "status", "read",
                "message_id", messageId,
                "typing_indicator", Map.of("type", "text"));
        post(payload, "lida+digitando " + messageId);
    }

    private void post(Map<String, Object> payload, String descricao) {
        try {
            ResponseEntity<String> resposta = restClient.post()
                    .body(payload)
                    .retrieve()
                    .toEntity(String.class);
            log.info("Graph API [{}]: HTTP {} {}", descricao, resposta.getStatusCode().value(), resposta.getBody());
        } catch (RestClientResponseException e) {
            // 4xx/5xx da Meta (token expirado, número inválido, fora da janela de 24h...)
            log.error("Graph API recusou [{}]: HTTP {} {}", descricao, e.getStatusCode().value(), e.getResponseBodyAsString());
        } catch (Exception e) {
            log.error("Falha ao chamar a Graph API [{}]", descricao, e);
        }
    }
}
