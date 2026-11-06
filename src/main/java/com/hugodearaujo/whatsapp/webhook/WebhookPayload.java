package com.hugodearaujo.whatsapp.webhook;

import java.time.Instant;
import java.util.ArrayList;
import java.util.List;

import com.fasterxml.jackson.annotation.JsonProperty;
import com.hugodearaujo.whatsapp.bot.IncomingMessage;

/**
 * Formato do evento que a Meta manda no POST /webhook. Só os campos que usamos estão
 * declarados; o resto do JSON é ignorado. {@link #mensagens()} achata tudo em
 * {@link IncomingMessage}, que é o que o restante do bot enxerga.
 */
public record WebhookPayload(String object, List<Entry> entry) {

    public record Entry(String id, List<Change> changes) {}

    public record Change(String field, Value value) {}

    /** "messages" só vem em mensagem recebida. "statuses" (entregue/lido) vem no lugar dele e é ignorado. */
    public record Value(List<Contact> contacts, List<Message> messages) {}

    public record Contact(Profile profile, @JsonProperty("wa_id") String waId) {}

    public record Profile(String name) {}

    public record Message(String from, String id, String timestamp, String type, Text text, Interactive interactive) {}

    public record Text(String body) {}

    /** Toque em botão ("button_reply") ou escolha em lista ("list_reply"). */
    public record Interactive(String type,
                              @JsonProperty("button_reply") Reply buttonReply,
                              @JsonProperty("list_reply") Reply listReply) {}

    public record Reply(String id, String title) {}

    public List<IncomingMessage> mensagens() {
        List<IncomingMessage> resultado = new ArrayList<>();
        for (Entry e : ouVazia(entry)) {
            for (Change c : ouVazia(e.changes())) {
                if (c.value() == null) {
                    continue;
                }
                for (Message m : ouVazia(c.value().messages())) {
                    resultado.add(achatar(m, ouVazia(c.value().contacts())));
                }
            }
        }
        return resultado;
    }

    private static IncomingMessage achatar(Message m, List<Contact> contacts) {
        String nome = contacts.stream()
                .filter(c -> c.profile() != null && (c.waId() == null || c.waId().equals(m.from())))
                .map(c -> c.profile().name())
                .findFirst()
                .orElse(null);

        String texto = null;
        String opcaoId = null;
        if (m.text() != null) {
            texto = m.text().body();
        } else if (m.interactive() != null) {
            Reply reply = m.interactive().buttonReply() != null ? m.interactive().buttonReply() : m.interactive().listReply();
            if (reply != null) {
                texto = reply.title();
                opcaoId = reply.id();
            }
        }

        Instant quando = m.timestamp() == null ? null : Instant.ofEpochSecond(Long.parseLong(m.timestamp()));
        return new IncomingMessage(m.id(), m.from(), nome, quando, m.type(), texto, opcaoId);
    }

    private static <T> List<T> ouVazia(List<T> lista) {
        return lista == null ? List.of() : lista;
    }
}
