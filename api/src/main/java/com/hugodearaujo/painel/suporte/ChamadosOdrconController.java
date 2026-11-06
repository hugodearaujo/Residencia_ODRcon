package com.hugodearaujo.painel.suporte;

import java.util.List;
import java.util.UUID;

import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import com.hugodearaujo.painel.auth.UsuarioLogado;

/** Suporte do lado da equipe da ODRCon: todos os chamados da carteira. */
@RestController
@RequestMapping("/api/odrcon/chamados")
public class ChamadosOdrconController {

    private final ChamadosService chamados;

    public ChamadosOdrconController(ChamadosService chamados) {
        this.chamados = chamados;
    }

    @GetMapping
    public List<ChamadoLinha> listar(@RequestParam(required = false) String status,
                                     @RequestParam(required = false) UUID condominioId) {
        return chamados.listarParaOdrcon(status, condominioId);
    }

    @GetMapping("/{id}")
    public ChamadoDetalhe ver(@PathVariable UUID id) {
        return chamados.verComoOdrcon(id);
    }

    @PostMapping("/{id}/mensagens")
    @ResponseStatus(HttpStatus.CREATED)
    public ChamadoDetalhe responder(@AuthenticationPrincipal UsuarioLogado eu, @PathVariable UUID id,
                                    @RequestBody(required = false) ChamadosService.NovaMensagem pedido) {
        return chamados.responderComoOdrcon(id, eu.id(), pedido);
    }

    @PatchMapping("/{id}")
    public ChamadoDetalhe mudarStatus(@AuthenticationPrincipal UsuarioLogado eu, @PathVariable UUID id,
                                      @RequestBody(required = false) ChamadosService.NovoStatus pedido) {
        return chamados.mudarStatus(id, eu.id(), pedido);
    }
}
