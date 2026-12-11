package com.hugodearaujo.whatsapp.mediacao;

import static com.hugodearaujo.whatsapp.mediacao.Textos.citacao;

import java.time.ZoneId;
import java.util.ArrayList;
import java.util.Objects;
import java.util.Set;
import java.time.format.DateTimeFormatter;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;
import java.util.concurrent.CompletableFuture;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.TimeUnit;
import java.util.function.Supplier;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;

import com.hugodearaujo.whatsapp.bot.Contexto;
import com.hugodearaujo.whatsapp.bot.Etapa;
import com.hugodearaujo.whatsapp.bot.SessaoStore;
import com.hugodearaujo.whatsapp.client.WhatsappClient;
import com.hugodearaujo.whatsapp.client.WhatsappClient.Botao;
import com.hugodearaujo.whatsapp.client.WhatsappClient.Opcao;
import com.hugodearaujo.whatsapp.ia.Mediador;
import com.hugodearaujo.whatsapp.ia.RecusaDaIaException;
import com.hugodearaujo.whatsapp.odr.ConversaCaso;
import com.hugodearaujo.whatsapp.odr.Morador;
import com.hugodearaujo.whatsapp.odr.OdrRepository;
import com.hugodearaujo.whatsapp.odr.Requerimento;

/**
 * As regras da mediação: cada método é uma tela do portal da ODRcom, com a mesma escrita no
 * banco e o aviso à outra parte pelo WhatsApp. Botões de caso carregam "C|AÇÃO|id do caso".
 */
@Service
public class MediacaoService {

    private static final Logger log = LoggerFactory.getLogger(MediacaoService.class);
    private static final ZoneId BRASIL = ZoneId.of("America/Sao_Paulo");
    private static final DateTimeFormatter DIA = DateTimeFormatter.ofPattern("dd/MM");

    private final OdrRepository odr;
    private final Mediador ia;
    private final WhatsappClient wa;
    private final SessaoStore sessoes;
    private final ExecutorService executor;

    /** Tela [13]: proposta mostrada ao requerente e ainda não respondida (o portal só grava no "Sim"). */
    private final Map<UUID, String> propostasPendentes = new ConcurrentHashMap<>();
    /** Última proposta recusada de cada caso, para o resumo levado ao síndico. */
    private final Map<UUID, String> propostasRecusadas = new ConcurrentHashMap<>();
    /** Casos já levados ao síndico (evita dois toques criarem dois casos). */
    private final Set<UUID> levadosAoSindico = ConcurrentHashMap.newKeySet();

    public MediacaoService(OdrRepository odr, Mediador ia, WhatsappClient wa, SessaoStore sessoes,
                           ExecutorService botExecutor) {
        this.odr = odr;
        this.ia = ia;
        this.wa = wa;
        this.sessoes = sessoes;
        this.executor = botExecutor;
    }

    // ================= estado =================

    public EstadoCaso estado(Requerimento r) {
        return estado(r, odr.conversas(r.id()));
    }

    /** Mesmas condições que o RequerimentoView usa para decidir qual tela mostrar. */
    public EstadoCaso estado(Requerimento r, List<ConversaCaso> conversas) {
        if ("encerrado".equals(r.status())) {
            boolean acordo = r.documentoFinal() != null || r.requerenteConcordouEm() != null
                    || r.resumoConversa() != null;
            return acordo ? EstadoCaso.ENCERRADO_COM_ACORDO : EstadoCaso.ENCERRADO_SEM_ACORDO;
        }
        boolean requeridoRespondeu = conversas.stream()
                .anyMatch(c -> !c.userId().equals(r.requerenteId()) && "usuario".equals(c.tipo()));
        if (!requeridoRespondeu) {
            return EstadoCaso.AGUARDANDO_REQUERIDO_ACEITAR;
        }
        return r.resumoConversa() != null ? EstadoCaso.AGUARDANDO_REQUERIDO_PROPOSTA
                : EstadoCaso.AGUARDANDO_REQUERENTE_AVALIAR;
    }

    public boolean ehRequerente(Morador m, Requerimento r) {
        return m.userId().equals(r.requerenteId()) && m.condominioId().equals(r.condominioId());
    }

    public boolean ehRequerido(Morador m, Requerimento r) {
        return m.condominioId().equals(r.condominioId())
                && (m.userId().equals(r.requeridoId())
                    || (r.unidadeRequerida() != null && r.unidadeRequerida().equals(m.unidade())));
    }

