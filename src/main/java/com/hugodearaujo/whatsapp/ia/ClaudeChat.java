package com.hugodearaujo.whatsapp.ia;

import java.time.Duration;
import java.util.Map;
import java.util.stream.Collectors;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.stereotype.Component;

import com.anthropic.client.AnthropicClient;
import com.anthropic.client.okhttp.AnthropicOkHttpClient;
import com.anthropic.core.JsonValue;
import com.anthropic.models.messages.JsonOutputFormat;
import com.anthropic.models.messages.Message;
import com.anthropic.models.messages.MessageCreateParams;
import com.anthropic.models.messages.OutputConfig;
import com.anthropic.models.messages.StopReason;
import com.anthropic.models.messages.TextBlock;

/** Claude pela Messages API, com o SDK oficial da Anthropic. */
@Component
@ConditionalOnProperty(name = "ia.provedor", havingValue = "anthropic", matchIfMissing = true)
public class ClaudeChat implements ChatLlm {

    private static final Logger log = LoggerFactory.getLogger(ClaudeChat.class);

    private final AnthropicClient client;
    private final String modelo;
    private final OutputConfig.Effort esforco;

    public ClaudeChat(@Value("${ia.modelo}") String modelo,
                      @Value("${ia.api-key}") String apiKey,
                      @Value("${ia.esforco}") String esforco,
                      @Value("${ia.timeout}") Duration timeout) {
        this.client = AnthropicOkHttpClient.builder().apiKey(apiKey).timeout(timeout).build();
        this.modelo = modelo;
        this.esforco = OutputConfig.Effort.of(esforco);
        if (apiKey.isBlank()) {
            log.warn("IA_API_KEY vazia: as chamadas ao Claude vão falhar até a chave ser configurada");
        }
    }

    @Override
    public String chat(String sistema, String usuario, int maxTokens, double temperatura, Map<String, Object> esquemaJson) {
        // Haiku 5.5: sem temperature (dá 400); o quanto ele pensa é regulado pelo esforço
        OutputConfig.Builder saida = OutputConfig.builder().effort(esforco);
        if (esquemaJson != null) {
            JsonOutputFormat.Schema.Builder esquema = JsonOutputFormat.Schema.builder();
            esquemaJson.forEach((chave, valor) -> esquema.putAdditionalProperty(chave, JsonValue.from(valor)));
            saida.format(JsonOutputFormat.builder().schema(esquema.build()).build());
        }
        MessageCreateParams params = MessageCreateParams.builder()
                .model(modelo)
                // o pensamento do modelo também conta em max_tokens: folga de sobra para não cortar a resposta
                .maxTokens(Math.max(maxTokens * 4L, 4096L))
                .system(sistema)
                .addUserMessage(usuario)
                .outputConfig(saida.build())
                .build();

        long inicio = System.currentTimeMillis();
        Message resposta = client.messages().create(params);
        log.info("Claude ({}) respondeu em {} ms: {} tokens de entrada, {} de saída, stop_reason={}", modelo,
                System.currentTimeMillis() - inicio, resposta.usage().inputTokens(), resposta.usage().outputTokens(),
                resposta.stopReason().map(Object::toString).orElse("?"));

        if (resposta.stopReason().filter(StopReason.REFUSAL::equals).isPresent()) {
            String categoria = resposta.stopDetails().map(d -> String.valueOf(d.category())).orElse("desconhecida");
            throw new RecusaDaIaException(categoria);
        }
        // a resposta pode começar com blocos de pensamento: junta só os blocos de texto
        String texto = resposta.content().stream()
                .flatMap(bloco -> bloco.text().stream())
                .map(TextBlock::text)
                .collect(Collectors.joining())
                .trim();
        if (texto.isBlank()) {
            throw new IllegalStateException("Claude devolveu resposta vazia (stop_reason="
                    + resposta.stopReason().map(Object::toString).orElse("?") + ")");
        }
        return texto;
    }
}
