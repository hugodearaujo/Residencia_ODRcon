package com.hugodearaujo.painel.metricas;

/**
 * Adesão de um condomínio: unidades ativas, quantas têm morador cadastrado, moradores, quantos têm
 * telefone (falam com a SophIA pelo WhatsApp) e quantos já foram parte de um diálogo.
 */
public record Adesao(long unidades, long unidadesComMorador, long moradores, long moradoresComWhatsapp,
                     long moradoresQueUsaram) {

    static Adesao de(CarteiraRepo.Base b) {
        return new Adesao(b.unidades(), b.unidadesComMorador(), b.moradores(), b.moradoresComWhatsapp(),
                b.moradoresQueUsaram());
    }

    /** unidades com morador / unidades; null sem unidades. */
    public Double fracao() {
        return Fracao.de(unidadesComMorador, unidades);
    }
}
