package com.hugodearaujo.painel.sindicos;

import java.security.SecureRandom;

/**
 * Senha temporária de 12 caracteres sem os que se confundem ao ditar ou copiar (0/O, 1/l/I), com
 * pelo menos uma maiúscula, uma minúscula e um dígito.
 */
final class SenhaTemporaria {

    static final int TAMANHO = 12;
    static final String MAIUSCULAS = "ABCDEFGHJKLMNPQRSTUVWXYZ";
    static final String MINUSCULAS = "abcdefghijkmnpqrstuvwxyz";
    static final String DIGITOS = "23456789";
    static final String TODOS = MAIUSCULAS + MINUSCULAS + DIGITOS;

    private static final SecureRandom SORTEIO = new SecureRandom();

    private SenhaTemporaria() {
    }

    static String gerar() {
        char[] senha = new char[TAMANHO];
        senha[0] = sorteia(MAIUSCULAS);
        senha[1] = sorteia(MINUSCULAS);
        senha[2] = sorteia(DIGITOS);
        for (int i = 3; i < TAMANHO; i++) {
            senha[i] = sorteia(TODOS);
        }
        for (int i = TAMANHO - 1; i > 0; i--) {
            int j = SORTEIO.nextInt(i + 1);
            char t = senha[i];
            senha[i] = senha[j];
            senha[j] = t;
        }
        return new String(senha);
    }

    private static char sorteia(String de) {
        return de.charAt(SORTEIO.nextInt(de.length()));
    }
}
