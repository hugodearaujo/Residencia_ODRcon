package com.hugodearaujo.whatsapp.ia;

import java.util.List;

import com.hugodearaujo.whatsapp.odr.Documento;

/**
 * A "SophIA". Hoje é um LLM local com os prompts das Edge Functions da ODRcom; quando eles
 * liberarem a IA deles por API, basta outra implementação desta interface.
 */
public interface Mediador {

    /** filter-complaint: reescreve reclamação (ou resposta) de forma neutra e respeitosa. */
    String reescrever(String texto, List<Documento> documentos);

    /** generate-proposal: meio-termo entre o que o requerente quer e o que o requerido propôs. */
    String proporSolucao(String descricao, List<String> historico, List<Documento> documentos);

    /** generate-agreement: termo de acordo. */
    String redigirTermo(DadosTermo dados, List<Documento> documentos);

    record DadosTermo(String titulo, String tipo, String dataAbertura, String descricao,
                      String requerente, String requerido, String condominio, String endereco,
                      String cnpj, boolean temResumo, String contexto) {
    }
}
