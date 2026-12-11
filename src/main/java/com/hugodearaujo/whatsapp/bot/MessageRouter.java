package com.hugodearaujo.whatsapp.bot;

import java.util.Collections;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.concurrent.CompletableFuture;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.ExecutorService;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Component;

import com.hugodearaujo.whatsapp.client.WhatsappClient;
import com.hugodearaujo.whatsapp.odr.Morador;
import com.hugodearaujo.whatsapp.odr.OdrRepository;
import com.hugodearaujo.whatsapp.odr.Telefones;

/**
 * Entrada de toda mensagem recebida:
 * 1. descarta reenvios da Meta (mesmo wamid);
 * 2. enfileira por número — mensagens de um mesmo telefone são tratadas em ordem, uma de cada vez,
 *    em virtual threads, e o webhook devolve 200 sem esperar (a IA leva segundos);
 * 3. número fora do cadastro da ODRcom: silêncio total (nem "lida");
 * 4. marca como lida + "digitando..." e entrega ao primeiro handler que aceitar.
 */
@Component
public class MessageRouter {

    private static final Logger log = LoggerFactory.getLogger(MessageRouter.class);

    private final List<MessageHandler> handlers;
    private final WhatsappClient client;
    private final OdrRepository odr;
    private final SessaoStore sessoes;
    private final ExecutorService executor;

    private final Map<String, CompletableFuture<Void>> filas = new ConcurrentHashMap<>();
    private final Set<String> vistas = Collections.synchronizedSet(Collections.newSetFromMap(
            new LinkedHashMap<>() {
                @Override
                protected boolean removeEldestEntry(Map.Entry<String, Boolean> mais) {
                    return size() > 5000;
                }
            }));

    public MessageRouter(List<MessageHandler> handlers, WhatsappClient client, OdrRepository odr,
                         SessaoStore sessoes, ExecutorService botExecutor) {
        this.handlers = handlers;
        this.client = client;
        this.odr = odr;
        this.sessoes = sessoes;
        this.executor = botExecutor;
    }

    public void rotear(IncomingMessage mensagem) {
        if (!vistas.add(mensagem.id())) {
            log.info("Mensagem {} repetida (reenvio da Meta), ignorada", mensagem.id());
            return;
        }
        filas.compute(Telefones.canonico(mensagem.from()), (numero, anterior) ->
                (anterior == null ? CompletableFuture.<Void>completedFuture(null) : anterior)
                        .thenRunAsync(() -> processar(mensagem), executor)
                        // A fila do número continua andando, mas o erro não some: vai para o log.
                        .exceptionally(e -> {
                            log.error("Falha inesperada na mensagem {} de {}", mensagem.id(), mensagem.from(), e);
                            return null;
                        }));
    }

    private void processar(IncomingMessage mensagem) {
        long inicio = System.currentTimeMillis();
        List<Morador> moradores;
        try {
            moradores = odr.moradoresPorTelefone(mensagem.from());
        } catch (Exception e) {
            log.error("Banco indisponível, mensagem {} não processada", mensagem.id(), e);
            return;
        }
        if (moradores.isEmpty()) {
            log.info("Número {} não está no cadastro da ODRcom, mensagem ignorada", mensagem.from());
            return;
        }

        // Daqui em diante o número é do cadastro: qualquer erro (inclusive na escolha do handler)
        // vira log e uma resposta, nunca silêncio.
        String nomeHandler = "nenhum handler";
        try {
            Sessao sessao = sessoes.de(mensagem.from());
            sessao.waId(mensagem.from());
            Contexto ctx = new Contexto(mensagem, sessao, moradores);
            MessageHandler handler = handlers.stream().filter(h -> h.aceita(ctx)).findFirst().orElseThrow();
            nomeHandler = handler.getClass().getSimpleName();
            log.info("Mensagem {} de {} (tipo={}, etapa={}) -> {}", mensagem.id(), mensagem.from(), mensagem.tipo(),
                    sessao.etapa(), nomeHandler);
            client.marcarLidaEDigitando(mensagem.id());
            handler.tratar(ctx);
        } catch (Exception | LinkageError e) {
            log.error("{} falhou na mensagem {}", nomeHandler, mensagem.id(), e);
            client.texto(mensagem.from(), "Desculpe, tive um problema aqui. 😕 Pode tentar de novo em instantes? "
                    + "Se quiser recomeçar, mande *menu*.");
        }
        log.info("Mensagem {} processada em {} ms", mensagem.id(), System.currentTimeMillis() - inicio);
    }
}
