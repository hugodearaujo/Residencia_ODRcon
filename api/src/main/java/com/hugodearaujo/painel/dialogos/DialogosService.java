package com.hugodearaujo.painel.dialogos;

import java.time.OffsetDateTime;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.Map;
import java.util.UUID;

import org.springframework.stereotype.Service;

import com.hugodearaujo.painel.comum.ApiException;
import com.hugodearaujo.painel.comum.Pagina;
import com.hugodearaujo.painel.dialogos.CasosRepository.Caso;
import com.hugodearaujo.painel.dialogos.CasosRepository.MensagemMeta;
import com.hugodearaujo.painel.dialogos.Dialogos.AceiteResumo;
import com.hugodearaujo.painel.dialogos.Dialogos.Conteudo;
import com.hugodearaujo.painel.dialogos.Dialogos.DialogoDetalhe;
import com.hugodearaujo.painel.dialogos.Dialogos.DialogoLinha;
import com.hugodearaujo.painel.dialogos.Dialogos.Evento;
import com.hugodearaujo.painel.dialogos.Dialogos.ItemComVoce;
import com.hugodearaujo.painel.dialogos.Dialogos.Mensagem;

/**
 * Diálogos vistos pelo síndico. Privacidade (contrato): se ele não é parte, recebe só unidades,
 * datas, situação, aceites e linha do tempo sem conteúdo, e o termo de acordo apenas com
 * ENCERRADO_COM_ACORDO; descrição, proposta e mensagens só quando ele é parte.
 */
@Service
public class DialogosService {

    private final CasosRepository casos;

    public DialogosService(CasosRepository casos) {
        this.casos = casos;
    }

    public Pagina<DialogoLinha> listar(UUID cid, UUID eu, CasosRepository.Filtro filtro, int pagina, int tamanho,
                                       OffsetDateTime ultimoAcesso) {
        var r = casos.listar(cid, filtro, pagina, tamanho);
        return new Pagina<>(r.casos().stream().map(c -> linha(c, eu, ultimoAcesso)).toList(), r.total(), pagina, tamanho);
    }

    public DialogoDetalhe detalhe(UUID cid, UUID id, UUID eu, OffsetDateTime ultimoAcesso) {
        Caso c = casos.caso(cid, id).orElseThrow(() -> ApiException.naoEncontrado("Diálogo"));
        DialogoLinha linha = linha(c, eu, ultimoAcesso);
        Rotulos rotulos = new Rotulos(casos.tiposDeUnidade(cid));

        Caso levado = casos.levadoAoSindico(cid, c).orElse(null);
        OffsetDateTime propostaEm = casos.propostaEm(c.id()).orElse(null);
        List<MensagemMeta> mensagens = casos.mensagensMeta(c.id());
        if (propostaEm == null && c.temProposta()) {
            // sem registro no audit_log: a proposta veio depois da última mensagem
            propostaEm = mensagens.isEmpty() ? c.criadoEm() : mensagens.getLast().em();
        }
        List<Evento> tempo = linhaDoTempo(c, linha.origem(), mensagens, propostaEm,
                levado == null ? null : levado.criadoEm(), rotulos);

        // texto: só o que o contrato permite
        String termoAcordo = c.estado() == Estado.ENCERRADO_COM_ACORDO && c.temDocumento()
                ? casos.textoTermoDeAcordo(c.id()) : null;
        Conteudo conteudo = null;
        if (c.parte(eu)) {
            var texto = casos.textoDoCaso(c.id());
            List<Mensagem> msgs = casos.textoMensagens(c.id()).stream()
                    .map(m -> new Mensagem(eu.equals(m.autor()) ? "VOCE" : "MORADOR", unidadeDe(c, m.autor()),
                            m.texto(), m.em()))
                    .toList();
            conteudo = new Conteudo(texto.descricao() == null ? "" : texto.descricao(), texto.proposta(), msgs);
        }
        return new DialogoDetalhe(linha, Dialogos.TERMO_V1, tempo, termoAcordo, conteudo, c.casoOrigemId(),
                levado == null ? null : levado.id());
    }

