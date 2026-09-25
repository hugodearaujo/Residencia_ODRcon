package com.hugodearaujo.whatsapp.odr;

import java.util.UUID;

/** Uma residência de um usuário: é a "persona" com que alguém fala com o bot. */
public record Morador(UUID residenciaId, UUID userId, String nome, String telefone,
                      UUID condominioId, String condominioNome, String unidade, String tipoUnidade) {

    /** "Apto 101", "Casa 3" ou "Unidade X". */
    public String rotulo() {
        return rotulo(tipoUnidade, unidade);
    }

    public String primeiroNome() {
        return nome == null || nome.isBlank() ? "" : nome.trim().split("\\s+")[0];
    }

    public static String rotulo(String tipo, String unidade) {
        if ("Apartamento".equals(tipo)) {
            return "Apto " + unidade;
        }
        if ("Casa".equals(tipo)) {
            return "Casa " + unidade;
        }
        return "Unidade " + unidade;
    }
}
