package com.hugodearaujo.whatsapp.ia;

import java.util.List;

import com.hugodearaujo.whatsapp.odr.Documento;

/**
 * A "SophIA". Hoje é um LLM local com os prompts das Edge Functions da ODRcom; quando eles
 * liberarem a IA deles por API, basta outra implementação desta interface.
 */
public interface Mediador {

    /**
     * Detector de casos críticos (não existe no portal): crimes, violência, nudez/assédio, risco à vida
     * ou discriminação não podem ser mediados entre vizinhos, e a conversa para ali.
     */
    Avaliacao avaliarGravidade(String texto);

    record Avaliacao(boolean critico, String categoria, String motivo) {
        public static final Avaliacao COMUM = new Avaliacao(false, "nenhuma", "");
    }

    /**
     * Reescreve a reclamação de forma neutra e respeitosa, na voz de quem reclama, falando com o
     * vizinho ou com o síndico. O portal usa o prompt do filter-complaint, que devolve um ofício
     * impessoal e completa a reclamação com detalhes das normas; por isso tem prompt próprio.
     */
    String reescrever(String texto, boolean paraSindico, List<Documento> documentos);

    /**
     * Reescreve a resposta de quem recebeu a reclamação. O portal usa o mesmo prompt da reclamação
     * aqui, e o modelo acaba transformando a resposta em outro pedido ("posso pensar em abaixar o
     * volume" virava "solicito que reduza o volume"); por isso tem prompt próprio, com a reclamação
     * como contexto. {@code doSindico}: quem responde é o síndico (caso direcionado a ele), não um vizinho.
     */
    String reescreverResposta(String reclamacao, String resposta, boolean doSindico);

    /** generate-proposal: meio-termo entre o que o requerente quer e o que o requerido propôs. */
    String proporSolucao(String descricao, List<String> historico, List<Documento> documentos);

    /** generate-agreement: termo de acordo. */
    String redigirTermo(DadosTermo dados, List<Documento> documentos);

    /** generate-summary: resumo executivo da mediação, levado ao síndico quando não houve acordo. */
    String resumirParaSindico(DadosResumo dados, List<Documento> documentos);

    record DadosResumo(String titulo, String tipo, String data, String requerente, String requerido,
                       String condominio, String conversas) {
    }

    record DadosTermo(String titulo, String tipo, String dataAbertura, String descricao,
                      String requerente, String requerido, String condominio, String endereco,
                      String cnpj, boolean temResumo, String contexto) {
    }
}
