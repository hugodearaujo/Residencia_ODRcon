package com.hugodearaujo.whatsapp.ia;

import java.net.http.HttpClient;
import java.time.Duration;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.client.JdkClientHttpRequestFactory;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;

import tools.jackson.databind.JsonNode;

/** Modelos locais (llama.cpp, LM Studio, Ollama...) por /v1/chat/completions. Use com IA_PROVEDOR=openai. */
@Component
@ConditionalOnProperty(name = "ia.provedor", havingValue = "openai")
public class OpenAiCompativelChat implements ChatLlm {

    private static final Logger log = LoggerFactory.getLogger(OpenAiCompativelChat.class);

    private final RestClient http;
    private final String modelo;
    private final boolean desligarRaciocinio;

    public OpenAiCompativelChat(@Value("${ia.url}") String url,
                                @Value("${ia.modelo}") String modelo,
                                @Value("${ia.api-key}") String apiKey,
                                @Value("${ia.desligar-raciocinio}") boolean desligarRaciocinio,
                                @Value("${ia.timeout}") Duration timeout) {
        // HTTP/1.1 explícito: o JDK tenta upgrade h2c em http://, e o llama.cpp não gosta
        HttpClient cliente = HttpClient.newBuilder()
                .version(HttpClient.Version.HTTP_1_1)
                .connectTimeout(Duration.ofSeconds(5))
                .build();
        JdkClientHttpRequestFactory fabrica = new JdkClientHttpRequestFactory(cliente);
        fabrica.setReadTimeout(timeout);
        RestClient.Builder builder = RestClient.builder()
                .requestFactory(fabrica)
                .baseUrl(url)
                .defaultHeader(HttpHeaders.CONTENT_TYPE, MediaType.APPLICATION_JSON_VALUE);
        if (!apiKey.isBlank()) {
            builder.defaultHeader(HttpHeaders.AUTHORIZATION, "Bearer " + apiKey);
        }
        this.http = builder.build();
        this.modelo = modelo;
        this.desligarRaciocinio = desligarRaciocinio;
    }

    @Override
    public String chat(String sistema, String usuario, int maxTokens, double temperatura, Map<String, Object> esquemaJson) {
        Map<String, Object> corpo = new LinkedHashMap<>();
        corpo.put("model", modelo);
        corpo.put("temperature", temperatura);
        corpo.put("max_tokens", maxTokens);
        corpo.put("messages", List.of(
                Map.of("role", "system", "content", sistema),
                Map.of("role", "user", "content", usuario)));
        if (esquemaJson != null) {
            corpo.put("response_format", Map.of("type", "json_object"));
        }
        if (desligarRaciocinio) {
            corpo.put("chat_template_kwargs", Map.of("enable_thinking", false));
            corpo.put("reasoning_effort", "low");
        }
        long inicio = System.currentTimeMillis();
        JsonNode resposta = http.post().uri("/chat/completions").body(corpo).retrieve().body(JsonNode.class);
        String conteudo = resposta.path("choices").path(0).path("message").path("content").asString("")
                .replaceAll("(?s)<think>.*?</think>", "").trim();
        log.info("IA respondeu em {} ms ({} caracteres)", System.currentTimeMillis() - inicio, conteudo.length());
        if (conteudo.isBlank()) {
            throw new IllegalStateException("IA devolveu resposta vazia");
        }
        return conteudo;
    }
}
