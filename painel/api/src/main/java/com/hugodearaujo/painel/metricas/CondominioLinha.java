package com.hugodearaujo.painel.metricas;

import java.time.OffsetDateTime;
import java.util.List;
import java.util.UUID;

/** CondominioLinha do contrato (GET /api/odrcon/condominios). */
public record CondominioLinha(UUID id, String nome, String cidade, String uf, boolean demo, OffsetDateTime desde,
                              long unidades, long moradores, Double adesao,
                              long dialogos30d, Double por100Unidades30d, Double taxaAcordo90d,
                              long aguardandoSindico, long chamadosAbertos,
                              List<CarteiraRepo.Sindico> sindicos, OffsetDateTime ultimoAcessoSindico,
                              List<String> motivosAtencao) {
}
