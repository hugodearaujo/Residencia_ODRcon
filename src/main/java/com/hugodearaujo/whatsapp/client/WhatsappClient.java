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

    public boolean texto(String para, String corpo) {
        corpo = paraWhatsapp(corpo);
        boolean ok = true;
        for (String parte : partes(corpo, 4000)) {
            ok &= post(mensagem(para, "text", Map.of("body", parte)), "texto para " + para);
        }
        return ok;
    }

    /** Texto com até 3 botões embaixo. O toque volta no webhook como interactive/button_reply com o id do botão. */
    public boolean botoes(String para, String corpo, List<Botao> botoes) {
        corpo = paraWhatsapp(corpo);
        if (corpo.length() > 1024) {
            texto(para, corpo);
            corpo = "Escolha uma opção:";
        }
        List<Map<String, Object>> buttons = botoes.stream()
                .map(b -> Map.<String, Object>of("type", "reply", "reply", Map.of("id", b.id(), "title", corta(b.titulo(), 20))))
                .toList();
        Map<String, Object> interactive = Map.of(
                "type", "button",
                "body", Map.of("text", corpo),
                "action", Map.of("buttons", buttons));
        return post(mensagem(para, "interactive", interactive), "botões para " + para);
    }

    /** Texto com um botão que abre uma lista de opções. A escolha volta como interactive/list_reply com o id da opção. */
    public boolean lista(String para, String corpo, String textoBotao, List<Secao> secoes) {
        corpo = paraWhatsapp(corpo);
        List<Map<String, Object>> sections = secoes.stream().map(s -> {
            Map<String, Object> section = new LinkedHashMap<>();
            if (s.titulo() != null) {
                section.put("title", corta(s.titulo(), 24));
            }
            section.put("rows", s.opcoes().stream().map(o -> {
                Map<String, Object> row = new LinkedHashMap<>();
                row.put("id", o.id());
                row.put("title", corta(o.titulo(), 24));
                if (o.descricao() != null) {
                    row.put("description", corta(o.descricao(), 72));
                }
                return row;
            }).toList());
            return section;
        }).toList();
        Map<String, Object> interactive = Map.of(
                "type", "list",
                "body", Map.of("text", corpo),
                "action", Map.of("button", corta(textoBotao, 20), "sections", sections));
        return post(mensagem(para, "interactive", interactive), "lista para " + para);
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

    private boolean post(Map<String, Object> payload, String descricao) {
        try {
            ResponseEntity<String> resposta = restClient.post()
                    .body(payload)
                    .retrieve()
                    .toEntity(String.class);
            log.info("Graph API [{}]: HTTP {} {}", descricao, resposta.getStatusCode().value(), resposta.getBody());
            return true;
        } catch (RestClientResponseException e) {
            // 4xx/5xx da Meta (token expirado, número inválido, fora da janela de 24h...)
            log.error("Graph API recusou [{}]: HTTP {} {}", descricao, e.getStatusCode().value(), e.getResponseBodyAsString());
        } catch (Exception e) {
            log.error("Falha ao chamar a Graph API [{}]", descricao, e);
        }
        return false;
    }

    /**
     * A IA às vezes escreve em Markdown (proposta, termo). No WhatsApp o negrito é com *um* asterisco
     * e não existem títulos com # nem sublinhado com ===; sem isso os símbolos aparecem crus na conversa.
     * Só na hora de enviar: o texto gravado no banco (que o portal mostra) fica como a IA escreveu.
     */
    static String paraWhatsapp(String texto) {
        if (texto == null) {
            return null;
        }
        return texto.replaceAll("\\*\\*(.+?)\\*\\*", "*$1*")
                .replaceAll("(?m)^#{1,6}\\s+(.+?)\\s*$", "*$1*")
                .replaceAll("(?m)^={3,}[ \\t]*\\R?", "");
    }

    private static String corta(String texto, int max) {
        return texto == null || texto.length() <= max ? texto : texto.substring(0, max - 1) + "…";
    }

    /** Quebra texto longo em pedaços, preferindo quebras de parágrafo/linha. */
    private static List<String> partes(String texto, int max) {
        List<String> partes = new java.util.ArrayList<>();
        String resto = texto;
        while (resto.length() > max) {
            int corte = resto.lastIndexOf("\n\n", max);
            if (corte < max / 2) {
                corte = resto.lastIndexOf('\n', max);
            }
            if (corte < max / 2) {
                corte = max;
            }
            partes.add(resto.substring(0, corte).strip());
            resto = resto.substring(corte).strip();
        }
        partes.add(resto);
        return partes;
    }
}