    public boolean vezDe(Morador m, Requerimento r, EstadoCaso e) {
        return switch (e) {
            case AGUARDANDO_REQUERIDO_ACEITAR, AGUARDANDO_REQUERIDO_PROPOSTA -> ehRequerido(m, r);
            case AGUARDANDO_REQUERENTE_AVALIAR -> ehRequerente(m, r);
            default -> false;
        };
    }

    // ================= Bloco A: requerente abre o diálogo =================

    /** Tela [5]-Sim: grava o requerimento e chama o vizinho — ou o síndico, se unidade == null (Tela [7]). */
    public void abrir(Contexto ctx, Morador requerente, String unidade, String descricao) {
        UUID id;
        if (unidade == null) {
            UUID sindico = odr.sindicoDe(requerente.condominioId())
                    .orElseThrow(() -> new IllegalStateException("condomínio sem síndico"));
            id = odr.criarRequerimentoComSindico(requerente, sindico, descricao);
            wa.texto(ctx.para(), Textos.CONFIRMACAO_FINAL_SINDICO);
        } else {
            id = odr.criarRequerimento(requerente, unidade, descricao);
            wa.texto(ctx.para(), Textos.CONFIRMACAO_FINAL);
        }
        log.info("Requerimento {} aberto por {} com {}", id, requerente.rotulo(), unidade == null ? "o síndico" : unidade);
        chamarRequerido(ctx.para(), odr.requerimento(id).orElseThrow());
    }

    /** O condomínio tem síndico e não é o próprio morador: dá para oferecer a opção [2]. */
    public boolean sindicoDisponivel(Morador m) {
        return odr.sindicoDe(m.condominioId()).filter(s -> !s.equals(m.userId())).isPresent();
    }

    private void chamarRequerido(String paraRequerente, Requerimento r) {
        Optional<Morador> requerido = requerido(r);
        if (requerido.isEmpty() || destino(requerido.get()) == null) {
            wa.texto(paraRequerente, "ℹ️ O " + rotuloUnidade(r) + " ainda não tem WhatsApp cadastrado na ODRCon. "
                    + "Ele verá sua mensagem pelo portal.");
            return;
        }
        apresentar(r, requerido.get());
    }

    // ================= Bloco B: requerido =================

    /** Tela [7]-Sim: antes de ver a reclamação, o requerido aceita o termo de uso. */
    public void requeridoAceita(Contexto ctx, Requerimento r, Morador requerido) {
        if (estado(r) != EstadoCaso.AGUARDANDO_REQUERIDO_ACEITAR) {
            estadoMudou(ctx, r, requerido);
            return;
        }
        if (casoComSindico(r)) {
            // O termo de uso é dos moradores (fala em levar ao síndico): o síndico vai direto à situação.
            requeridoAceitaTermo(ctx, r, requerido);
            return;
        }
        String id = r.id().toString();
        wa.botoes(ctx.para(), cabecalho(requerido, r) + Textos.TERMO, List.of(
                new Botao("C|TERMO_OK|" + id, "Aceito"), new Botao("C|TERMO_NAO|" + id, "Não aceito")));
    }

    /** Termo aceito: mostra a reclamação e pede a proposta de solução. */
    public void requeridoAceitaTermo(Contexto ctx, Requerimento r, Morador requerido) {
        if (estado(r) != EstadoCaso.AGUARDANDO_REQUERIDO_ACEITAR) {
            estadoMudou(ctx, r, requerido);
            return;
        }
        String quem = requerente(r).map(Morador::rotulo).orElse("seu vizinho");
        String abertura = casoComSindico(r)
                ? "O morador do *" + quem + "* trouxe a seguinte situação ao síndico:"
                : "Seu vizinho do *" + quem + "* enviou a seguinte mensagem:";
        wa.texto(ctx.para(), cabecalho(requerido, r) + abertura + "\n\n" + citacao(r.descricao()) + "\n\n"
                + Textos.COMO_RESOLVER);
        ctx.sessao().casoId(r.id());
        ctx.sessao().etapa(Etapa.ESCREVENDO_RESPOSTA);
    }

