package com.hugodearaujo.whatsapp.odr;

/**
 * Normalização de telefones brasileiros. O WhatsApp entrega "from" às vezes sem o 9 do
 * celular (557988361716), enquanto o cadastro guarda "(79) 98836-1716" ou "79988361716".
 * A forma canônica é DDD + número sem o 9 extra, e é por ela que comparamos.
 */
public final class Telefones {

    private Telefones() {
    }

    public static String digitos(String telefone) {
        return telefone == null ? "" : telefone.replaceAll("\\D", "");
    }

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

    /** Últimos 8 dígitos: filtro barato no SQL antes da comparação canônica. */
    public static String final8(String telefone) {
        String d = digitos(telefone);
        return d.length() <= 8 ? d : d.substring(d.length() - 8);
    }

    /** Formato aceito pela Cloud API (E.164 sem "+") a partir do que está no cadastro. */
    public static String paraEnvio(String telefone) {
        String d = digitos(telefone);
        return d.startsWith("55") && d.length() >= 12 ? d : "55" + d;
    }
}
