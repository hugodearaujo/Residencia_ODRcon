package com.hugodearaujo.painel.metricas;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.time.OffsetDateTime;
import java.time.YearMonth;

import org.junit.jupiter.api.Test;

/** O trecho do mês anterior com que o resumo do síndico compara um mês (sem banco, com "agora" fixo). */
class TrechoAnteriorTest {

    static OffsetDateTime em(String instante) {
        return OffsetDateTime.parse(instante);
    }

    static TrechoAnterior de(int ano, int mes, String agora) {
        return TrechoAnterior.de(YearMonth.of(ano, mes), em(agora));
    }

    @Test
    void mesEmCursoComparaComOMesmoTrechoDoAnterior() {
        TrechoAnterior t = de(2026, 11, "2026-11-06T14:03:00-03:00");
        assertTrue(t.parcial());
        assertEquals(em("2026-10-01T00:00-03:00"), t.inicio());
        assertEquals(em("2026-10-06T14:03-03:00"), t.fim());
        assertEquals("1 a 6 de outubro", t.rotulo());
        assertEquals(new ResumoSindico.Comparacao(true, "1 a 6 de outubro"), t.comparacao());
    }

    @Test
    void mesAnteriorMaisCurtoEntraInteiro() {
        // 31 de março: fevereiro todo (28 dias; 29 em ano bissexto)
        TrechoAnterior marco = de(2026, 3, "2026-03-31T10:00-03:00");
        assertTrue(marco.parcial());
        assertEquals(em("2026-02-01T00:00-03:00"), marco.inicio());
        assertEquals(em("2026-03-01T00:00-03:00"), marco.fim());
        assertEquals("1 a 28 de fevereiro", marco.rotulo());
        TrechoAnterior bissexto = de(2028, 3, "2028-03-31T10:00-03:00");
        assertEquals(em("2028-03-01T00:00-03:00"), bissexto.fim());
        assertEquals("1 a 29 de fevereiro", bissexto.rotulo());
        // 29 de março às 10:00 já passou de fevereiro inteiro; 28 de março às 10:00 ainda cabe nele
        assertEquals(em("2026-03-01T00:00-03:00"), de(2026, 3, "2026-03-29T10:00-03:00").fim());
        TrechoAnterior dia28 = de(2026, 3, "2026-03-28T10:00-03:00");
        assertEquals(em("2026-02-28T10:00-03:00"), dia28.fim());
        assertEquals("1 a 28 de fevereiro", dia28.rotulo());
        // 31 de maio: abril inteiro
        TrechoAnterior maio = de(2026, 5, "2026-05-31T08:00-03:00");
        assertEquals(em("2026-05-01T00:00-03:00"), maio.fim());
        assertEquals("1 a 30 de abril", maio.rotulo());
    }

    @Test
    void primeiroDiaEViradaDoAno() {
        TrechoAnterior dia1 = de(2026, 11, "2026-11-01T09:30-03:00");
        assertEquals(em("2026-10-01T09:30-03:00"), dia1.fim());
        assertEquals("1º de outubro", dia1.rotulo());
        // à meia-noite em ponto do dia 2, o trecho é o dia 1 inteiro
        assertEquals("1º de outubro", de(2026, 11, "2026-11-02T00:00-03:00").rotulo());
        TrechoAnterior janeiro = de(2027, 1, "2027-01-15T08:00-03:00");
        assertEquals(em("2026-12-01T00:00-03:00"), janeiro.inicio());
        assertEquals(em("2026-12-15T08:00-03:00"), janeiro.fim());
        assertEquals("1 a 15 de dezembro", janeiro.rotulo());
    }

    @Test
    void mesFechadoComparaComOAnteriorInteiro() {
        TrechoAnterior setembro = de(2026, 9, "2026-11-06T14:03-03:00");
        assertFalse(setembro.parcial());
        assertEquals(em("2026-08-01T00:00-03:00"), setembro.inicio());
        assertEquals(em("2026-09-01T00:00-03:00"), setembro.fim());
        assertEquals("agosto", setembro.rotulo());
        assertEquals("dezembro", de(2026, 1, "2026-11-06T14:03-03:00").rotulo());
    }

    @Test
    void agoraContadoNoFusoDeSergipe() {
        // 02:00 UTC de 1º de novembro ainda é 31 de outubro, 23:00, em Sergipe: outubro está em curso
        TrechoAnterior outubro = de(2026, 10, "2026-11-01T02:00Z");
        assertTrue(outubro.parcial());
        assertEquals(em("2026-10-01T00:00-03:00"), outubro.fim());
        assertEquals("1 a 30 de setembro", outubro.rotulo());
        assertFalse(de(2026, 11, "2026-11-01T02:00Z").parcial());
    }
}