    /** Tela [7]-Não: encerra sem acordo e avisa o requerente. */
    public void requeridoRecusa(Contexto ctx, Requerimento r, Morador requerido) {
        if (estado(r) != EstadoCaso.AGUARDANDO_REQUERIDO_ACEITAR) {
            estadoMudou(ctx, r, requerido);
            return;
        }
        odr.encerrarSemAcordo(r.id(), requerido.userId(), false);
        if (casoComSindico(r)) {
            wa.texto(ctx.para(), cabecalho(requerido, r) + Textos.SINDICO_NAO_RESPONDE);
            requerente(r).ifPresent(a -> enviar(a, r, Textos.SINDICO_RECUSOU));
            return;
        }
        wa.texto(ctx.para(), cabecalho(requerido, r) + Textos.SAIDA);
        requerente(r).ifPresent(a -> {
            enviar(a, r, "O vizinho preferiu não dialogar desta vez.\n\n" + Textos.SEM_ACORDO);
            oferecerSindico(r, a);
        });
    }

    /** Resposta do requerido confirmada: vira a 1ª conversa e vai para o requerente avaliar (Tela [10]). */
    public void registrarResposta(Contexto ctx, UUID casoId, Morador requerido, String resposta) {
        Requerimento r = odr.requerimento(casoId).orElseThrow();
        if (estado(r) != EstadoCaso.AGUARDANDO_REQUERIDO_ACEITAR || !ehRequerido(requerido, r)) {
            estadoMudou(ctx, r, requerido);
            return;
        }
        odr.inserirResposta(casoId, requerido.userId(), resposta);
        wa.texto(ctx.para(), Textos.CONFIRMACAO_RESPOSTA);
        requerente(r).ifPresent(a -> apresentar(r, a));
    }

    // ================= Bloco C: requerente avalia a resposta =================

    /** Tela [10]-Sim: consenso direto. */
    public void satisfeito(Contexto ctx, Requerimento r, Morador requerente) {
        if (estado(r) != EstadoCaso.AGUARDANDO_REQUERENTE_AVALIAR) {
            estadoMudou(ctx, r, requerente);
            return;
        }
        odr.requerenteSatisfeito(r.id(), requerente.userId());
        propostasPendentes.remove(r.id());
        wa.texto(ctx.para(), cabecalho(requerente, r) + Textos.SUCESSO_REQUERENTE);
        requerido(r).ifPresent(b -> enviar(b, r, casoComSindico(r)
                ? Textos.SUCESSO_SINDICO.formatted(unidadeDoRequerente(r)) : Textos.SUCESSO_REQUERIDO));
        gerarTermoEmSegundoPlano(r.id());
    }

    /** Tela [10]-Não: a SophIA gera uma proposta de meio-termo (Tela [13]). */
    public void insatisfeito(Contexto ctx, Requerimento r, Morador requerente) {
        if (estado(r) != EstadoCaso.AGUARDANDO_REQUERENTE_AVALIAR) {
            estadoMudou(ctx, r, requerente);
            return;
        }
        List<String> historico = odr.conversas(r.id()).stream()
                .map(c -> "[" + c.tipo() + "]: " + c.mensagem()).toList();
        String proposta;
        try {
            proposta = ia.proporSolucao(r.descricao(), historico, odr.documentos(r.condominioId()));
        } catch (Exception e) {
            log.error("IA falhou ao gerar proposta do caso {}", r.id(), e);
            wa.texto(ctx.para(), "Não consegui preparar a proposta agora. 😕 Toque em *Não* de novo em instantes.");
            return;
        }
        propostasPendentes.put(r.id(), proposta);
        apresentar(r, requerente);
    }

    // ================= Bloco D: proposta da SophIA =================

    /** Tela [13]: requerente concorda (vai para o requerido, Tela [15]) ou não (encerra). */
    public void propostaPeloRequerente(Contexto ctx, Requerimento r, Morador requerente, boolean concorda) {
        if (estado(r) != EstadoCaso.AGUARDANDO_REQUERENTE_AVALIAR) {
            estadoMudou(ctx, r, requerente);
            return;
        }
        String proposta = propostasPendentes.remove(r.id());
        if (!concorda) {
            if (proposta != null) {
                propostasRecusadas.put(r.id(), proposta);
            }
            odr.encerrarSemAcordo(r.id(), requerente.userId(), false);
            wa.texto(ctx.para(), cabecalho(requerente, r) + Textos.SEM_ACORDO);
            requerido(r).ifPresent(b -> enviar(b, r, casoComSindico(r)
                    ? Textos.SINDICO_SEM_ACORDO.formatted(unidadeDoRequerente(r)) : Textos.SEM_ACORDO));
            oferecerSindico(r, requerente);
            return;
        }
        if (proposta == null) {
            // proposta se perdeu (ex.: reinício): gera outra e mostra de novo
            insatisfeito(ctx, r, requerente);
            return;
        }
        odr.salvarProposta(r.id(), requerente.userId(), proposta);
        wa.texto(ctx.para(), cabecalho(requerente, r) + (casoComSindico(r) ? Textos.AGUARDANDO_SINDICO : Textos.AGUARDANDO));
        Requerimento atualizado = odr.requerimento(r.id()).orElseThrow();
        requerido(atualizado).ifPresent(b -> apresentar(atualizado, b));
    }

