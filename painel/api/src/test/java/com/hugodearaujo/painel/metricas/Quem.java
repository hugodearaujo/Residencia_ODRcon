package com.hugodearaujo.painel.metricas;

import java.util.List;
import java.util.UUID;

import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors;
import org.springframework.test.web.servlet.request.RequestPostProcessor;

import com.hugodearaujo.painel.auth.UsuarioLogado;

/** Sessões de teste com o mesmo principal e os mesmos papéis que o login da api-a cria. */
public final class Quem {

    /** Um usuário da equipe ODRCon que só existe no teste (sem perfil). */
    public static final UUID ODRCON = UUID.fromString("0dc0dc0d-0000-4000-8000-00000000a91b");

    private Quem() {
    }

    public static RequestPostProcessor sindico(UUID id) {
        return como(new UsuarioLogado(id, "Síndico de teste", "sindico@teste.invalid", "sindico"), "ROLE_SINDICO");
    }

    public static RequestPostProcessor odrcon() {
        return como(new UsuarioLogado(ODRCON, "Equipe de teste", "equipe@teste.invalid", "odrcon"), "ROLE_ODRCON");
    }

    private static RequestPostProcessor como(UsuarioLogado u, String papel) {
        return SecurityMockMvcRequestPostProcessors.authentication(
                UsernamePasswordAuthenticationToken.authenticated(u, null, List.of(new SimpleGrantedAuthority(papel))));
    }
}
