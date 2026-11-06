package com.hugodearaujo.painel.dialogos;

import java.util.Map;
import java.util.regex.Pattern;

/**
 * "Apto 101", "Casa 3", "Unidade X" (como o bot chama as unidades), com o artigo certo para as
 * frases da linha do tempo ("o Apto 101", "a Casa 3").
 */
final class Rotulos {

    /** Nome que já diz o tipo ("Casa 3", "Lote 2", "Apto 101"): fica como está. */
    private static final Pattern JA_TEM_TIPO =
            Pattern.compile("^(casa|lote|apto?|apartamento|sala|loja|unidade|bloco)\\b.*", Pattern.CASE_INSENSITIVE);
    private static final Pattern FEMININO = Pattern.compile("^(casa|sala|loja|unidade)\\b.*", Pattern.CASE_INSENSITIVE);

    private final Map<String, String> tipos;

    Rotulos(Map<String, String> tipos) {
        this.tipos = tipos;
    }

    String de(String unidade) {
        if (unidade == null || unidade.isBlank()) {
            return null;
        }
        String u = unidade.trim();
        if (JA_TEM_TIPO.matcher(u).matches()) {
            return u;
        }
        String tipo = tipos.get(unidade);
        if ("Apartamento".equals(tipo)) {
            return "Apto " + u;
        }
        if ("Casa".equals(tipo)) {
            return "Casa " + u;
        }
        return "Unidade " + u;
    }

    /** "o Apto 101", "a Casa 3"; "um morador" quando não se sabe a unidade. */
    String comArtigo(String unidade) {
        String r = de(unidade);
        if (r == null) {
            return "um morador";
        }
        return (FEMININO.matcher(r).matches() ? "a " : "o ") + r;
    }

    static String maiuscula(String s) {
        return s.isEmpty() ? s : Character.toUpperCase(s.charAt(0)) + s.substring(1);
    }
}
