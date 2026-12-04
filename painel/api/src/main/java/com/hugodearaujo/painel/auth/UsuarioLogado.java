package com.hugodearaujo.painel.auth;

import java.io.Serializable;
import java.util.UUID;

/**
 * Quem está logado e em qual área ("sindico" ou "odrcon"). É o principal da sessão:
 * nos controllers, use {@code @AuthenticationPrincipal UsuarioLogado eu}.
 */
public record UsuarioLogado(UUID id, String nome, String email, String area) implements Serializable {

    public boolean sindico() {
        return "sindico".equals(area);
    }

    public boolean odrcon() {
        return "odrcon".equals(area);
    }
}
