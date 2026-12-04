package com.hugodearaujo.painel.email;

import java.net.http.HttpClient;
import java.time.Duration;
import java.util.LinkedHashMap;
import java.util.Map;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.MediaType;
import org.springframework.http.client.JdkClientHttpRequestFactory;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientResponseException;

import tools.jackson.databind.json.JsonMapper;

/**
 * Email Sending da Cloudflare pela API REST (POST /accounts/{conta}/email/sending/send), com um
 * token só com a permissão "Email Sending Write". O remetente precisa ser de um domínio já
 * habilitado em Email Service > Email Sending. No plano gratuito do Workers, só chega a
 * endereços verificados da conta (Email Routing > Destination Addresses); para qualquer
 * destinatário, o plano pago.
 */
final class CorreioCloudflare implements Correio {

    private static final Logger log = LoggerFactory.getLogger(CorreioCloudflare.class);

    private final RestClient http;
    private final JsonMapper json;
    private final String remetente;

    CorreioCloudflare(String conta, String token, String remetente, String nomeRemetente, JsonMapper json) {
        var fabrica = new JdkClientHttpRequestFactory(HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(5)).build());
        fabrica.setReadTimeout(Duration.ofSeconds(20));
        this.http = RestClient.builder()
                .requestFactory(fabrica)
                .baseUrl("https://api.cloudflare.com/client/v4/accounts/" + conta + "/email/sending/send")
                .defaultHeader("Authorization", "Bearer " + token)
                .build();
        this.json = json;
        this.remetente = remetente(remetente, nomeRemetente);
    }

    /**
     * Com nome: "ODRCon <nao-responda@...>" (aparece "ODRCon" na caixa de entrada); sem nome, só o
     * endereço. A API REST recusa o remetente como objeto {email, name} (10001 invalid_request_schema,
     * conferido num envio de verdade); a string "Nome <endereço>" ela aceita.
     */
    static String remetente(String endereco, String nome) {
        String limpo = nome == null ? "" : nome.replaceAll("[\"<>\\r\\n]", "").strip();
        return limpo.isEmpty() ? endereco : limpo + " <" + endereco + ">";
    }

    @Override
    public void enviar(Mensagem m) {
        Map<String, Object> corpo = new LinkedHashMap<>();
        corpo.put("from", remetente);
        corpo.put("to", m.para());
        corpo.put("subject", m.assunto());
        corpo.put("text", m.texto());
        corpo.put("html", m.html());
        try {
            http.post()
                    .contentType(MediaType.APPLICATION_JSON)
                    .body(json.writeValueAsString(corpo))
                    .retrieve()
                    .toBodilessEntity();
            log.info("E-mail enviado pela Cloudflare para {}", Correio.mascarar(m.para()));
        } catch (RestClientResponseException e) {
            // O corpo traz o código da Cloudflare (ex.: 10208 recipient_plan_restricted no plano gratuito).
            throw new IllegalStateException("Cloudflare recusou o e-mail para " + Correio.mascarar(m.para()) + ": HTTP "
                    + e.getStatusCode().value() + " " + e.getResponseBodyAsString(), e);
        }
    }
}
