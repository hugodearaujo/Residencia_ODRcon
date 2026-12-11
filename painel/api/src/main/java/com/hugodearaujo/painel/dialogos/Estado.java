package com.hugodearaujo.painel.dialogos;

/** A situação de um diálogo (mesmos nomes do EstadoCaso do bot; calculada por EstadoSql.ESTADO). */
public enum Estado {
    AGUARDANDO_REQUERIDO_ACEITAR,
    AGUARDANDO_REQUERENTE_AVALIAR,
    AGUARDANDO_REQUERIDO_PROPOSTA,
    ENCERRADO_COM_ACORDO,
    ENCERRADO_SEM_ACORDO;

    public boolean encerrado() {
        return this == ENCERRADO_COM_ACORDO || this == ENCERRADO_SEM_ACORDO;
    }

    /** Vez do requerido (o vizinho reclamado ou, no diálogo com o síndico, o síndico). */
    public boolean vezDoRequerido() {
        return this == AGUARDANDO_REQUERIDO_ACEITAR || this == AGUARDANDO_REQUERIDO_PROPOSTA;
    }
}
