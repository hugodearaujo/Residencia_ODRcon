package com.hugodearaujo.painel.metricas;

import java.time.Duration;
import java.time.LocalDateTime;
import java.time.OffsetDateTime;
import java.time.YearMonth;

import com.hugodearaujo.painel.comum.Fuso;

/**
 * O trecho [inicio, fim) do mês anterior com que um mês é comparado, no fuso de Sergipe.
 *
 * <p>Mês já fechado: o mês anterior inteiro. Mês em curso (o atual): o mesmo trecho do mês
 * anterior, do dia 1 à 00:00 até o mesmo dia e hora de agora (em 6 de novembro às 14:03, de 1º de
 * outubro até 6 de outubro às 14:03). Se o mês anterior acaba antes, entra ele inteiro (em 31 de
 * março, fevereiro todo). Assim os dois lados cobrem o mesmo tempo, e a taxa e a mediana do
 * anterior saem desse mesmo trecho.
 *
 * @param parcial o mês é o atual: o anterior foi cortado no mesmo ponto
 * @param rotulo  texto pronto para "vs. …": "1 a 6 de outubro", "1º de outubro" (só o dia 1) ou
 *                "outubro" (mês inteiro)
 */
record TrechoAnterior(OffsetDateTime inicio, OffsetDateTime fim, boolean parcial, String rotulo) {

    private static final String[] MESES = {"janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho",
            "agosto", "setembro", "outubro", "novembro", "dezembro"};

    static TrechoAnterior de(YearMonth mes, OffsetDateTime agora) {
        YearMonth anterior = mes.minusMonths(1);
        String nome = MESES[anterior.getMonthValue() - 1];
        LocalDateTime inicioAnterior = anterior.atDay(1).atStartOfDay();
        LocalDateTime inicioDoMes = mes.atDay(1).atStartOfDay();
        LocalDateTime local = agora.atZoneSameInstant(Fuso.BRASIL).toLocalDateTime();
        if (!YearMonth.from(local).equals(mes)) {
            return new TrechoAnterior(noFuso(inicioAnterior), noFuso(inicioDoMes), false, nome);
        }
        // O mesmo dia e hora no mês anterior, sem passar do fim dele.
        LocalDateTime corte = inicioAnterior.plus(Duration.between(inicioDoMes, local));
        if (corte.isAfter(inicioDoMes)) {
            corte = inicioDoMes;
        }
        int ultimoDia = corte.isAfter(inicioAnterior) ? corte.minusNanos(1).getDayOfMonth() : 1;
        String rotulo = ultimoDia == 1 ? "1º de " + nome : "1 a " + ultimoDia + " de " + nome;
        return new TrechoAnterior(noFuso(inicioAnterior), noFuso(corte), true, rotulo);
    }

    ResumoSindico.Comparacao comparacao() {
        return new ResumoSindico.Comparacao(parcial, rotulo);
    }

    private static OffsetDateTime noFuso(LocalDateTime t) {
        return t.atZone(Fuso.BRASIL).toOffsetDateTime();
    }
}
