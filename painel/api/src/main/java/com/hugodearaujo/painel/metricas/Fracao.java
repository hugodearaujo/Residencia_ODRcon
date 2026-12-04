package com.hugodearaujo.painel.metricas;

/** Frações (0 a 1) e números arredondados para o JSON; null quando não há base. */
public final class Fracao {

    private Fracao() {
    }

    /** parte / total com 4 casas, ou null se total = 0. */
    public static Double de(long parte, long total) {
        if (total <= 0) {
            return null;
        }
        return Math.round(parte * 10_000.0 / total) / 10_000.0;
    }

    /** Uma casa decimal (horas, casos por 100 unidades). */
    public static Double umaCasa(Double valor) {
        return valor == null ? null : Math.round(valor * 10.0) / 10.0;
    }

    /** quantidade por 100 unidades, com uma casa; null sem unidades. */
    public static Double por100(long quantidade, long unidades) {
        return unidades <= 0 ? null : umaCasa(quantidade * 100.0 / unidades);
    }
}
