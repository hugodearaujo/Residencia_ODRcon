package com.hugodearaujo.whatsapp.bot;

import java.util.UUID;

/**
 * Estado de conversa de um número (em memória). O que importa de verdade — o caso — mora no
 * banco; aqui fica só o rascunho em andamento. Se o container reiniciar, os botões das
 * notificações continuam funcionando porque carregam o id do caso.
 */
public class Sessao {

    private String waId;
    private UUID residenciaAtiva;
    private Etapa etapa = Etapa.LIVRE;
    private String unidadeAlvo;
    private String textoOriginal;
    private String textoModerado;
    private UUID casoId;
    private boolean paraSindico;

    public void limpar() {
        etapa = Etapa.LIVRE;
        unidadeAlvo = null;
        textoOriginal = null;
        textoModerado = null;
        casoId = null;
        paraSindico = false;
    }

    public String waId() { return waId; }
    public void waId(String waId) { this.waId = waId; }
    public UUID residenciaAtiva() { return residenciaAtiva; }
    public void residenciaAtiva(UUID id) { this.residenciaAtiva = id; }
    public Etapa etapa() { return etapa; }
    public void etapa(Etapa etapa) { this.etapa = etapa; }
    public String unidadeAlvo() { return unidadeAlvo; }
    public void unidadeAlvo(String unidade) { this.unidadeAlvo = unidade; }
    public String textoOriginal() { return textoOriginal; }
    public void textoOriginal(String texto) { this.textoOriginal = texto; }
    public String textoModerado() { return textoModerado; }
    public void textoModerado(String texto) { this.textoModerado = texto; }
    public UUID casoId() { return casoId; }
    public void casoId(UUID id) { this.casoId = id; }
    public boolean paraSindico() { return paraSindico; }
    public void paraSindico(boolean sim) { this.paraSindico = sim; }
}
