package com.hugodearaujo.painel.email;

/**
 * Envia um e-mail. No ar, pela API de Email Sending da Cloudflare (CorreioCloudflare); sem a
 * configuração (desenvolvimento, testes), só registra no log (CorreioNoLog).
 */
public interface Correio {

    record Mensagem(String para, String assunto, String texto, String html) {
    }

    /** Lança RuntimeException se o envio falhar. */
    void enviar(Mensagem mensagem);

    /** "h***@exemplo.com": para o log, sem expor o endereço inteiro. */
    static String mascarar(String email) {
        if (email == null) {
            return "?";
        }
        int arroba = email.indexOf('@');
        return arroba <= 0 ? "***" : email.charAt(0) + "***" + email.substring(arroba);
    }
}
