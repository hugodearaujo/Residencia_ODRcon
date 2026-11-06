package com.hugodearaujo.painel.suporte;

import java.time.Duration;
import java.time.OffsetDateTime;
import java.util.UUID;

import com.hugodearaujo.painel.comum.CondominioResumo;

/**
 * Um chamado como está no banco, sem as mensagens, com as regras de "não lido" e "sem resposta"
 * (as mesmas na lista, no detalhe, no resumo do síndico e na visão geral da ODRCon).
 *
 * @param ultimaDe        papel de quem mandou a última mensagem
 * @param ultimaDoSindico última mensagem do síndico (null se nenhuma)
 * @param ultimaDaOdrcon  última mensagem da ODRCon (null se nenhuma)
 */
public record Chamado(UUID id, CondominioResumo condominio, UUID abertoPor, String assunto, String categoria,
                      String status, OffsetDateTime abertoEm, OffsetDateTime atualizadoEm,
                      OffsetDateTime resolvidoEm, OffsetDateTime lidoSindicoEm, OffsetDateTime lidoOdrconEm,
                      String ultimaDe, OffsetDateTime ultimaEm, OffsetDateTime ultimaDoSindico,
                      OffsetDateTime ultimaDaOdrcon) {

    public static final Duration PRAZO_RESPOSTA = Duration.ofHours(48);

    public boolean resolvido() {
        return "resolvido".equals(status);
    }

    /**
     * Há novidade do outro lado desde a última vez que {@code quem} abriu o chamado. Para o
     * síndico: mensagem da ODRCon ou o chamado ter sido resolvido. Para a ODRCon: mensagem do síndico
     * (um chamado novo nunca aberto pela ODRCon é não lido).
     */
    public boolean naoLidoPara(Papel quem) {
        if (quem == Papel.SINDICO) {
            return depois(maisRecente(ultimaDaOdrcon, resolvidoEm), lidoSindicoEm);
        }
        return depois(ultimaDoSindico, lidoOdrconEm);
    }

    /** A última mensagem é do síndico e o chamado não foi resolvido: está esperando a ODRCon. */
    public boolean esperandoOdrcon() {
        return !resolvido() && Papel.SINDICO.valor().equals(ultimaDe) && ultimaEm != null;
    }

    /** Horas inteiras desde a última mensagem do síndico, quando ela está sem resposta; senão null. */
    public Integer semRespostaHaHoras(OffsetDateTime agora) {
        return esperandoOdrcon() ? (int) Duration.between(ultimaEm, agora).toHours() : null;
    }

    /** Sem resposta há mais de 48 h. */
    public boolean semRespostaAlemDoPrazo(OffsetDateTime agora) {
        return esperandoOdrcon() && Duration.between(ultimaEm, agora).compareTo(PRAZO_RESPOSTA) > 0;
    }

    public ChamadoLinha linha(Papel quem, OffsetDateTime agora) {
        return new ChamadoLinha(id, condominio, assunto, categoria, status, abertoEm, atualizadoEm,
                ultimaDe, naoLidoPara(quem), semRespostaHaHoras(agora));
    }

    private static OffsetDateTime maisRecente(OffsetDateTime a, OffsetDateTime b) {
        if (a == null) {
            return b;
        }
        return b == null || a.isAfter(b) ? a : b;
    }

    /** Aconteceu algo ({@code evento}) depois da última leitura (null = nunca leu). */
    private static boolean depois(OffsetDateTime evento, OffsetDateTime lido) {
        return evento != null && (lido == null || evento.isAfter(lido));
    }
}