    /**
     * Casos com o síndico em que ele é o requerido (é parte: pode ler a descrição). Ordem: vez dele
     * (esperando há mais tempo primeiro, pela última movimentação, como o maisAntigoDesde do resumo),
     * aguardando o morador, encerrados dos últimos 30 dias (mais recente primeiro).
     */
    public List<ItemComVoce> comVoce(UUID cid, UUID eu) {
        List<Caso> lista = new ArrayList<>(casos.comSindico(cid, eu));
        lista.removeIf(c -> !eu.equals(c.requeridoId()) || !c.comSindico());
        lista.sort(Comparator.comparingInt(DialogosService::grupoComVoce)
                .thenComparing((a, b) -> grupoComVoce(a) == 2
                        ? b.encerradoEm().compareTo(a.encerradoEm())
                        : a.atualizadoEm().compareTo(b.atualizadoEm())));
        Map<UUID, String> descricoes = casos.textoDescricoes(lista.stream().map(Caso::id).toList());
        Map<UUID, String> nomes = casos.nomes(lista.stream().map(Caso::requerenteId).distinct().toList());
        return lista.stream().map(c -> new ItemComVoce(c.id(), origem(c), c.estado(), vezDe(c), c.criadoEm(),
                c.atualizadoEm(), c.unidadeRequerente(), ouPadrao(nomes.get(c.requerenteId()), "Morador"),
                ouPadrao(descricoes.get(c.id()), ""), c.casoOrigemId())).toList();
    }

    private static String ouPadrao(String s, String padrao) {
        return s == null || s.isBlank() ? padrao : s;
    }

    // ---------- montagem ----------

    DialogoLinha linha(Caso c, UUID eu, OffsetDateTime ultimoAcesso) {
        boolean novo = ultimoAcesso != null && (c.criadoEm().isAfter(ultimoAcesso)
                || (c.encerradoEm() != null && c.encerradoEm().isAfter(ultimoAcesso)));
        return new DialogoLinha(c.id(), c.comSindico() ? "SINDICO" : "VIZINHO", origem(c), c.estado(),
                c.criadoEm(), c.encerradoEm(), c.atualizadoEm(), c.unidadeRequerente(), c.unidadeRequerida(),
                c.parte(eu), aceite(c), c.estado() == Estado.ENCERRADO_COM_ACORDO && c.temDocumento(), novo);
    }

    static String origem(Caso c) {
        if (!c.comSindico()) {
            return null;
        }
        return c.casoOrigemId() != null ? "LEVADO" : "DIRECIONADO";
    }

    /** Vez de quem, num caso com o síndico: SINDICO, MORADOR ou null (encerrado). */
    static String vezDe(Caso c) {
        if (c.estado().encerrado()) {
            return null;
        }
        return c.estado().vezDoRequerido() ? "SINDICO" : "MORADOR";
    }

    /** Termo de aceite deduzido: quem abriu aceitou ao abrir; o outro, na primeira resposta. */
    static AceiteResumo aceite(Caso c) {
        if (c.primeiraResposta() != null) {
            return new AceiteResumo("ACEITO", c.criadoEm(), "ACEITO", c.primeiraResposta());
        }
        if ("encerrado".equals(c.status())) {
            return new AceiteResumo("ACEITO", c.criadoEm(), c.pelaSophia() ? "ENCERRADO_PELA_SOPHIA" : "RECUSADO",
                    c.encerradoEm());
        }
        return new AceiteResumo("ACEITO", c.criadoEm(), "PENDENTE", null);
    }

    private static int grupoComVoce(Caso c) {
        if (c.estado().encerrado()) {
            return 2;
        }
        return c.estado().vezDoRequerido() ? 0 : 1;
    }