    /** Tela [15]: requerido aceita (acordo, Telas [16]/[17]) ou recusa (Telas [98]/[99]). */
    public void propostaPeloRequerido(Contexto ctx, Requerimento r, Morador requerido, boolean aceita) {
        if (estado(r) != EstadoCaso.AGUARDANDO_REQUERIDO_PROPOSTA) {
            estadoMudou(ctx, r, requerido);
            return;
        }
        boolean sindico = casoComSindico(r);
        if (aceita) {
            odr.concordarComProposta(r.id(), requerido.userId());
            wa.texto(ctx.para(), cabecalho(requerido, r)
                    + (sindico ? Textos.PROPOSTA_SUCESSO_SINDICO : Textos.PROPOSTA_SUCESSO_REQUERIDO));
            requerente(r).ifPresent(a -> enviar(a, r,
                    sindico ? Textos.PROPOSTA_SUCESSO_REQUERENTE_SINDICO : Textos.PROPOSTA_SUCESSO_REQUERENTE));
            gerarTermoEmSegundoPlano(r.id());
        } else {
            if (r.resumoConversa() != null) {
                propostasRecusadas.put(r.id(), r.resumoConversa());
            }
            odr.encerrarSemAcordo(r.id(), requerido.userId(), true);
            wa.texto(ctx.para(), cabecalho(requerido, r)
                    + (sindico ? Textos.SINDICO_SEM_ACORDO.formatted(unidadeDoRequerente(r)) : Textos.SEM_ACORDO));
            requerente(r).ifPresent(a -> {
                enviar(a, r, (sindico ? Textos.SINDICO_NAO_ACEITOU_PROPOSTA : "Seu vizinho não aceitou a proposta da SophIA.")
                        + "\n\n" + Textos.SEM_ACORDO);
                oferecerSindico(r, a);
            });
        }
    }

    // ================= Detector de casos críticos (não existe no portal) =================

    /** Texto reescrito pela IA e a avaliação de gravidade do original. */
    public record Moderacao(String texto, Mediador.Avaliacao gravidade) {
        public boolean critico() {
            return gravidade.critico();
        }
    }

    /**
     * Reescreve o texto e, em paralelo, pergunta à IA se o caso é grave demais para mediação — a
     * checagem não atrasa a resposta. Se a checagem falhar, segue como caso comum (e fica no log).
     */
    public Moderacao moderar(String original, Supplier<String> reescrever) {
        CompletableFuture<Mediador.Avaliacao> gravidade =
                CompletableFuture.supplyAsync(() -> ia.avaliarGravidade(original), executor);
        String texto;
        try {
            texto = reescrever.get();
        } catch (RecusaDaIaException e) {
            // se os filtros de segurança do modelo barram até a reescrita, o caso é grave
            log.warn("IA recusou reescrever o texto ({}), tratando como caso crítico", e.categoria());
            return new Moderacao(null, new Mediador.Avaliacao(true, "recusado",
                    "a IA se recusou a reescrever o texto (" + e.categoria() + ")"));
        }
        Mediador.Avaliacao avaliacao;
        try {
            avaliacao = gravidade.get(60, TimeUnit.SECONDS);
        } catch (Exception e) {
            log.warn("Avaliação de gravidade falhou, seguindo como caso comum", e);
            avaliacao = Mediador.Avaliacao.COMUM;
        }
        if (avaliacao.critico()) {
            log.warn("Caso crítico detectado ({}): {}", avaliacao.categoria(), avaliacao.motivo());
        }
        return new Moderacao(texto, avaliacao);
    }

