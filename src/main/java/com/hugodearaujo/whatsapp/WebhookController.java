package com.hugodearaujo.whatsapp;

import java.nio.charset.StandardCharsets;
import java.security.GeneralSecurityException;
import java.security.MessageDigest;
import java.util.HexFormat;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;

@RestController
@RequestMapping("/webhook")
public class WebhookController {

    private static final Logger log = LoggerFactory.getLogger(WebhookController.class);

    private static final String RESPOSTA = "Aplicativo em manutenção, mande mensagem mais tarde";

    private final String verifyToken;
    private final String appSecret;
    private final ObjectMapper objectMapper;
    private final WhatsappClient whatsappClient;

    public WebhookController(@Value("${whatsapp.verify-token}") String verifyToken,
                             @Value("${whatsapp.app-secret}") String appSecret,
                             ObjectMapper objectMapper,
                             WhatsappClient whatsappClient) {
        this.verifyToken = verifyToken;
        this.appSecret = appSecret;
        this.objectMapper = objectMapper;
        this.whatsappClient = whatsappClient;
    }

    /**
     * Verificação do webhook. A Meta chama uma vez, quando você salva a URL no painel:
     * GET /webhook?hub.mode=subscribe&hub.verify_token=...&hub.challenge=...
     * Precisa devolver o challenge puro no corpo (String vira text/plain, sem aspas).
     */
    @GetMapping
    public ResponseEntity<String> verificar(@RequestParam(name = "hub.mode", required = false) String mode,
                                            @RequestParam(name = "hub.verify_token", required = false) String token,
                                            @RequestParam(name = "hub.challenge", required = false) String challenge) {
        if ("subscribe".equals(mode) && verifyToken.equals(token)) {
            log.info("Webhook verificado pela Meta");
            return ResponseEntity.ok(challenge);
        }
        log.warn("Verificação recusada (mode={}, token não confere)", mode);
        return ResponseEntity.status(HttpStatus.FORBIDDEN).build();
    }

    /**
     * Eventos. O corpo é lido como bytes crus porque a assinatura HMAC é calculada
     * sobre o payload exatamente como a Meta enviou.
     */
    @PostMapping
    public ResponseEntity<Void> receber(@RequestBody byte[] body,
                                        @RequestHeader(name = "X-Hub-Signature-256", required = false) String signature) {
        String json = new String(body, StandardCharsets.UTF_8);
        log.info("Evento recebido: {}", json);

        if (!appSecret.isBlank() && !assinaturaValida(body, signature)) {
            log.warn("X-Hub-Signature-256 inválida, evento descartado");
            return ResponseEntity.status(HttpStatus.FORBIDDEN).build();
        }

        // Qualquer erro daqui pra baixo é só logado: a Meta sempre recebe 200,
        // senão ela reenvia o mesmo evento por dias.
        try {
            JsonNode root = objectMapper.readTree(json);
            for (JsonNode entry : root.path("entry")) {
                for (JsonNode change : entry.path("changes")) {
                    // Só "messages" interessa. "statuses" (entregue/lido das mensagens que
                    // nós enviamos) chega no mesmo formato e é ignorado, senão vira loop.
                    for (JsonNode message : change.path("value").path("messages")) {
                        String from = message.path("from").asString();
                        String type = message.path("type").asString();
                        String id = message.path("id").asString();
                        log.info("Mensagem de {} (tipo={}), respondendo", from, type);
                        whatsappClient.marcarLidaEDigitando(id);
                        whatsappClient.enviarTexto(from, RESPOSTA);
                    }
                }
            }
        } catch (Exception e) {
            log.error("Erro ao processar evento", e);
        }
        return ResponseEntity.ok().build();
    }

    /** Header esperado: "sha256=" + hex(HMAC-SHA256(APP_SECRET, corpo cru)). */
    private boolean assinaturaValida(byte[] body, String header) {
        if (header == null || !header.startsWith("sha256=")) {
            return false;
        }
        try {
            Mac mac = Mac.getInstance("HmacSHA256");
            mac.init(new SecretKeySpec(appSecret.getBytes(StandardCharsets.UTF_8), "HmacSHA256"));
            byte[] esperado = HexFormat.of().formatHex(mac.doFinal(body)).getBytes(StandardCharsets.UTF_8);
            byte[] recebido = header.substring("sha256=".length()).toLowerCase().getBytes(StandardCharsets.UTF_8);
            return MessageDigest.isEqual(esperado, recebido);
        } catch (GeneralSecurityException e) {
            throw new IllegalStateException("HmacSHA256 indisponível", e);
        }
    }
}
