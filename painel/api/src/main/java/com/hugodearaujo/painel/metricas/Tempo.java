package com.hugodearaujo.painel.metricas;

import java.sql.ResultSet;
import java.sql.SQLException;
import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.time.YearMonth;
import java.time.format.DateTimeParseException;

import com.hugodearaujo.painel.comum.ApiException;
import com.hugodearaujo.painel.comum.Fuso;

/**
 * Datas contadas no fuso de Sergipe (America/Maceio): "hoje", janelas de N dias e meses.
 * Uma janela de N dias começa à 00:00 de (hoje - N + 1) e inclui hoje.
 */
public final class Tempo {

    private Tempo() {
    }

    public static LocalDate hoje() {
        return LocalDate.now(Fuso.BRASIL);
    }

    public static YearMonth mesAtual() {
        return YearMonth.now(Fuso.BRASIL);
    }

    public static OffsetDateTime agora() {
        return OffsetDateTime.now(Fuso.BRASIL);
    }

    public static OffsetDateTime inicioDoDia(LocalDate dia) {
        return dia.atStartOfDay(Fuso.BRASIL).toOffsetDateTime();
    }

    /** 00:00 do primeiro dia da janela dos últimos {@code dias} dias (hoje incluído). */
    public static OffsetDateTime inicioDosUltimosDias(int dias) {
        return inicioDoDia(hoje().minusDays(dias - 1L));
    }

    public static OffsetDateTime inicioDoMes(YearMonth mes) {
        return inicioDoDia(mes.atDay(1));
    }

    public static YearMonth mesDe(OffsetDateTime instante) {
        return YearMonth.from(instante.atZoneSameInstant(Fuso.BRASIL));
    }

    /** O mesmo instante com o deslocamento de Sergipe (-03:00), como o contrato pede no JSON. */
    public static OffsetDateTime noFuso(OffsetDateTime instante) {
        return instante == null ? null : instante.atZoneSameInstant(Fuso.BRASIL).toOffsetDateTime();
    }

    /** Lê uma coluna timestamptz já no fuso de Sergipe. */
    public static OffsetDateTime ts(ResultSet rs, String coluna) throws SQLException {
        return noFuso(rs.getObject(coluna, OffsetDateTime.class));
    }

    /** "AAAA-MM" do parâmetro ?mes=, ou o mês atual quando vazio. 400 se vier fora do formato. */
    public static YearMonth mesDoParametro(String mes) {
        if (mes == null || mes.isBlank()) {
            return mesAtual();
        }
        try {
            if (!mes.matches("\\d{4}-\\d{2}")) {
                throw new DateTimeParseException("formato", mes, 0);
            }
            return YearMonth.parse(mes);
        } catch (DateTimeParseException e) {
            throw ApiException.invalido("mes", "Informe o mês no formato AAAA-MM.");
        }
    }
}
