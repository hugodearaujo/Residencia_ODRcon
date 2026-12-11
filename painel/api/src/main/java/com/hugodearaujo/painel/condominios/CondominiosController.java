package com.hugodearaujo.painel.condominios;

import java.util.UUID;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;

import com.hugodearaujo.painel.auth.UsuarioLogado;
import com.hugodearaujo.painel.comum.AcessoCondominio;
import com.hugodearaujo.painel.comum.ApiException;
import com.hugodearaujo.painel.condominios.CondominiosService.CondominioDados;
import com.hugodearaujo.painel.condominios.CondominiosService.Dados;
import com.hugodearaujo.painel.condominios.CondominiosService.GeradorUnidades;

/**
 * Dados do condomínio nas duas áreas (nome e CNPJ só a ODRCon altera) e o cadastro de condomínio
 * novo. A lista e o painel de condomínios da ODRCon são do pacote metricas.
 */
@RestController
public class CondominiosController {

    public record NovoCondominio(Dados dados, GeradorUnidades unidades) {
    }

    private final CondominiosService condominios;
    private final AcessoCondominio acesso;

    public CondominiosController(CondominiosService condominios, AcessoCondominio acesso) {
        this.condominios = condominios;
        this.acesso = acesso;
    }

    @GetMapping("/api/sindico/condominios/{cid}/dados")
    public CondominioDados dadosDoSindico(@AuthenticationPrincipal UsuarioLogado eu, @PathVariable UUID cid) {
        acesso.exigirSindico(eu.id(), cid);
        return condominios.dados(cid);
    }

    @PutMapping("/api/sindico/condominios/{cid}/dados")
    public CondominioDados salvarDoSindico(@AuthenticationPrincipal UsuarioLogado eu, @PathVariable UUID cid,
                                           @RequestBody Dados dados) {
        acesso.exigirSindico(eu.id(), cid);
        return condominios.salvar(cid, eu.id(), dados, false);
    }

    @GetMapping("/api/odrcon/condominios/{id}/dados")
    public CondominioDados dadosDaOdrcon(@PathVariable UUID id) {
        return condominios.dados(id);
    }

    @PutMapping("/api/odrcon/condominios/{id}/dados")
    public CondominioDados salvarDaOdrcon(@AuthenticationPrincipal UsuarioLogado eu, @PathVariable UUID id,
                                          @RequestBody Dados dados) {
        return condominios.salvar(id, eu.id(), dados, true);
    }

    @PostMapping("/api/odrcon/condominios")
    public ResponseEntity<CondominioDados> cadastrar(@AuthenticationPrincipal UsuarioLogado eu,
                                                     @RequestBody NovoCondominio pedido) {
        if (pedido == null || pedido.dados() == null) {
            throw ApiException.invalido("dados", "Informe os dados do condomínio.");
        }
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(condominios.cadastrar(eu.id(), pedido.dados(), pedido.unidades()));
    }
}