    /** Reclamação grave: nada é gravado como caso nem enviado ao vizinho. */
    public void criticoNaReclamacao(Contexto ctx, Morador requerente, Mediador.Avaliacao a) {
        registrarCritico(requerente.userId(), "Reclamação de " + requerente.rotulo() + " bloqueada", a);
        wa.texto(ctx.para(), Textos.CRITICO_RECLAMACAO);
    }

    /** Resposta grave: o diálogo é encerrado sem acordo e a resposta não é repassada. */
    public void criticoNaResposta(Contexto ctx, UUID casoId, Morador requerido, Mediador.Avaliacao a) {
        Requerimento r = odr.requerimento(casoId).orElseThrow();
        registrarCritico(requerido.userId(), "Resposta de " + requerido.rotulo() + " no caso " + casoId + " bloqueada", a);
        odr.encerrarSemAcordo(casoId, requerido.userId(), false);
        wa.texto(ctx.para(), cabecalho(requerido, r) + Textos.CRITICO_RESPOSTA);
        requerente(r).ifPresent(req -> enviar(req, r, Textos.CRITICO_OUTRA_PARTE));
    }

    private void registrarCritico(UUID userId, String oque, Mediador.Avaliacao a) {
        try {
            odr.registrarCasoCritico(userId, oque + " [" + a.categoria() + "]: " + a.motivo());
        } catch (Exception e) {
            log.error("Não consegui registrar o caso crítico em security_events", e);
        }
    }

    // ================= Bloco E: levar ao síndico (não existe no portal) =================

    private boolean podeLevarAoSindico(Requerimento r) {
        return !casoComSindico(r) && odr.sindicoDe(r.condominioId())
                .filter(s -> !s.equals(r.requerenteId()) && !s.equals(r.requeridoId())).isPresent();
    }

    private void oferecerSindico(Requerimento r, Morador requerente) {
        String para = destino(requerente);
        if (para == null || !podeLevarAoSindico(r)) {
            return;
        }
        wa.botoes(para, cabecalho(requerente, r) + Textos.OFERTA_SINDICO, List.of(
                new Botao("C|SINDICO|" + r.id(), "Levar ao síndico"), new Botao("C|NAOSIND|" + r.id(), "Não, obrigado")));
    }

    /** Resume o diálogo sem acordo e abre um caso com o síndico, com o resumo como descrição. */
    public void levarAoSindico(Contexto ctx, Requerimento r, Morador requerente, boolean levar) {
        if (estado(r) != EstadoCaso.ENCERRADO_SEM_ACORDO || !podeLevarAoSindico(r)) {
            estadoMudou(ctx, r, requerente);
            return;
        }
        if (!levar) {
            wa.texto(ctx.para(), Textos.SEM_SINDICO_AGORA);
            return;
        }
        if (!levadosAoSindico.add(r.id())) {
            wa.texto(ctx.para(), "Esse diálogo já foi levado ao síndico. 🙂");
            return;
        }
        wa.texto(ctx.para(), cabecalho(requerente, r) + Textos.LEVANDO_AO_SINDICO);
        String para = ctx.para();
        executor.submit(() -> {
            try {
                UUID sindico = odr.sindicoDe(r.condominioId()).orElseThrow();
                UUID id = odr.criarRequerimentoComSindico(requerente, sindico, resumir(r));
                log.info("Caso {} levado ao síndico como requerimento {}", r.id(), id);
                chamarRequerido(para, odr.requerimento(id).orElseThrow());
            } catch (Exception e) {
                log.error("Falha ao levar o caso {} ao síndico", r.id(), e);
                levadosAoSindico.remove(r.id());
                wa.texto(para, "Não consegui levar ao síndico agora. 😕 Toque em *Levar ao síndico* de novo em instantes.");
            }
        });
    }

