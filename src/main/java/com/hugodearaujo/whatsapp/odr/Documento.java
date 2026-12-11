package com.hugodearaujo.whatsapp.odr;

/** Estatuto ou regimento do condomínio (public.documentos), usado como contexto da IA. */
public record Documento(String titulo, String conteudo, String tipo) {
}
