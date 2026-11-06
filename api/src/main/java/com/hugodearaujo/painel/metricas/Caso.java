package com.hugodearaujo.painel.metricas;

import java.time.Duration;
import java.time.OffsetDateTime;
import java.util.UUID;

/**
 * Um diálogo de mediação com os fatos que as métricas usam, já calculados no banco pelas regras
 * do bot (ver {@link CasosRepo}). Nenhum texto do diálogo entra aqui.
 *
 * @param encerradoEm         quando foi encerrado (encerrado_at; updated_at se faltar), null se aberto
 * @param estado              nome do enum Estado do contrato
 * @param origem              DIRECIONADO / LEVADO nos casos com o síndico; null entre vizinhos
 * @param comProposta         a SophIA propôs um meio-termo (resumo_conversa agora)
 * @param propostaNoHistorico resumo_conversa preenchido agora ou em algum momento (audit_log da ODRCon)
 * @param respondidoEm        primeira resposta do requerido (= aceitou o termo e respondeu)
 * @param vezDesde            última movimentação: desde quando a vez é de quem está com ela
 */
public record Caso(UUID id, UUID condominioId, UUID requerenteId, UUID requeridoId, String unidadeRequerida,
                   OffsetDateTime abertoEm, OffsetDateTime encerradoEm, String estado, String origem,
                   boolean comProposta, boolean propostaNoHistorico, OffsetDateTime respondidoEm,
                   OffsetDateTime vezDesde) {

    public static final String ACEITAR = "AGUARDANDO_REQUERIDO_ACEITAR";
    public static final String AVALIAR = "AGUARDANDO_REQUERENTE_AVALIAR";
    public static final String PROPOSTA = "AGUARDANDO_REQUERIDO_PROPOSTA";
    public static final String ACORDO = "ENCERRADO_COM_ACORDO";
    public static final String SEM_ACORDO = "ENCERRADO_SEM_ACORDO";

    public boolean aberto() {
        return encerradoEm == null;
    }

    public boolean acordo() {
        return ACORDO.equals(estado);
    }

    public boolean semAcordo() {
        return SEM_ACORDO.equals(estado);
    }

    /** Estados AGUARDANDO_REQUERIDO_*: a vez é de quem recebeu o diálogo. */
    public boolean vezDoRequerido() {
        return ACEITAR.equals(estado) || PROPOSTA.equals(estado);
    }

    /** Diálogo com o síndico (direcionado ou levado): não tem unidade requerida. */
    public boolean comSindico() {
        return unidadeRequerida == null;
    }

    public boolean levado() {
        return "LEVADO".equals(origem);
    }

    public boolean direcionado() {
        return "DIRECIONADO".equals(origem);
    }

    public boolean respondido() {
        return respondidoEm != null;
    }

    public boolean abertoEntre(OffsetDateTime inicio, OffsetDateTime fim) {
        return entre(abertoEm, inicio, fim);
    }

    public boolean encerradoEntre(OffsetDateTime inicio, OffsetDateTime fim) {
        return encerradoEm != null && entre(encerradoEm, inicio, fim);
    }

    /** Horas do início ao acordo (só faz sentido para acordos). */
    public double horasAteEncerrar() {
        return Duration.between(abertoEm, encerradoEm).toSeconds() / 3600.0;
    }

    /** [inicio, fim); fim null = sem limite. */
    static boolean entre(OffsetDateTime t, OffsetDateTime inicio, OffsetDateTime fim) {
        return t != null && !t.isBefore(inicio) && (fim == null || t.isBefore(fim));
    }
}