    /** O que o generate-summary faz, com a reclamação e a proposta recusada entrando no contexto. */
    private String resumir(Requerimento r) {
        DateTimeFormatter f = DateTimeFormatter.ofPattern("dd/MM/yyyy, HH:mm:ss");
        String requerente = Optional.ofNullable(odr.nomeDoUsuario(r.requerenteId())).orElse("Requerente");
        String requerido = Optional.ofNullable(odr.nomeDoUsuario(r.requeridoId()))
                .orElseGet(() -> requerido(r).map(Morador::nome).orElse(rotuloUnidade(r)));
        List<String> linhas = new ArrayList<>();
        linhas.add(requerente + " (" + r.createdAt().atZoneSameInstant(BRASIL).format(f) + "): " + r.descricao());
        for (ConversaCaso c : odr.conversas(r.id())) {
            linhas.add(Optional.ofNullable(odr.nomeDoUsuario(c.userId())).orElse("Usuário") + " ("
                    + c.createdAt().atZoneSameInstant(BRASIL).format(f) + "): " + c.mensagem());
        }
        String proposta = propostasRecusadas.get(r.id());
        if (proposta != null) {
            linhas.add("Proposta de meio-termo da SophIA (não aceita): " + proposta);
        }
        String conversas = String.join("\n", linhas);
        var dados = new Mediador.DadosResumo(r.titulo(), r.tipo(),
                r.createdAt().atZoneSameInstant(BRASIL).format(DateTimeFormatter.ofPattern("dd/MM/yyyy")),
                requerente, requerido, odr.condominio(r.condominioId()).nome(), conversas);
        try {
            return ia.resumirParaSindico(dados, odr.documentos(r.condominioId()));
        } catch (Exception e) {
            log.error("IA falhou ao resumir o caso {}, levando o histórico bruto", r.id(), e);
            return "Diálogo entre " + requerente + " e " + requerido + " terminou sem acordo:\n\n" + conversas;
        }
    }

    // ================= apresentar / consultar =================

    /** Manda para `dest` a pergunta da vez dele neste caso — ou a situação, se não for a vez dele. */
    public void apresentar(Requerimento r, Morador dest) {
        String para = destino(dest);
        if (para == null) {
            return;
        }
        EstadoCaso e = estado(r);
        String cab = cabecalho(dest, r);
        String id = r.id().toString();
        if (e == EstadoCaso.AGUARDANDO_REQUERIDO_ACEITAR && ehRequerido(dest, r)) {
            if (casoComSindico(r)) {
                wa.botoes(para, cab + Textos.CONVITE_SINDICO.formatted(unidadeDoRequerente(r)), List.of(
                        new Botao("C|ACEITA|" + id, "Ver e responder"), new Botao("C|RECUSA|" + id, "Agora não")));
            } else {
                wa.botoes(para, cab + Textos.CONVITE, List.of(
                        new Botao("C|ACEITA|" + id, "Sim, aceito"), new Botao("C|RECUSA|" + id, "Não")));
            }
        } else if (e == EstadoCaso.AGUARDANDO_REQUERENTE_AVALIAR && ehRequerente(dest, r)) {
            String proposta = propostasPendentes.get(r.id());
            if (proposta != null) {
                wa.botoes(para, cab + Textos.PROPOSTA_INTRO_REQUERENTE + "\n\n" + citacao(proposta) + "\n\n"
                        + Textos.PROPOSTA_PERGUNTA_REQUERENTE, List.of(
                        new Botao("C|PROPA_OK|" + id, "Concordo"), new Botao("C|PROPA_NAO|" + id, "Não concordo")));
            } else {
                wa.botoes(para, cab + (casoComSindico(r) ? Textos.NOTICIAS_SINDICO : Textos.NOTICIAS) + "\n\n"
                        + citacao(ultimaResposta(r)) + "\n\n"
                        + Textos.FICOU_SATISFEITO, List.of(
                        new Botao("C|SATISF|" + id, "Sim"), new Botao("C|INSATISF|" + id, "Não")));
            }
        } else if (e == EstadoCaso.AGUARDANDO_REQUERIDO_PROPOSTA && ehRequerido(dest, r)) {
            String intro = casoComSindico(r) ? Textos.PROPOSTA_INTRO_SINDICO.formatted(unidadeDoRequerente(r))
                    : Textos.PROPOSTA_INTRO_REQUERIDO;
            wa.botoes(para, cab + intro + "\n\n" + citacao(r.resumoConversa()) + "\n\n"
                    + Textos.PROPOSTA_PERGUNTA_REQUERIDO, List.of(
                    new Botao("C|PROPB_OK|" + id, "Aceito"), new Botao("C|PROPB_NAO|" + id, "Não aceito")));
        } else {
            wa.texto(para, cab + situacao(r, dest, e));
        }
    }

