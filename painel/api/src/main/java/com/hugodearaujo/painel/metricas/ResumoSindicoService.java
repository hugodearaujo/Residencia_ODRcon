package com.hugodearaujo.painel.metricas;

import java.time.OffsetDateTime;
import java.time.YearMonth;
import java.util.Comparator;
import java.util.List;
import java.util.UUID;

import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Service;

import com.hugodearaujo.painel.comum.ApiException;
import com.hugodearaujo.painel.suporte.Chamado;
import com.hugodearaujo.painel.suporte.ChamadosRepo;
import com.hugodearaujo.painel.suporte.Papel;

/** O resumo do condomínio para o síndico: o mês escolhido, o mesmo trecho do anterior e o que está com ele agora. */
@Service
public class ResumoSindicoService {

    private final CasosRepo casos;
    private final CarteiraRepo carteira;
    private final ChamadosRepo chamados;
    private final JdbcClient jdbc;

    public ResumoSindicoService(CasosRepo casos, CarteiraRepo carteira, ChamadosRepo chamados, JdbcClient jdbc) {
        this.casos = casos;
        this.carteira = carteira;
        this.chamados = chamados;
        this.jdbc = jdbc;
    }

    public ResumoSindico resumo(UUID condominioId, UUID sindicoId, YearMonth mes) {
        CarteiraRepo.Base base = carteira.base(condominioId)
                .orElseThrow(() -> ApiException.naoEncontrado("Condomínio"));
        List<Caso> lista = casos.doCondominio(condominioId);
        OffsetDateTime inicio = Tempo.inicioDoMes(mes);
        OffsetDateTime fim = Tempo.inicioDoMes(mes.plusMonths(1));
        // No mês em curso, o anterior só até o mesmo dia e hora: os dois lados com o mesmo tempo.
        TrechoAnterior anterior = TrechoAnterior.de(mes, Tempo.agora());

        List<Caso> comVoce = lista.stream()
                .filter(c -> c.comSindico() && sindicoId.equals(c.requeridoId()) && c.vezDoRequerido())
                .toList();
        OffsetDateTime maisAntigo = comVoce.stream().map(Caso::vezDesde).min(Comparator.naturalOrder()).orElse(null);

        OffsetDateTime inicio90 = Tempo.inicioDosUltimosDias(90);
        List<CarteiraRepo.Critico> criticos = carteira.criticosDoCondominio(condominioId);

        List<Chamado> doCondominio = chamados.doCondominio(condominioId);

        return new ResumoSindico(mes.toString(), contagens(lista, inicio, fim),
                contagens(lista, anterior.inicio(), anterior.fim()), anterior.comparacao(),
                lista.stream().filter(Caso::aberto).count(),
                new ResumoSindico.ComVoce(comVoce.size(), maisAntigo),
                PontoSerie.de(lista, mes, 6),
                Adesao.de(base),
                new ResumoSindico.Criticos(
                        criticos.stream().filter(c -> Caso.entre(c.em(), inicio, fim)).count(),
                        criticos.stream().filter(c -> !c.em().isBefore(inicio90)).count()),
                new ResumoSindico.Chamados(doCondominio.stream().filter(c -> !c.resolvido()).count(),
                        doCondominio.stream().filter(c -> c.naoLidoPara(Papel.SINDICO)).count()),
                novidades(condominioId, sindicoId, lista));
    }

    static ResumoSindico.Contagens contagens(List<Caso> lista, OffsetDateTime inicio, OffsetDateTime fim) {
        List<Caso> abertos = lista.stream().filter(c -> c.abertoEntre(inicio, fim)).toList();
        Resultado r = Resultado.de(lista, inicio, fim);
        return new ResumoSindico.Contagens(abertos.size(), r.acordos(), r.semAcordo(),
                abertos.stream().filter(Caso::direcionado).count(), abertos.stream().filter(Caso::levado).count(),
                r.taxaAcordo(), r.tempoMedianoAcordoHoras());
    }

    /** Desde a visita anterior do síndico (o login grava anterior_em = a última visita antes desta). */
    private ResumoSindico.Novidades novidades(UUID condominioId, UUID sindicoId, List<Caso> lista) {
        OffsetDateTime desde = Tempo.noFuso(jdbc.sql("""
                        select anterior_em from painel.visitas where user_id = :u and area = 'sindico'
                        """).param("u", sindicoId).query(OffsetDateTime.class).optional().orElse(null));
        if (desde == null) {
            return new ResumoSindico.Novidades(null, 0, 0, 0);
        }
        long respostas = jdbc.sql("""
                select count(*) from painel.chamado_mensagens m
                  join painel.chamados ch on ch.id = m.chamado_id
                 where ch.condominio_id = :c and m.autor_papel = 'odrcon' and m.created_at > :desde
                """).param("c", condominioId).param("desde", desde).query(Long.class).single();
        return new ResumoSindico.Novidades(desde,
                lista.stream().filter(c -> c.abertoEm().isAfter(desde)).count(),
                lista.stream().filter(c -> c.encerradoEm() != null && c.encerradoEm().isAfter(desde)).count(),
                respostas);
    }
}
