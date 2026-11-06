package com.hugodearaujo.painel.publico;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.hugodearaujo.painel.comum.Telefones;

/** O que as telas precisam antes do login. */
@RestController
@RequestMapping("/api/publico")
public class PublicoController {

    public record Config(String suporteWhatsapp, String suporteWhatsappExibicao) {
    }

    private final Config config;

    public PublicoController(@Value("${painel.suporte-whatsapp}") String suporteWhatsapp) {
        String digitos = Telefones.digitos(suporteWhatsapp);
        String exibicao = Telefones.mascara(digitos);
        this.config = new Config(digitos, exibicao != null ? exibicao : suporteWhatsapp);
    }

    @GetMapping("/config")
    public Config config() {
        return config;
    }
}
