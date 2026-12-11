package com.hugodearaujo.whatsapp.bot;

import java.time.Instant;

/**
 * Mensagem recebida já achatada: é o que router e handlers enxergam,
 * sem depender do JSON aninhado da Meta.
 *
 * @param id        wamid da mensagem (usado pra marcar como lida)
 * @param from      número do remetente, formato E.164 sem "+" (usado pra responder)
 * @param nome      nome do perfil do WhatsApp do remetente, se veio
 * @param timestamp quando o usuário mandou
 * @param tipo      text, image, audio, document, location, interactive, ...
 * @param texto     corpo do texto, ou título do botão/opção escolhida; null se não houver
 * @param opcaoId   id do botão/opção escolhida em mensagens interativas; null nas demais
 */
public record IncomingMessage(String id, String from, String nome, Instant timestamp,
                              String tipo, String texto, String opcaoId) {

    public boolean temTexto() {
        return texto != null && !texto.isBlank();
    }

    public boolean escolheuOpcao() {
        return opcaoId != null;
    }
}
