package com.hugodearaujo.whatsapp.bot;

import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

import org.springframework.stereotype.Component;

import com.hugodearaujo.whatsapp.odr.Telefones;

@Component
public class SessaoStore {

    private final Map<String, Sessao> sessoes = new ConcurrentHashMap<>();

    public Sessao de(String telefone) {
        return sessoes.computeIfAbsent(Telefones.canonico(telefone), k -> new Sessao());
    }

    /**
     * Para onde mandar mensagem a um telefone do cadastro: o wa_id que o WhatsApp já usou com
     * ele (pode vir sem o 9), ou o número do cadastro em E.164.
     */
    public String destinoPara(String telefoneCadastro) {
        if (telefoneCadastro == null || telefoneCadastro.isBlank()) {
            return null;
        }
        Sessao s = sessoes.get(Telefones.canonico(telefoneCadastro));
        return s != null && s.waId() != null ? s.waId() : Telefones.paraEnvio(telefoneCadastro);
    }
}
