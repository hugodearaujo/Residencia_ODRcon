package com.hugodearaujo.painel.metricas;

import java.time.Duration;
import java.time.OffsetDateTime;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.UUID;
import java.util.stream.Collectors;

import org.springframework.stereotype.Service;

import com.hugodearaujo.painel.comum.ApiException;
import com.hugodearaujo.painel.comum.Ids;
import com.hugodearaujo.painel.suporte.Chamado;
import com.hugodearaujo.painel.suporte.ChamadosRepo;
import com.hugodearaujo.painel.suporte.Papel;

/**
 * A carteira vista pela equipe da ODRCon: linha e painel de cada condomínio e a visão geral.
 * Os fatos de cada diálogo vêm do banco ({@link CasosRepo}); as contas por período, daqui.
 */
@Service
public class CarteiraService {

    // Motivos de atenção: texto pronto para a tela, exatamente como no contrato.
    public static final String SEM_DIALOGOS = "Sem diálogos há 30 dias";
    public static final String ADESAO_BAIXA = "Adesão abaixo de 40%";
    public static final String ACORDO_BAIXO = "Acordo abaixo de 50% em 90 dias";
    public static final String SINDICO_PARADO = "Casos esperando o síndico há mais de 5 dias";
    public static final String CHAMADO_PARADO = "Chamado sem resposta há mais de 48 h";

    static final Duration ESPERA_SINDICO = Duration.ofDays(5);
    static final List<String> ESTADOS = List.of(Caso.ACEITAR, Caso.AVALIAR, Caso.PROPOSTA, Caso.ACORDO, Caso.SEM_ACORDO);

    private final CasosRepo casos;
    private final CarteiraRepo carteira;
    private final ChamadosRepo chamados;

    public CarteiraService(CasosRepo casos, CarteiraRepo carteira, ChamadosRepo chamados) {
        this.casos = casos;
        this.carteira = carteira;
        this.chamados = chamados;
    }

    /** Números de um condomínio que alimentam a linha, os motivos de atenção e os totais da carteira. */
    record Indicadores(CondominioLinha linha, long aguardandoMaisDe5Dias) {
    }

    /** Todos os condomínios, em ordem de nome. */
    public List<CondominioLinha> linhas() {
        return indicadores().stream().map(Indicadores::linha).toList();
    }

    public CondominioPainel painel(UUID condominioId) {
        CarteiraRepo.Base base = carteira.base(condominioId)
                .orElseThrow(() -> ApiException.naoEncontrado("Condomínio"));
        List<Caso> doCondominio = casos.doCondominio(condominioId);
        List<CarteiraRepo.Sindico> sindicos = carteira.sindicosPorCondominio().getOrDefault(condominioId, List.of());
        CondominioLinha linha = indicadores(base, doCondominio, sindicos, chamados.doCondominio(condominioId),
                Tempo.agora()).linha();
        Map<String, Long> estados = new LinkedHashMap<>();
        ESTADOS.forEach(e -> estados.put(e, 0L));
        doCondominio.forEach(c -> estados.merge(c.estado(), 1L, Long::sum));
        return new CondominioPainel(linha, PontoSerie.de(doCondominio, Tempo.mesAtual(), 8), estados,
                Adesao.de(base), CriticosPorCategoria.de(carteira.criticosDoCondominio(condominioId)));
    }

