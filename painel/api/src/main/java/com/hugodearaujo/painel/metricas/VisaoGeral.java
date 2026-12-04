package com.hugodearaujo.painel.metricas;

import java.util.List;
import java.util.UUID;

/** VisaoGeral do contrato (GET /api/odrcon/visao-geral?dias=). */
public record VisaoGeral(int periodoDias, Carteira carteira, Uso uso, ResultadoPeriodo resultado, Sindico sindico,
                         CriticosPorCategoria criticos, Suporte suporte, List<PontoSerie> serie, Funil funil,
                         List<Atencao> atencao) {

    /** Situação atual da carteira (não depende do período). */
    public record Carteira(long condominios, long unidades, long moradores, long moradoresComWhatsapp,
                           Double adesao) {
    }

    /** Diálogos abertos no período e no período anterior de mesmo tamanho. */
    public record Uso(long dialogos, long dialogosPeriodoAnterior, Double por100Unidades, long moradoresAtivos) {
    }

    public record ResultadoPeriodo(long encerrados, long acordos, Double taxaAcordo, Double taxaAcordoPeriodoAnterior,
                                   Double acordoNaPrimeiraRodada, Double taxaAceiteConvite,
                                   Double tempoMedianoAcordoHoras) {
    }

    /** direcionados/levados: abertos no período; aguardando: agora. */
    public record Sindico(long direcionados, long levados, long aguardandoSindico, long aguardandoMaisDe5Dias) {
    }

    /** Agora, em toda a carteira. */
    public record Suporte(long abertos, long naoLidos, long semRespostaMaisDe48h) {
    }

    /** Diálogos abertos no período e até onde chegaram. */
    public record Funil(long abertos, long responderam, long chegaramAProposta, long acordos) {
    }

    public record Atencao(UUID condominioId, String nome, boolean demo, List<String> motivos) {
    }
}
