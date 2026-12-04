package com.hugodearaujo.whatsapp.webhook;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;

import java.nio.charset.StandardCharsets;
import java.util.HexFormat;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;

import com.hugodearaujo.whatsapp.bot.IncomingMessage;
import com.hugodearaujo.whatsapp.bot.MessageRouter;

import tools.jackson.databind.DeserializationFeature;
import tools.jackson.databind.ObjectMapper;
import tools.jackson.databind.json.JsonMapper;

@ExtendWith(MockitoExtension.class)
class WebhookControllerTest {

    private static final String VERIFY_TOKEN = "token-de-verificacao";
    private static final String APP_SECRET = "segredo-da-meta";

    private final ObjectMapper json = JsonMapper.builder()
            .disable(DeserializationFeature.FAIL_ON_UNKNOWN_PROPERTIES)
            .build();

    @Mock
    private MessageRouter router;

    @Test
    @DisplayName("GET devolve o challenge quando modo e token conferem")
    void verificacaoOk() {
        WebhookController controller = controller(APP_SECRET);

        ResponseEntity<String> resposta = controller.verificar("subscribe", VERIFY_TOKEN, "123");

        assertThat(resposta.getStatusCode()).isEqualTo(HttpStatus.OK);
        assertThat(resposta.getBody()).isEqualTo("123");
    }

    @Test
    @DisplayName("GET recusa token errado, modo errado ou parâmetros ausentes")
    void verificacaoRecusada() {
        WebhookController controller = controller(APP_SECRET);

        assertThat(controller.verificar("subscribe", "outro", "123").getStatusCode())
                .isEqualTo(HttpStatus.FORBIDDEN);
        assertThat(controller.verificar("unsubscribe", VERIFY_TOKEN, "123").getStatusCode())
                .isEqualTo(HttpStatus.FORBIDDEN);
        assertThat(controller.verificar(null, null, null).getStatusCode())
                .isEqualTo(HttpStatus.FORBIDDEN);
    }

    @Test
    @DisplayName("POST com assinatura válida entrega a mensagem ao router e responde 200")
    void assinaturaValida() throws Exception {
        WebhookController controller = controller(APP_SECRET);
        byte[] body = payloadTexto("oi");

        ResponseEntity<Void> resposta = controller.receber(body, assinatura(body, APP_SECRET));

        assertThat(resposta.getStatusCode()).isEqualTo(HttpStatus.OK);
        ArgumentCaptor<IncomingMessage> captor = ArgumentCaptor.forClass(IncomingMessage.class);
        verify(router).rotear(captor.capture());
        assertThat(captor.getValue().id()).isEqualTo("wamid.1");
        assertThat(captor.getValue().from()).isEqualTo("5579988361716");
        assertThat(captor.getValue().texto()).isEqualTo("oi");
    }

    @Test
    @DisplayName("POST aceita assinatura em maiúsculas")
    void assinaturaMaiuscula() throws Exception {
        WebhookController controller = controller(APP_SECRET);
        byte[] body = payloadTexto("oi");

        String assinaturaMaiuscula = "sha256=" + assinatura(body, APP_SECRET).substring("sha256=".length()).toUpperCase();
        ResponseEntity<Void> resposta = controller.receber(body, assinaturaMaiuscula);

        assertThat(resposta.getStatusCode()).isEqualTo(HttpStatus.OK);
        verify(router).rotear(any());
    }

    @Test
    @DisplayName("POST recusa assinatura errada, ausente ou sem o prefixo sha256=")
    void assinaturaInvalida() throws Exception {
        WebhookController controller = controller(APP_SECRET);
        byte[] body = payloadTexto("oi");

        assertThat(controller.receber(body, assinatura(body, "outro-segredo")).getStatusCode())
                .isEqualTo(HttpStatus.FORBIDDEN);
        assertThat(controller.receber(body, null).getStatusCode()).isEqualTo(HttpStatus.FORBIDDEN);
        assertThat(controller.receber(body, "abc123").getStatusCode()).isEqualTo(HttpStatus.FORBIDDEN);
        verifyNoInteractions(router);
    }

    @Test
    @DisplayName("APP_SECRET vazio desliga a validação da assinatura")
    void segredoVazioNaoValidaAssinatura() {
        WebhookController controller = controller("");

        ResponseEntity<Void> resposta = controller.receber(payloadTexto("oi"), null);

        assertThat(resposta.getStatusCode()).isEqualTo(HttpStatus.OK);
        verify(router).rotear(any());
    }

    @Test
    @DisplayName("JSON inválido não vira erro para a Meta: responde 200 e não chama o router")
    void jsonInvalido() throws Exception {
        WebhookController controller = controller(APP_SECRET);
        byte[] body = "{ não é json".getBytes(StandardCharsets.UTF_8);

        ResponseEntity<Void> resposta = controller.receber(body, assinatura(body, APP_SECRET));

        assertThat(resposta.getStatusCode()).isEqualTo(HttpStatus.OK);
        verify(router, never()).rotear(any());
    }

    @Test
    @DisplayName("evento sem mensagens (status de entrega) responde 200 sem chamar o router")
    void eventoSemMensagens() throws Exception {
        WebhookController controller = controller(APP_SECRET);
        byte[] body = """
                {"entry": [{"changes": [{"value": {"statuses": [{"status": "read"}]}}]}]}
                """.getBytes(StandardCharsets.UTF_8);

        ResponseEntity<Void> resposta = controller.receber(body, assinatura(body, APP_SECRET));

        assertThat(resposta.getStatusCode()).isEqualTo(HttpStatus.OK);
        verify(router, never()).rotear(any());
    }

    private WebhookController controller(String appSecret) {
        return new WebhookController(VERIFY_TOKEN, appSecret, json, router);
    }

    private static byte[] payloadTexto(String texto) {
        return """
                {"entry": [{"changes": [{"value": {
                  "contacts": [{"profile": {"name": "Ana"}, "wa_id": "5579988361716"}],
                  "messages": [{
                    "from": "5579988361716", "id": "wamid.1", "timestamp": "1749416383",
                    "type": "text", "text": {"body": "%s"}
                  }]
                }}]}]}
                """.formatted(texto).getBytes(StandardCharsets.UTF_8);
    }

    private static String assinatura(byte[] body, String segredo) throws Exception {
        Mac mac = Mac.getInstance("HmacSHA256");
        mac.init(new SecretKeySpec(segredo.getBytes(StandardCharsets.UTF_8), "HmacSHA256"));
        return "sha256=" + HexFormat.of().formatHex(mac.doFinal(body));
    }
}
