package com.hugodearaujo.whatsapp.ia;

import java.util.Map;

/** Uma chamada ao modelo: prompt de sistema + mensagem do usuário -> texto. Os prompts ficam no {@link LlmMediador}. */
public interface ChatLlm {

    /**
     * @param temperatura usada só por provedores que aceitam (o Claude Haiku 5.5 não aceita e ignora)
     * @param esquemaJson se não for null, a resposta deve ser um JSON com este esquema (JSON Schema)
     * @throws RecusaDaIaException se o modelo recusar o pedido por segurança
     */
    String chat(String sistema, String usuario, int maxTokens, double temperatura, Map<String, Object> esquemaJson);
}
