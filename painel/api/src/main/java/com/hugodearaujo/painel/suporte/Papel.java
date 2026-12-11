package com.hugodearaujo.painel.suporte;

/** Os dois lados de um chamado: o valor é o de painel.chamado_mensagens.autor_papel. */
public enum Papel {
    SINDICO("sindico"),
    ODRCON("odrcon");

    private final String valor;

    Papel(String valor) {
        this.valor = valor;
    }

    public String valor() {
        return valor;
    }
}
