package com.hugodearaujo.painel.suporte;

import java.util.List;
import java.util.UUID;

import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import com.hugodearaujo.painel.auth.UsuarioLogado;
import com.hugodearaujo.painel.comum.AcessoCondominio;

/** Suporte do lado do síndico: chamados do condomínio {cid}. */
@RestController
@RequestMapping("/api/sindico/condominios/{cid}/chamados")
public class ChamadosSindicoController {

    private final ChamadosService chamados;
    private final AcessoCondominio acesso;

    public ChamadosSindicoController(ChamadosService chamados, AcessoCondominio acesso) {
        this.chamados = chamados;
        this.acesso = acesso;
    }

    @GetMapping
    public List<ChamadoLinha> listar(@AuthenticationPrincipal UsuarioLogado eu, @PathVariable UUID cid) {
        acesso.exigirSindico(eu.id(), cid);
        return chamados.listarDoCondominio(cid);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public ChamadoDetalhe abrir(@AuthenticationPrincipal UsuarioLogado eu, @PathVariable UUID cid,
                                @RequestBody(required = false) ChamadosService.NovoChamado pedido) {
        acesso.exigirSindico(eu.id(), cid);
        return chamados.abrir(cid, eu.id(), pedido);
    }

    @GetMapping("/{id}")
    public ChamadoDetalhe ver(@AuthenticationPrincipal UsuarioLogado eu, @PathVariable UUID cid, @PathVariable UUID id) {
        acesso.exigirSindico(eu.id(), cid);
        return chamados.verComoSindico(cid, id);
    }

    @PostMapping("/{id}/mensagens")
    @ResponseStatus(HttpStatus.CREATED)
    public ChamadoDetalhe responder(@AuthenticationPrincipal UsuarioLogado eu, @PathVariable UUID cid,
                                    @PathVariable UUID id,
                                    @RequestBody(required = false) ChamadosService.NovaMensagem pedido) {
        acesso.exigirSindico(eu.id(), cid);
        return chamados.responderComoSindico(cid, id, eu.id(), pedido);
    }
}
