package com.hugodearaujo.painel.email;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

import tools.jackson.databind.json.JsonMapper;

/** Cloudflare quando a conta, o token e o remetente estão no .env; senão, o log. */
@Configuration
public class CorreioConfig {

    private static final Logger log = LoggerFactory.getLogger(CorreioConfig.class);

    @Bean
    Correio correio(@Value("${painel.email.cloudflare.conta:}") String conta,
                    @Value("${painel.email.cloudflare.token:}") String token,
                    @Value("${painel.email.remetente:}") String remetente,
                    @Value("${painel.email.nome-remetente:}") String nome,
                    JsonMapper json) {
        if (conta.isBlank() || token.isBlank() || remetente.isBlank()) {
            log.warn("E-mail desligado: falta CLOUDFLARE_CONTA_ID, CLOUDFLARE_EMAIL_TOKEN ou EMAIL_REMETENTE. "
                    + "Os links de \"esqueci a senha\" vão só para o log.");
            return new CorreioNoLog();
        }
        log.info("E-mail pela Cloudflare, de {}", remetente);
        return new CorreioCloudflare(conta.trim(), token.trim(), remetente.trim(), nome, json);
    }
}
