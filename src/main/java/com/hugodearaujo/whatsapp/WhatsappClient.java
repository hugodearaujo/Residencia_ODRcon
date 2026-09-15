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
        try {
            ResponseEntity<String> resposta = restClient.post()
                    .body(payload)
                    .retrieve()
                    .toEntity(String.class);
            log.info("Enviado para {}: HTTP {} {}", para, resposta.getStatusCode().value(), resposta.getBody());
        } catch (RestClientResponseException e) {
            // 4xx/5xx da Meta (token expirado, número inválido, fora da janela de 24h...)
            log.error("Graph API recusou envio para {}: HTTP {} {}", para, e.getStatusCode().value(), e.getResponseBodyAsString());
        } catch (Exception e) {
            log.error("Falha ao chamar a Graph API para {}", para, e);
        }
    }
}
