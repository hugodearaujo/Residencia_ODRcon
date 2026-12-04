package com.hugodearaujo.painel.comum;

import java.time.ZoneId;

/** Fuso de Sergipe (sem horário de verão). Meses e "hoje" são contados nele, inclusive no SQL. */
public final class Fuso {

    public static final ZoneId BRASIL = ZoneId.of("America/Maceio");
    /** Para usar no SQL: date_trunc('month', created_at at time zone 'America/Maceio'). */
    public static final String SQL = "America/Maceio";

    private Fuso() {
    }
}
