package com.hugodearaujo.painel.metricas;

import java.time.OffsetDateTime;
import java.util.Collection;
import java.util.List;

/**
 * Resultado das mediações encerradas numa janela [inicio, fim): quantos acordos, quantos sem
 * acordo, a taxa de acordo (acordos / encerrados) e a mediana de horas até o acordo.
 */
public record Resultado(long encerrados, long acordos, long semAcordo, Double taxaAcordo,
                        Double tempoMedianoAcordoHoras, long acordosSemProposta) {

    public static Resultado de(Collection<Caso> casos, OffsetDateTime inicio, OffsetDateTime fim) {
        List<Caso> encerrados = casos.stream().filter(c -> c.encerradoEntre(inicio, fim)).toList();
        List<Caso> acordos = encerrados.stream().filter(Caso::acordo).toList();
        long semProposta = acordos.stream().filter(c -> !c.comProposta()).count();
        return new Resultado(encerrados.size(), acordos.size(), encerrados.size() - acordos.size(),
                Fracao.de(acordos.size(), encerrados.size()),
                Fracao.umaCasa(mediana(acordos.stream().mapToDouble(Caso::horasAteEncerrar).toArray())),
                semProposta);
    }

    /** Mediana como percentile_cont(0.5): média dos dois do meio quando a quantidade é par. */
    static Double mediana(double[] valores) {
        if (valores.length == 0) {
            return null;
        }
        double[] v = valores.clone();
        java.util.Arrays.sort(v);
        int meio = v.length / 2;
        return v.length % 2 == 1 ? v[meio] : (v[meio - 1] + v[meio]) / 2.0;
    }
}
