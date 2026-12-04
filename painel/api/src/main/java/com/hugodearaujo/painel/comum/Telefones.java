package com.hugodearaujo.painel.comum;

/**
 * Telefones brasileiros. O painel grava na máscara do portal da ODRCon, "(79) 98836-1716"; o bot
 * do WhatsApp compara pela forma canônica (DDD + número sem o 9 extra), a mesma de
 * {@code odr/Telefones.java} do whatsapp-webhook, então quem é cadastrado aqui é reconhecido lá.
 */
public final class Telefones {

    public static final String MENSAGEM_INVALIDO = "Informe o telefone com DDD, por exemplo (79) 98836-1716.";

    private Telefones() {
    }

    public static String digitos(String telefone) {
        return telefone == null ? "" : telefone.replaceAll("\\D", "");
    }

    /**
     * DDD + número (10 ou 11 dígitos), aceitando máscara e o 55 do país; celular antigo sem o 9
     * ganha o 9. Devolve null se não for um telefone com DDD.
     */
    public static String nacional(String telefone) {
        String d = digitos(telefone);
        if (d.startsWith("55") && (d.length() == 12 || d.length() == 13)) {
            d = d.substring(2);
        }
        if (d.length() != 10 && d.length() != 11) {
            return null;
        }
        if (d.charAt(0) == '0' || d.charAt(1) == '0') {
            return null; // DDD vai de 11 a 99 e nenhum termina em 0
        }
        if (d.length() == 11) {
            return d.charAt(2) == '9' ? d : null; // 11 dígitos só se for celular (9 na frente)
        }
        char primeiro = d.charAt(2);
        if (primeiro >= '6') {
            return d.substring(0, 2) + "9" + d.substring(2); // celular escrito sem o 9
        }
        return primeiro >= '2' ? d : null; // fixo: começa de 2 a 5
    }

    /** "(79) 98836-1716" ou "(79) 3211-1234"; null se não for um telefone com DDD. */
    public static String mascara(String telefone) {
        String d = nacional(telefone);
        if (d == null) {
            return null;
        }
        String numero = d.substring(2);
        int corte = numero.length() - 4;
        return "(" + d.substring(0, 2) + ") " + numero.substring(0, corte) + "-" + numero.substring(corte);
    }

    /** Para exibir o que está gravado: a máscara quando dá para entender, senão o texto como está. */
    public static String exibir(String telefone) {
        if (telefone == null || telefone.isBlank()) {
            return null;
        }
        String m = mascara(telefone);
        return m != null ? m : telefone.trim();
    }

    /** Forma canônica do bot: sem 55 e sem o 9 extra do celular. É por ela que se compara. */
    public static String canonico(String telefone) {
        String d = digitos(telefone);
        if (d.startsWith("55") && d.length() >= 12) {
            d = d.substring(2);
        }
        if (d.length() == 11 && d.charAt(2) == '9') {
            d = d.substring(0, 2) + d.substring(3);
        }
        return d;
    }

    /**
     * Valida e põe na máscara; mas se o número não mudou em relação ao que já está gravado (mesmos
     * dígitos), devolve o gravado como está, mesmo fora do padrão (os dados de demonstração usam DDD 00).
     * Devolve null se o novo número for inválido.
     */
    public static String mascaraOuAtual(String novo, String atual) {
        if (atual != null && !digitos(atual).isEmpty() && digitos(atual).equals(digitos(novo))) {
            return atual;
        }
        return mascara(novo);
    }

    public static boolean mesmo(String a, String b) {
        String ca = canonico(a);
        return !ca.isEmpty() && ca.equals(canonico(b));
    }
}
