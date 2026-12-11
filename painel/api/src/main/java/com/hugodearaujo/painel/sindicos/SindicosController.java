package com.hugodearaujo.painel.sindicos;

import java.util.List;
import java.util.UUID;

import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import com.hugodearaujo.painel.auth.UsuarioLogado;

/** Síndicos, do lado da ODRCon. */
@RestController
@RequestMapping("/api/odrcon")
public class SindicosController {

    private final SindicosService sindicos;

    public SindicosController(SindicosService sindicos) {
        this.sindicos = sindicos;
    }

    @GetMapping("/sindicos")
    public List<SindicoLinha> listar(@RequestParam(required = false) UUID condominioId) {
        return sindicos.listar(condominioId);
    }

    @PostMapping("/sindicos")
    @ResponseStatus(HttpStatus.CREATED)
    public SindicosService.SindicoCriado criar(@AuthenticationPrincipal UsuarioLogado eu,
                                               @RequestBody(required = false) SindicosService.NovoSindico pedido) {
        return sindicos.criar(pedido, eu.id());
    }

    @PutMapping("/sindicos/{userId}")
    public SindicoLinha editar(@AuthenticationPrincipal UsuarioLogado eu, @PathVariable UUID userId,
                               @RequestBody(required = false) SindicosService.EdicaoSindico pedido) {
        return sindicos.editar(userId, pedido, eu.id());
    }

    @PostMapping("/sindicos/{userId}/senha")
    public SindicosService.SenhaNova novaSenha(@AuthenticationPrincipal UsuarioLogado eu, @PathVariable UUID userId) {
        return sindicos.novaSenha(userId, eu.id());
    }

    @PutMapping("/condominios/{id}/sindicos/{userId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void vincular(@AuthenticationPrincipal UsuarioLogado eu, @PathVariable UUID id, @PathVariable UUID userId) {
        sindicos.vincular(id, userId, eu.id());
    }

    @DeleteMapping("/condominios/{id}/sindicos/{userId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void desvincular(@AuthenticationPrincipal UsuarioLogado eu, @PathVariable UUID id,
                            @PathVariable UUID userId) {
        sindicos.desvincular(id, userId, eu.id());
    }
}
