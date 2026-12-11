package com.hugodearaujo.painel.predio;

import java.util.UUID;

import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RestController;

import com.hugodearaujo.painel.auth.UsuarioLogado;
import com.hugodearaujo.painel.comum.AcessoCondominio;
import com.hugodearaujo.painel.condominios.CondominioExiste;
import com.hugodearaujo.painel.predio.PredioService.Predio;

@RestController
public class PredioController {

    private final PredioService predio;
    private final AcessoCondominio acesso;
    private final CondominioExiste existe;

    public PredioController(PredioService predio, AcessoCondominio acesso, CondominioExiste existe) {
        this.predio = predio;
        this.acesso = acesso;
        this.existe = existe;
    }

    @GetMapping("/api/sindico/condominios/{cid}/predio")
    public Predio doSindico(@AuthenticationPrincipal UsuarioLogado eu, @PathVariable UUID cid) {
        acesso.exigirSindico(eu.id(), cid);
        return predio.predio(cid, eu.id());
    }

    @GetMapping("/api/odrcon/condominios/{id}/predio")
    public Predio daOdrcon(@PathVariable UUID id) {
        existe.exigir(id);
        return predio.predio(id, null);
    }
}
