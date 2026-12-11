package com.hugodearaujo.whatsapp.bot;

import java.util.List;

import com.hugodearaujo.whatsapp.odr.Morador;

/** Tudo que um handler precisa: a mensagem, a sessão do número e as residências dele. */
public record Contexto(IncomingMessage msg, Sessao sessao, List<Morador> moradores) {

    /** Para onde responder (o wa_id exatamente como o WhatsApp mandou). */
    public String para() {
        return msg.from();
    }

    public String opcao() {
        return msg.opcaoId() == null ? "" : msg.opcaoId();
    }

    /** Residência com que o número está falando agora; null se ainda não escolheu. */
    public Morador ativo() {
        if (moradores.size() == 1) {
            sessao.residenciaAtiva(moradores.getFirst().residenciaId());
            return moradores.getFirst();
        }
        return moradores.stream()
                .filter(m -> m.residenciaId().equals(sessao.residenciaAtiva()))
                .findFirst().orElse(null);
    }

    public void ativar(Morador m) {
        if (!m.residenciaId().equals(sessao.residenciaAtiva())) {
            sessao.limpar();
        }
        sessao.residenciaAtiva(m.residenciaId());
    }
}
