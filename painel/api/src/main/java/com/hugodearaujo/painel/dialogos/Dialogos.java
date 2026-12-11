package com.hugodearaujo.painel.dialogos;

import java.time.OffsetDateTime;
import java.util.List;
import java.util.UUID;

import com.fasterxml.jackson.annotation.JsonUnwrapped;

/** Formatos do contrato (docs/contrato-api.md, "Diálogos" e "O que está com o síndico"). */
public final class Dialogos {

    private Dialogos() {
    }

    public record AceiteResumo(String requerente, OffsetDateTime requerenteEm, String requerido,
                               OffsetDateTime requeridoEm) {
    }

    public record DialogoLinha(UUID id, String tipo, String origem, Estado estado,
                               OffsetDateTime abertoEm, OffsetDateTime encerradoEm, OffsetDateTime atualizadoEm,
                               String unidadeRequerente, String unidadeRequerida, boolean sindicoEParte,
                               AceiteResumo aceite, boolean temTermoAcordo, boolean novo) {
    }

    public record TermoAceite(String versao, List<String> texto) {
    }

    public record Evento(String tipo, OffsetDateTime em, String texto) {
    }

    public record Mensagem(String autor, String unidade, String texto, OffsetDateTime em) {
    }

    /** Só existe quando o síndico é parte do diálogo. */
    public record Conteudo(String descricao, String proposta, List<Mensagem> mensagens) {
    }

    public record DialogoDetalhe(@JsonUnwrapped DialogoLinha linha, TermoAceite termoAceite,
                                 List<Evento> linhaDoTempo, String termoAcordo, Conteudo conteudo,
                                 UUID casoOrigemId, UUID levadoAoSindicoId) {
    }

    public record ItemComVoce(UUID id, String origem, Estado estado, String vezDe,
                              OffsetDateTime abertoEm, OffsetDateTime atualizadoEm,
                              String unidadeRequerente, String nomeRequerente, String descricao,
                              UUID casoOrigemId) {
    }

    /** Texto do termo de aceite, versão 1 (o mesmo que o bot mostra). */
    public static final TermoAceite TERMO_V1 = new TermoAceite("1", List.of(
            "A SophIA é uma inteligência artificial que facilita o diálogo entre vizinhos. Ela não julga, não decide "
                    + "quem está certo e não substitui o síndico, a administração ou as autoridades.",
            "Suas mensagens serão reescritas pela IA de forma respeitosa antes de chegarem à outra parte, e você "
                    + "sempre confirma o texto antes do envio.",
            "O diálogo fica registrado na plataforma ODRCon. Se não houver acordo, você pode escolher levá-lo ao síndico.",
            "Seu nome, unidade e telefone são usados apenas para esta mediação, conforme a LGPD.",
            "Situações graves, como crimes, violência ou risco à vida e à segurança, não são tratadas por aqui.",
            "Você pode encerrar o diálogo a qualquer momento."));
}
