package com.hugodearaujo.painel.comum;

import java.util.List;

/** Lista paginada do contrato: { itens, total, pagina, tamanho }. */
public record Pagina<T>(List<T> itens, long total, int pagina, int tamanho) {
}
