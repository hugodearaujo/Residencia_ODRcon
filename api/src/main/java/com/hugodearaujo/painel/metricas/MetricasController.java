package com.hugodearaujo.painel.metricas;

import java.util.List;
import java.util.UUID;

import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.hugodearaujo.painel.auth.UsuarioLogado;
import com.hugodearaujo.painel.comum.AcessoCondominio;

/**
 * Números: o resumo do síndico, a visão geral da ODRCon e as linhas/painéis de condomínio.
 * As rotas de /dados, /predio, /regras e /unidades dos condomínios ficam no pacote condominios.
 */
@RestController
public class MetricasController {

    private final ResumoSindicoService resumos;
    private final CarteiraService carteira;
    private final AcessoCondominio acesso;

    public MetricasController(ResumoSindicoService resumos, CarteiraService carteira, AcessoCondominio acesso) {
        this.resumos = resumos;
        this.carteira = carteira;
        this.acesso = acesso;
    }

    @GetMapping("/api/sindico/condominios/{cid}/resumo")
    public ResumoSindico resumo(@AuthenticationPrincipal UsuarioLogado eu, @PathVariable UUID cid,
                                @RequestParam(required = false) String mes) {
        acesso.exigirSindico(eu.id(), cid);
        return resumos.resumo(cid, eu.id(), Tempo.mesDoParametro(mes));
    }

    @GetMapping("/api/odrcon/visao-geral")
    public VisaoGeral visaoGeral(@RequestParam(defaultValue = "30") int dias) {
        return carteira.visaoGeral(dias);
    }

    @GetMapping("/api/odrcon/condominios")
    public List<CondominioLinha> condominios() {
        return carteira.linhas();
    }

    @GetMapping("/api/odrcon/condominios/{id}")
    public CondominioPainel condominio(@PathVariable UUID id) {
        return carteira.painel(id);
    }
}