    /** Unidade de quem escreveu: a de quem abriu, a reclamada ou nenhuma (o síndico no caso com ele). */
    private static String unidadeDe(Caso c, UUID autor) {
        if (autor.equals(c.requerenteId())) {
            return c.unidadeRequerente();
        }
        return c.unidadeRequerida();
    }

    /** Só tipos, horários e frases sem conteúdo ("O Apto 204 aceitou o termo e respondeu"). */
    static List<Evento> linhaDoTempo(Caso c, String origem, List<MensagemMeta> mensagens, OffsetDateTime propostaEm,
                                     OffsetDateTime levadoEm, Rotulos rotulos) {
        String quemAbriu = rotulos.comArtigo(c.unidadeRequerente());
        String quemRecebeu = c.comSindico() ? "o síndico" : rotulos.comArtigo(c.unidadeRequerida());
        List<Evento> ev = new ArrayList<>();

        String abertura;
        if ("LEVADO".equals(origem)) {
            abertura = quemAbriu + " levou ao síndico um diálogo que terminou sem acordo";
        } else if (c.comSindico()) {
            abertura = quemAbriu + " aceitou o termo e abriu um diálogo com o síndico";
        } else {
            abertura = quemAbriu + " aceitou o termo e abriu o diálogo com " + quemRecebeu;
        }
        ev.add(new Evento("ABERTO", c.criadoEm(), Rotulos.maiuscula(abertura)));

        boolean respondeu = false;
        for (MensagemMeta m : mensagens) {
            boolean doRequerente = m.autor().equals(c.requerenteId());
            if (!doRequerente && !respondeu) {
                respondeu = true;
                ev.add(new Evento("ACEITE", m.em(), Rotulos.maiuscula(quemRecebeu + " aceitou o termo e respondeu")));
            } else if (doRequerente) {
                ev.add(new Evento("RESPOSTA", m.em(), Rotulos.maiuscula(quemAbriu
                        + (respondeu ? " respondeu" : " enviou uma mensagem"))));
            } else {
                ev.add(new Evento("RESPOSTA", m.em(), Rotulos.maiuscula(quemRecebeu + " respondeu")));
            }
        }

        if (propostaEm != null) {
            ev.add(new Evento("PROPOSTA", propostaEm,
                    "A SophIA propôs um meio-termo e " + quemAbriu + " concordou"));
        }

        if (c.estado() == Estado.ENCERRADO_COM_ACORDO) {
            String texto;
            if (c.requeridoConcordouEm() != null || c.temProposta()) {
                texto = Rotulos.maiuscula(quemRecebeu) + " aceitou a proposta e houve acordo";
            } else if (c.requerenteConcordouEm() != null) {
                texto = Rotulos.maiuscula(quemAbriu) + " ficou satisfeito com a resposta e houve acordo";
            } else {
                texto = "Diálogo encerrado com acordo";
            }
            ev.add(new Evento("ACORDO", quando(c), texto));
        } else if (c.estado() == Estado.ENCERRADO_SEM_ACORDO) {
            if (c.primeiraResposta() == null && c.pelaSophia()) {
                ev.add(new Evento("ENCERRADO_PELA_SOPHIA", quando(c), "A SophIA encerrou o diálogo"));
            } else if (c.primeiraResposta() == null) {
                ev.add(new Evento("RECUSADO", quando(c),
                        Rotulos.maiuscula(quemRecebeu) + " recusou o convite para o diálogo"));
            } else {
                ev.add(new Evento("SEM_ACORDO", quando(c), "Diálogo encerrado sem acordo"));
            }
        }

        if (levadoEm != null) {
            ev.add(new Evento("LEVADO_AO_SINDICO", levadoEm, Rotulos.maiuscula(quemAbriu + " levou o diálogo ao síndico")));
        }
        // ordem estável: em empate de horário, vale a ordem em que os fatos acontecem acima
        ev.sort(Comparator.comparing(Evento::em));
        return ev;
    }

    private static OffsetDateTime quando(Caso c) {
        if (c.encerradoEm() != null) {
            return c.encerradoEm();
        }
        return c.atualizadoEm();
    }
}