    /** "Meus diálogos" -> um caso: se é a vez da pessoa, repete a pergunta; senão, mostra a situação. */
    public void ver(Contexto ctx, Requerimento r, Morador m) {
        EstadoCaso e = estado(r);
        if (vezDe(m, r, e)) {
            apresentar(r, m);
            return;
        }
        wa.texto(ctx.para(), cabecalho(m, r) + situacao(r, m, e));
        if (e == EstadoCaso.ENCERRADO_COM_ACORDO && r.documentoFinal() != null) {
            wa.texto(ctx.para(), "📄 *Termo de acordo*\n\n" + r.documentoFinal());
        }
    }

    /** Linha do "Meus diálogos". */
    public Opcao itemDaLista(Requerimento r, Morador m) {
        EstadoCaso e = estado(r);
        boolean abriu = ehRequerente(m, r);
        String outro = abriu ? rotuloUnidade(r) : requerente(r).map(Morador::rotulo).orElse("vizinho");
        String quando = r.createdAt() == null ? "" : " · " + r.createdAt().atZoneSameInstant(BRASIL).format(DIA);
        String situacao = vezDe(m, r, e) ? "⏳ aguardando você" : switch (e) {
            case ENCERRADO_COM_ACORDO -> "✅ encerrado com acordo";
            case ENCERRADO_SEM_ACORDO -> "encerrado sem acordo";
            default -> "aguardando " + outraParte(r, m);
        };
        return new Opcao("C|VER|" + r.id(), "Com " + (casoComSindico(r) && abriu ? "o síndico" : outro) + quando,
                (abriu ? "Você abriu" : "Você recebeu") + " · " + situacao);
    }

    public long pendentes(Morador m) {
        return odr.casosDo(m).stream().filter(r -> vezDe(m, r, estado(r))).count();
    }

    private String situacao(Requerimento r, Morador m, EstadoCaso e) {
        StringBuilder sb = new StringBuilder();
        String outro = outraParte(r, m);
        sb.append(ehRequerente(m, r) ? "*Sua mensagem:*\n"
                        : casoComSindico(r) ? "*Mensagem do morador:*\n" : "*Mensagem do vizinho:*\n")
                .append(citacao(r.descricao() == null ? "" : r.descricao())).append("\n\n*Situação:* ");
        sb.append(switch (e) {
            case AGUARDANDO_REQUERIDO_ACEITAR -> casoComSindico(r) ? "aguardando o síndico responder."
                    : "aguardando " + outro + " aceitar o diálogo.";
            case AGUARDANDO_REQUERENTE_AVALIAR -> "aguardando " + outro + " avaliar a resposta.";
            case AGUARDANDO_REQUERIDO_PROPOSTA -> "aguardando " + outro + " responder à proposta da SophIA.";
            case ENCERRADO_COM_ACORDO -> "encerrado com acordo ✅";
            case ENCERRADO_SEM_ACORDO -> "encerrado sem acordo.";
        });
        return sb.toString();
    }

    /** Quem está do outro lado, para quem lê: "o vizinho", ou, num caso com o síndico, "o síndico" / "o morador". */
    private String outraParte(Requerimento r, Morador quemLe) {
        if (!casoComSindico(r)) {
            return "o vizinho";
        }
        return ehRequerente(quemLe, r) ? "o síndico" : "o morador";
    }

    /** "Apto 1006": a unidade de quem abriu o caso, para os textos ao síndico. */
    private String unidadeDoRequerente(Requerimento r) {
        return requerente(r).map(Morador::rotulo).orElse("seu condomínio");
    }

    private void estadoMudou(Contexto ctx, Requerimento r, Morador m) {
        wa.texto(ctx.para(), "Esse diálogo já avançou desde aquela mensagem. Veja como ele está agora:");
        ver(ctx, odr.requerimento(r.id()).orElse(r), m);
    }

    // ================= termo de acordo =================

    /** O que o generate-agreement faz: redige o termo, grava em documento_final e (aqui) manda às partes. */
    private void gerarTermoEmSegundoPlano(UUID casoId) {
        executor.submit(() -> {
            try {
                Requerimento r = odr.requerimento(casoId).orElseThrow();
                String termo = redigirTermo(r);
                odr.salvarTermo(casoId, termo);
                log.info("Termo de acordo do caso {} gravado", casoId);
                String msg = "📄 *Termo de acordo*\n\n" + termo;
                requerente(r).ifPresent(a -> enviar(a, r, msg));
                requerido(r).ifPresent(b -> enviar(b, r, msg));
            } catch (Exception e) {
                log.error("Falha ao gerar o termo do caso {}", casoId, e);
            }
        });
    }

