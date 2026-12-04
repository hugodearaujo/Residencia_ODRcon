package com.hugodearaujo.painel.suporte;

import java.time.OffsetDateTime;
import java.util.List;
import java.util.UUID;

import com.hugodearaujo.painel.comum.CondominioResumo;

/** ChamadoDetalhe do contrato: os campos de ChamadoLinha mais quem abriu, resolução e mensagens. */
public record ChamadoDetalhe(UUID id, CondominioResumo condominio, String assunto, String categoria, String status,
                             OffsetDateTime abertoEm, OffsetDateTime atualizadoEm, String ultimaMensagemDe,
                             boolean naoLido, Integer semRespostaHaHoras,
                             Pessoa abertoPor, OffsetDateTime resolvidoEm, List<Mensagem> mensagens) {

    public record Pessoa(String nome, String email) {
    }

    public record Mensagem(UUID id, String autorPapel, String autorNome, String mensagem, OffsetDateTime em) {
    }

    static ChamadoDetalhe de(ChamadoLinha l, Pessoa abertoPor, OffsetDateTime resolvidoEm, List<Mensagem> mensagens) {
        return new ChamadoDetalhe(l.id(), l.condominio(), l.assunto(), l.categoria(), l.status(), l.abertoEm(),
                l.atualizadoEm(), l.ultimaMensagemDe(), l.naoLido(), l.semRespostaHaHoras(), abertoPor,
                resolvidoEm, mensagens);
    }
}
