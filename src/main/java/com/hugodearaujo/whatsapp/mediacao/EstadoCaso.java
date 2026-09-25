package com.hugodearaujo.whatsapp.mediacao;

/** Em que ponto está um requerimento — derivado do banco com as mesmas regras do portal. */
public enum EstadoCaso {
    /** aberto, sem resposta do requerido: a vez é do requerido (Tela 7). */
    AGUARDANDO_REQUERIDO_ACEITAR,
    /** aberto, requerido respondeu, sem proposta: a vez é do requerente (Tela 10 / 13). */
    AGUARDANDO_REQUERENTE_AVALIAR,
    /** aberto, proposta da SophIA guardada em resumo_conversa: a vez é do requerido (Tela 15). */
    AGUARDANDO_REQUERIDO_PROPOSTA,
    ENCERRADO_COM_ACORDO,
    ENCERRADO_SEM_ACORDO
}