    public VisaoGeral visaoGeral(int dias) {
        if (dias != 7 && dias != 30 && dias != 90) {
            throw ApiException.invalido("dias", "O período deve ser de 7, 30 ou 90 dias.");
        }
        OffsetDateTime agora = Tempo.agora();
        OffsetDateTime inicio = Tempo.inicioDosUltimosDias(dias);
        // O período vai até agora (hoje pela metade): o anterior é o mesmo trecho N dias antes,
        // de 00:00 até a mesma hora, para os dois lados terem o mesmo tempo.
        OffsetDateTime inicioAnterior = inicio.minusDays(dias);
        OffsetDateTime fimAnterior = agora.minusDays(dias);
        List<Caso> todos = casos.todos();
        List<CarteiraRepo.Base> bases = carteira.bases();
        List<Chamado> todosChamados = chamados.todos();
        List<Indicadores> porCondominio = indicadores(bases, todos, todosChamados, agora);

        long unidades = bases.stream().mapToLong(CarteiraRepo.Base::unidades).sum();
        long comMorador = bases.stream().mapToLong(CarteiraRepo.Base::unidadesComMorador).sum();
        long[] moradores = carteira.moradoresDistintos();
        var resumoCarteira = new VisaoGeral.Carteira(bases.size(), unidades, moradores[0], moradores[1],
                Fracao.de(comMorador, unidades));

        List<Caso> abertosNoPeriodo = todos.stream().filter(c -> c.abertoEntre(inicio, null)).toList();
        long abertosAntes = todos.stream().filter(c -> c.abertoEntre(inicioAnterior, fimAnterior)).count();
        var uso = new VisaoGeral.Uso(abertosNoPeriodo.size(), abertosAntes,
                Fracao.por100(abertosNoPeriodo.size(), unidades), carteira.moradoresAtivosDesde(inicio));

        Resultado r = Resultado.de(todos, inicio, null);
        Resultado antes = Resultado.de(todos, inicioAnterior, fimAnterior);
        long responderam = abertosNoPeriodo.stream().filter(Caso::respondido).count();
        long semResposta = abertosNoPeriodo.stream().filter(c -> !c.respondido() && !c.aberto()).count();
        var resultado = new VisaoGeral.ResultadoPeriodo(r.encerrados(), r.acordos(), r.taxaAcordo(),
                antes.taxaAcordo(), Fracao.de(r.acordosSemProposta(), r.acordos()),
                Fracao.de(responderam, responderam + semResposta), r.tempoMedianoAcordoHoras());

        var sindico = new VisaoGeral.Sindico(
                abertosNoPeriodo.stream().filter(Caso::direcionado).count(),
                abertosNoPeriodo.stream().filter(Caso::levado).count(),
                porCondominio.stream().mapToLong(i -> i.linha().aguardandoSindico()).sum(),
                porCondominio.stream().mapToLong(Indicadores::aguardandoMaisDe5Dias).sum());

        var criticos = CriticosPorCategoria.de(carteira.criticos().stream()
                .filter(c -> !c.em().isBefore(inicio)).toList());

        var suporte = new VisaoGeral.Suporte(
                todosChamados.stream().filter(c -> !c.resolvido()).count(),
                todosChamados.stream().filter(c -> c.naoLidoPara(Papel.ODRCON)).count(),
                todosChamados.stream().filter(c -> c.semRespostaAlemDoPrazo(agora)).count());

        var funil = new VisaoGeral.Funil(abertosNoPeriodo.size(), responderam,
                abertosNoPeriodo.stream().filter(Caso::propostaNoHistorico).count(),
                abertosNoPeriodo.stream().filter(Caso::acordo).count());

        List<VisaoGeral.Atencao> atencao = porCondominio.stream().map(Indicadores::linha)
                .filter(l -> !l.motivosAtencao().isEmpty())
                .sorted(Comparator.comparingInt((CondominioLinha l) -> l.motivosAtencao().size()).reversed()
                        .thenComparing(CondominioLinha::nome, String.CASE_INSENSITIVE_ORDER))
                .map(l -> new VisaoGeral.Atencao(l.id(), l.nome(), l.demo(), l.motivosAtencao()))
                .toList();

        return new VisaoGeral(dias, resumoCarteira, uso, resultado, sindico, criticos, suporte,
                PontoSerie.de(todos, Tempo.mesAtual(), 8), funil, atencao);
    }

    // ---------- por condomínio ----------