    private String redigirTermo(Requerimento r) {
        var cond = odr.condominio(r.condominioId());
        String requerente = odr.nomeDoUsuario(r.requerenteId());
        String requerido = Optional.ofNullable(odr.nomeDoUsuario(r.requeridoId()))
                .orElseGet(() -> requerido(r).map(Morador::nome).orElse("N/I"));
        String contexto = r.resumoConversa();
        if (contexto == null) {
            DateTimeFormatter f = DateTimeFormatter.ofPattern("dd/MM/yyyy, HH:mm:ss");
            contexto = String.join("\n", odr.conversas(r.id()).stream()
                    .map(c -> Optional.ofNullable(odr.nomeDoUsuario(c.userId())).orElse("Usuário")
                            + " (" + c.createdAt().atZoneSameInstant(BRASIL).format(f) + "): " + c.mensagem())
                    .toList());
        }
        String data = r.createdAt().atZoneSameInstant(BRASIL).format(DateTimeFormatter.ofPattern("dd/MM/yyyy"));
        var dados = new Mediador.DadosTermo(r.titulo(), r.tipo(), data, r.descricao(), requerente, requerido,
                cond.nome(), cond.endereco(), cond.cnpj() == null ? "N/I" : cond.cnpj(),
                r.resumoConversa() != null, contexto);
        try {
            return ia.redigirTermo(dados, odr.documentos(r.condominioId()));
        } catch (Exception e) {
            log.error("IA falhou ao redigir o termo do caso {}, usando termo simples", r.id(), e);
            return "TERMO DE ACORDO\n\nRequerente: " + requerente + "\nRequerido: " + requerido
                    + "\nCondomínio: " + cond.nome() + "\n\nObjeto: " + r.descricao()
                    + "\n\nSolução acordada: " + contexto
                    + "\n\nAcordo celebrado por meio da plataforma ODRCon, com mediação da SophIA.";
        }
    }

    // ================= partes e destinos =================

    public Optional<Morador> requerente(Requerimento r) {
        return odr.residenciasDoUsuario(r.requerenteId(), r.condominioId()).stream().findFirst();
    }

    public Optional<Morador> requerido(Requerimento r) {
        if (r.requeridoId() != null) {
            List<Morador> dele = odr.residenciasDoUsuario(r.requeridoId(), r.condominioId());
            return dele.stream().filter(m -> Objects.equals(m.unidade(), r.unidadeRequerida())).findFirst()
                    .or(() -> dele.stream().findFirst());
        }
        return odr.moradoresDaUnidade(r.condominioId(), r.unidadeRequerida()).stream()
                .filter(m -> m.telefone() != null && !m.telefone().isBlank()).findFirst();
    }

    private void enviar(Morador dest, Requerimento r, String texto) {
        String para = destino(dest);
        if (para != null) {
            wa.texto(para, cabecalho(dest, r) + texto);
        }
    }

    private String destino(Morador m) {
        return sessoes.destinoPara(m.telefone());
    }

    /** Diz de qual residência e de qual diálogo é a mensagem (um número pode ter várias). */
    private String cabecalho(Morador dest, Requerimento r) {
        String eu = casoComSindico(r) && ehRequerido(dest, r) ? "Síndico" : dest.rotulo();
        String outro = ehRequerente(dest, r) ? rotuloUnidade(r) : requerente(r).map(Morador::rotulo).orElse("vizinho");
        return "🏠 *" + eu + "* · diálogo com o " + outro + "\n\n";
    }

    /** Caso aberto "direcionado ao síndico": sem unidade requerida, o síndico é o requerido. */
    private static boolean casoComSindico(Requerimento r) {
        return r.unidadeRequerida() == null;
    }

    private String rotuloUnidade(Requerimento r) {
        if (casoComSindico(r)) {
            return "síndico";
        }
        return odr.unidades(r.condominioId()).stream()
                .filter(u -> u.nome().equals(r.unidadeRequerida())).findFirst()
                .map(u -> u.rotulo()).orElse("Unidade " + r.unidadeRequerida());
    }

    private String ultimaResposta(Requerimento r) {
        List<ConversaCaso> doRequerido = odr.conversas(r.id()).stream()
                .filter(c -> !c.userId().equals(r.requerenteId()) && "usuario".equals(c.tipo())).toList();
        return doRequerido.isEmpty() ? "" : doRequerido.getLast().mensagem();
    }
}
