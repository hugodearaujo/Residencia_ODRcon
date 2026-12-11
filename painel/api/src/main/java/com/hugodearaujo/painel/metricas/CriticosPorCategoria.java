package com.hugodearaujo.painel.metricas;

import java.util.Collection;
import java.util.Comparator;
import java.util.List;
import java.util.Map;
import java.util.TreeMap;

/**
 * Casos críticos contados por categoria (crime, violencia, sexual, risco, discriminacao, recusado),
 * mais frequente primeiro. Só contagens: o motivo nunca sai do servidor.
 */
public record CriticosPorCategoria(long total, List<Categoria> porCategoria) {

    public record Categoria(String categoria, long total) {
    }

    static CriticosPorCategoria de(Collection<CarteiraRepo.Critico> criticos) {
        Map<String, Long> contagem = new TreeMap<>();
        criticos.forEach(c -> contagem.merge(c.categoria(), 1L, Long::sum));
        List<Categoria> categorias = contagem.entrySet().stream()
                .map(e -> new Categoria(e.getKey(), e.getValue()))
                .sorted(Comparator.comparingLong(Categoria::total).reversed().thenComparing(Categoria::categoria))
                .toList();
        return new CriticosPorCategoria(criticos.size(), categorias);
    }
}
