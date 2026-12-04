package com.hugodearaujo.painel.auth;

import org.springframework.web.util.HtmlUtils;

import com.hugodearaujo.painel.email.Correio;

/** O e-mail com o link de "esqueci a senha": texto simples e HTML com as cores do painel. */
final class EmailRedefinicao {

    private EmailRedefinicao() {
    }

    static Correio.Mensagem montar(String nome, String email, String area, String link, long validadeMinutos) {
        String painel = LoginService.AREA_SINDICO.equals(area) ? "Painel do síndico da ODRCon" : "painel da equipe ODRCon";
        String validade = validadeMinutos % 60 == 0
                ? (validadeMinutos == 60 ? "1 hora" : validadeMinutos / 60 + " horas")
                : validadeMinutos + " minutos";
        String saudacao = primeiroNome(nome, email).map(n -> "Olá, " + n + ".").orElse("Olá.");
        String assunto = "Crie uma senha nova para o " + painel;

        String texto = """
                %s

                Recebemos um pedido para criar uma senha nova para o %s.

                Para criar a senha, abra o link abaixo. Ele vale por %s e funciona uma vez só.
                %s

                A senha nova vale também para o portal da ODRCon.

                Se não foi você que pediu, ignore este e-mail: sua senha continua a mesma.

                ODRCon
                """.formatted(saudacao, painel, validade, link);

        String l = html(link);
        String html = """
                <!DOCTYPE html>
                <html lang="pt-BR">
                <head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>%s</title></head>
                <body style="margin:0;padding:0;background:#eef0ee;">
                <table role="presentation" width="100%%" cellpadding="0" cellspacing="0" style="background:#eef0ee;">
                <tr><td align="center" style="padding:32px 16px;">
                  <table role="presentation" width="100%%" cellpadding="0" cellspacing="0" style="max-width:520px;background:#ffffff;border:1px solid #d9dedc;border-radius:12px;">
                    <tr><td style="background:#0b2e57;border-radius:12px 12px 0 0;padding:20px 32px;font-family:Arial,Helvetica,sans-serif;font-size:18px;font-weight:bold;color:#f1f5f9;">ODRCon</td></tr>
                    <tr><td style="padding:32px;font-family:Arial,Helvetica,sans-serif;font-size:16px;line-height:1.55;color:#13202d;">
                      <p style="margin:0 0 16px;">%s</p>
                      <p style="margin:0 0 16px;">Recebemos um pedido para criar uma senha nova para o %s.</p>
                      <p style="margin:0 0 24px;">O link vale por %s e funciona uma vez só.</p>
                      <table role="presentation" cellpadding="0" cellspacing="0"><tr><td style="background:#0a4a8f;border-radius:6px;">
                        <a href="%s" style="display:inline-block;padding:12px 22px;font-family:Arial,Helvetica,sans-serif;font-size:16px;font-weight:bold;color:#ffffff;text-decoration:none;">Criar senha nova</a>
                      </td></tr></table>
                      <p style="margin:24px 0 8px;font-size:14px;color:#45525f;">Se o botão não abrir, copie este endereço no navegador:</p>
                      <p style="margin:0 0 24px;font-size:14px;word-break:break-all;"><a href="%s" style="color:#0a4a8f;">%s</a></p>
                      <p style="margin:0 0 16px;font-size:14px;color:#45525f;">A senha nova vale também para o portal da ODRCon.</p>
                      <p style="margin:0;font-size:14px;color:#45525f;">Se não foi você que pediu, ignore este e-mail: sua senha continua a mesma.</p>
                    </td></tr>
                  </table>
                </td></tr>
                </table>
                </body>
                </html>
                """.formatted(html(assunto), html(saudacao), painel, validade, l, l, l);

        return new Correio.Mensagem(email, assunto, texto, html);
    }

    /** Só os caracteres especiais do HTML (os acentos ficam como estão: o e-mail é UTF-8). */
    private static String html(String texto) {
        return HtmlUtils.htmlEscape(texto, "UTF-8");
    }

    /** O primeiro nome do perfil; nada quando o "nome" é o próprio e-mail (conta sem nome). */
    private static java.util.Optional<String> primeiroNome(String nome, String email) {
        if (nome == null || nome.isBlank() || nome.equalsIgnoreCase(email) || nome.contains("@")) {
            return java.util.Optional.empty();
        }
        return java.util.Optional.of(nome.trim().split("\\s+")[0]);
    }
}
