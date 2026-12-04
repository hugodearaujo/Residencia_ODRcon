package com.hugodearaujo.painel.metricas;

import java.util.List;
import java.util.Map;

/**
 * CondominioPainel do contrato (GET /api/odrcon/condominios/{id}). {@code estados} e
 * {@code criticos} contam todos os tempos; a série, os últimos 8 meses.
 */
public record CondominioPainel(CondominioLinha linha, List<PontoSerie> serie, Map<String, Long> estados,
                               Adesao adesao, CriticosPorCategoria criticos) {
}
