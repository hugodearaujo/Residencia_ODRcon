package com.hugodearaujo.painel.email;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

/** Sem Cloudflare configurada: o e-mail (com o link) vai para o log, para testar o fluxo localmente. */
final class CorreioNoLog implements Correio {

    private static final Logger log = LoggerFactory.getLogger(CorreioNoLog.class);

    @Override
    public void enviar(Mensagem m) {
        log.info("E-mail NÃO enviado (sem CLOUDFLARE_CONTA_ID/CLOUDFLARE_EMAIL_TOKEN). Para: {} | Assunto: {}\n{}",
                m.para(), m.assunto(), m.texto());
    }
}
