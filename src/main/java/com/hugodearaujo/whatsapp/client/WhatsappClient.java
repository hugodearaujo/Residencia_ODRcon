package com.hugodearaujo.whatsapp.client;

import java.util.LinkedHashMap;
import java.util.List;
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

/**
 * Envia mensagens pela Graph API: tudo é POST /{PHONE_NUMBER_ID}/messages.
 * Nunca lança exceção: falha da Meta vira log, e o webhook segue devolvendo 200.
 */
@Component
public class WhatsappClient {

    private static final Logger log = LoggerFactory.getLogger(WhatsappClient.class);

    /** Botão de resposta rápida. Máx. 3 por mensagem; título com até 20 caracteres. */
    public record Botao(String id, String titulo) {}

    /** Linha de uma lista. Título até 24 caracteres; descrição (opcional) até 72. */
    public record Opcao(String id, String titulo, String descricao) {}

    /** Seção de uma lista (título opcional se for uma só). Máx. 10 linhas somando todas as seções. */
    public record Secao(String titulo, List<Opcao> opcoes) {}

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

    public void texto(String para, String corpo) {
        post(mensagem(para, "text", Map.of("body", corpo)), "texto para " + para);
    }

    /** Texto com até 3 botões embaixo. O toque volta no webhook como interactive/button_reply com o id do botão. */
    public void botoes(String para, String corpo, List<Botao> botoes) {
        List<Map<String, Object>> buttons = botoes.stream()
                .map(b -> Map.<String, Object>of("type", "reply", "reply", Map.of("id", b.id(), "title", b.titulo())))
                .toList();
        Map<String, Object> interactive = Map.of(
                "type", "button",
                "body", Map.of("text", corpo),
                "action", Map.of("buttons", buttons));
        post(mensagem(para, "interactive", interactive), "botões para " + para);
    }

    /** Texto com um botão que abre uma lista de opções. A escolha volta como interactive/list_reply com o id da opção. */
    public void lista(String para, String corpo, String textoBotao, List<Secao> secoes) {
        List<Map<String, Object>> sections = secoes.stream().map(s -> {
            Map<String, Object> section = new LinkedHashMap<>();
            if (s.titulo() != null) {
                section.put("title", s.titulo());
            }
            section.put("rows", s.opcoes().stream().map(o -> {
                Map<String, Object> row = new LinkedHashMap<>();
                row.put("id", o.id());
                row.put("title", o.titulo());
                if (o.descricao() != null) {
                    row.put("description", o.descricao());
                }
                return row;
            }).toList());
            return section;
        }).toList();
        Map<String, Object> interactive = Map.of(
                "type", "list",
                "body", Map.of("text", corpo),
                "action", Map.of("button", textoBotao, "sections", sections));
        post(mensagem(para, "interactive", interactive), "lista para " + para);
    }

    /** Marca a mensagem recebida como lida (tique azul). */
    public void marcarLida(String messageId) {
        post(Map.of(
                "messaging_product", "whatsapp",
                "status", "read",
                "message_id", messageId), "lida " + messageId);
    }

    /**
     * Marca como lida e mostra "digitando..." pro usuário. O indicador some quando
     * enviamos a próxima mensagem ou após 25 s, o que vier primeiro.
     */
    public void marcarLidaEDigitando(String messageId) {
        post(Map.of(
                "messaging_product", "whatsapp",
                "status", "read",
                "message_id", messageId,
                "typing_indicator", Map.of("type", "text")), "lida+digitando " + messageId);
    }

    private static Map<String, Object> mensagem(String para, String tipo, Map<String, Object> conteudo) {
        return Map.of(
                "messaging_product", "whatsapp",
                "recipient_type", "individual",
                "to", para,
                "type", tipo,
                tipo, conteudo);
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
