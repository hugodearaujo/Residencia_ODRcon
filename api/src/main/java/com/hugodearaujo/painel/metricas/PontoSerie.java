package com.hugodearaujo.painel.metricas;

import java.time.YearMonth;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/**
 * Um mês da série: diálogos abertos no mês e encerrados no mês (com e sem acordo), contados no
 * fuso de Sergipe. { mes: "AAAA-MM", abertos, acordos, semAcordo }.
 */
public record PontoSerie(String mes, long abertos, long acordos, long semAcordo) {

    /** Os {@code meses} meses que terminam em {@code ultimo} (inclusive), do mais antigo ao mais novo. */
    public static List<PontoSerie> de(List<Caso> casos, YearMonth ultimo, int meses) {
        Map<YearMonth, long[]> porMes = new LinkedHashMap<>();
        for (int i = meses - 1; i >= 0; i--) {
            porMes.put(ultimo.minusMonths(i), new long[3]);
        }
        for (Caso c : casos) {
            long[] aberto = porMes.get(Tempo.mesDe(c.abertoEm()));
            if (aberto != null) {
                aberto[0]++;
            }
            if (c.encerradoEm() != null) {
                long[] encerrado = porMes.get(Tempo.mesDe(c.encerradoEm()));
                if (encerrado != null) {
                    encerrado[c.acordo() ? 1 : 2]++;
                }
            }
        }
        List<PontoSerie> serie = new ArrayList<>(meses);
        porMes.forEach((mes, n) -> serie.add(new PontoSerie(mes.toString(), n[0], n[1], n[2])));
        return serie;
    }
}
