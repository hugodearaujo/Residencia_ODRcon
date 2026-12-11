package com.hugodearaujo.whatsapp.odr;

public record Unidade(String nome, String tipo) {

    public String rotulo() {
        return Morador.rotulo(tipo, nome);
    }
}