    private List<Indicadores> indicadores() {
        return indicadores(carteira.bases(), casos.todos(), chamados.todos(), Tempo.agora());
    }

    private List<Indicadores> indicadores(List<CarteiraRepo.Base> bases, List<Caso> todos, List<Chamado> todosChamados,
                                          OffsetDateTime agora) {
        Map<UUID, List<Caso>> casosPorCondominio = todos.stream().collect(Collectors.groupingBy(Caso::condominioId));
        Map<UUID, List<Chamado>> chamadosPorCondominio = todosChamados.stream()
                .collect(Collectors.groupingBy(c -> c.condominio().id()));
        Map<UUID, List<CarteiraRepo.Sindico>> sindicos = carteira.sindicosPorCondominio();
        List<Indicadores> lista = new ArrayList<>(bases.size());
        for (CarteiraRepo.Base b : bases) {
            lista.add(indicadores(b, casosPorCondominio.getOrDefault(b.id(), List.of()),
                    sindicos.getOrDefault(b.id(), List.of()), chamadosPorCondominio.getOrDefault(b.id(), List.of()),
                    agora));
        }
        return lista;
    }

    /**
     * aguardandoSindico: diálogos abertos cujo requerido é síndico deste condomínio e em que a vez é
     * do requerido (AGUARDANDO_REQUERIDO_*); "há mais de 5 dias" conta da última movimentação.
     */
    private static Indicadores indicadores(CarteiraRepo.Base b, List<Caso> doCondominio,
                                           List<CarteiraRepo.Sindico> sindicos, List<Chamado> doCondominioChamados,
                                           OffsetDateTime agora) {
        OffsetDateTime inicio30 = Tempo.inicioDosUltimosDias(30);
        OffsetDateTime inicio90 = Tempo.inicioDosUltimosDias(90);
        Set<UUID> idsSindicos = sindicos.stream().map(CarteiraRepo.Sindico::userId).collect(Collectors.toSet());

        long dialogos30 = doCondominio.stream().filter(c -> c.abertoEntre(inicio30, null)).count();
        Resultado r90 = Resultado.de(doCondominio, inicio90, null);
        List<Caso> aguardando = doCondominio.stream()
                .filter(c -> c.vezDoRequerido() && c.requeridoId() != null && idsSindicos.contains(c.requeridoId()))
                .toList();
        long aguardando5d = aguardando.stream()
                .filter(c -> c.vezDesde().isBefore(agora.minus(ESPERA_SINDICO))).count();
        long chamadosAbertos = doCondominioChamados.stream().filter(c -> !c.resolvido()).count();
        boolean chamadoParado = doCondominioChamados.stream().anyMatch(c -> c.semRespostaAlemDoPrazo(agora));
        Double adesao = Fracao.de(b.unidadesComMorador(), b.unidades());

        List<String> motivos = new ArrayList<>();
        if (b.desde() != null && b.desde().isBefore(inicio30) && dialogos30 == 0) {
            motivos.add(SEM_DIALOGOS);
        }
        if (adesao != null && adesao < 0.4) {
            motivos.add(ADESAO_BAIXA);
        }
        if (r90.encerrados() >= 5 && r90.taxaAcordo() != null && r90.taxaAcordo() < 0.5) {
            motivos.add(ACORDO_BAIXO);
        }
        if (aguardando5d > 0) {
            motivos.add(SINDICO_PARADO);
        }
        if (chamadoParado) {
            motivos.add(CHAMADO_PARADO);
        }

        CondominioLinha linha = new CondominioLinha(b.id(), b.nome(), b.cidade(), b.uf(), Ids.demo(b.id()), b.desde(),
                b.unidades(), b.moradores(), adesao, dialogos30, Fracao.por100(dialogos30, b.unidades()),
                r90.taxaAcordo(), aguardando.size(), chamadosAbertos, sindicos, b.ultimoAcessoSindico(),
                List.copyOf(motivos));
        return new Indicadores(linha, aguardando5d);
    }
}
