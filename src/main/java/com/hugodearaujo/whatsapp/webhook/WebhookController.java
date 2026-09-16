package com.hugodearaujo.whatsapp.webhook;

import java.nio.charset.StandardCharsets;
import java.security.GeneralSecurityException;
import java.security.MessageDigest;
import java.util.HexFormat;
import java.util.List;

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

import com.hugodearaujo.whatsapp.bot.IncomingMessage;
import com.hugodearaujo.whatsapp.bot.MessageRouter;

import tools.jackson.databind.ObjectMapper;

/** Porta de entrada da Meta: verificação (GET) e eventos (POST). Não sabe nada do bot, só entrega ao router. */
@RestController
@RequestMapping("/webhook")
public class WebhookController {

    private static final Logger log = LoggerFactory.getLogger(WebhookController.class);

    private final String verifyToken;
    private final String appSecret;
    private final ObjectMapper objectMapper;
    private final MessageRouter router;

    public WebhookController(@Value("${whatsapp.verify-token}") String verifyToken,
                             @Value("${whatsapp.app-secret}") String appSecret,
                             ObjectMapper objectMapper,
                             MessageRouter router) {
        this.verifyToken = verifyToken;
        this.appSecret = appSecret;
        this.objectMapper = objectMapper;
        this.router = router;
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
        log.info("Evento recebido: {}", new String(body, StandardCharsets.UTF_8));

        if (!appSecret.isBlank() && !assinaturaValida(body, signature)) {
            log.warn("X-Hub-Signature-256 inválida, evento descartado");
            return ResponseEntity.status(HttpStatus.FORBIDDEN).build();
        }

        // Qualquer erro daqui pra baixo é só logado: a Meta sempre recebe 200,
        // senão ela reenvia o mesmo evento por dias.
        try {
            List<IncomingMessage> mensagens = objectMapper.readValue(body, WebhookPayload.class).mensagens();
            if (mensagens.isEmpty()) {
                log.info("Evento sem mensagens (status de entrega/leitura, por exemplo), ignorado");
            }
            mensagens.forEach(router::rotear);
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
