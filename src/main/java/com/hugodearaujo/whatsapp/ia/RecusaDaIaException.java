package com.hugodearaujo.whatsapp.ia;

/** O modelo recusou o pedido por seus filtros de segurança (stop_reason "refusal"). */
public class RecusaDaIaException extends RuntimeException {

    private final String categoria;

    public RecusaDaIaException(String categoria) {
        super("IA recusou o pedido (categoria: " + categoria + ")");
        this.categoria = categoria;
    }

    public String categoria() {
        return categoria;
    }
}
