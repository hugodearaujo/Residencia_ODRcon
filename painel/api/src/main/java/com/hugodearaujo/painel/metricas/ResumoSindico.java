package com.hugodearaujo.painel.metricas;

import java.time.OffsetDateTime;
import java.util.List;

/**
 * ResumoSindico do contrato (GET /api/sindico/condominios/{cid}/resumo). {@code mesAnterior} conta o
 * trecho do mês anterior descrito em {@code comparacao} (ver {@link TrechoAnterior}).
 */
public record ResumoSindico(String mes, Contagens mesAtual, Contagens mesAnterior, Comparacao comparacao,
                            long emAndamento, ComVoce comVoce, List<PontoSerie> serie, Adesao adesao,
                            Criticos criticos, Chamados chamados, Novidades novidades) {

    /**
     * Uma janela: diálogos abertos nela (e, entre eles, os com o síndico, por origem) e encerrados
     * nela (acordo / sem acordo, taxa = acordos / encerrados, mediana de horas até o acordo).
     */
    public record Contagens(long abertos, long acordos, long semAcordo, long direcionadosAoSindico,
                            long levadosAoSindico, Double taxaAcordo, Double tempoMedianoAcordoHoras) {
    }

    /**
     * Com que {@code mesAnterior} foi contado. parcial: o mês é o atual e o anterior vai só até o
     * mesmo dia e hora. rotulo: "1 a 6 de outubro", "1º de outubro" ou "outubro" (mês inteiro).
     */
    public record Comparacao(boolean parcial, String rotulo) {
    }

    /** Casos com o síndico logado em que é a vez dele; o mais antigo esperando desde quando. */
    public record ComVoce(long total, OffsetDateTime maisAntigoDesde) {
    }

    public record Criticos(long mes, long ultimos90Dias) {
    }

    public record Chamados(long abertos, long naoLidos) {
    }

    /** O que mudou desde a visita anterior (painel.visitas.anterior_em); zeros se é a primeira. */
    public record Novidades(OffsetDateTime desde, long dialogosNovos, long encerradosDesde, long respostasSuporte) {
    }
}
