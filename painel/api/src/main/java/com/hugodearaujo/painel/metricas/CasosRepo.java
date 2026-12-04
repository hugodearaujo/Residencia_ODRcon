package com.hugodearaujo.painel.metricas;

import java.sql.ResultSet;
import java.sql.SQLException;
import java.util.List;
import java.util.UUID;

import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Repository;

/**
 * Lê os diálogos de mediação com os fatos de cada um calculados no banco. A situação segue a
 * mesma regra de {@link com.hugodearaujo.painel.comum.EstadoSql#ESTADO} (a do bot), mas com as
 * conversas agregadas numa passada só: public.conversas não tem índice por requerimento e o painel
 * não cria nada no esquema da ODRCon, então a subconsulta por caso ficaria lenta com muitos casos.
 * O teste MetricasTest confere, caso a caso, que as duas formas dão a mesma situação.
 */
@Repository
public class CasosRepo {

    /**
     * Origem dos casos com o síndico: LEVADO quando aberto até 3 dias depois de um diálogo sem
     * acordo do mesmo morador (o requerente) com um vizinho, no mesmo condomínio; senão DIRECIONADO.
     */
    static final String SQL = """
            with conv as (
              select c.requerimento_id,
                     min(c.created_at) filter (where c.tipo = 'usuario' and c.user_id <> r.requerente_id)
                       as primeira_resposta,
                     max(c.created_at) as ultima_em
                from public.conversas c
                join public.requerimentos r on r.id = c.requerimento_id
               where r.tipo = 'mediacao' /*filtro*/
               group by c.requerimento_id
            ),
            propostas as (
              select distinct a.record_id as id
                from public.audit_log a
               where a.table_name = 'requerimentos' and a.new_data ->> 'resumo_conversa' is not null
            ),
            casos as (
              select r.id, r.condominio_id, r.requerente_id, r.requerido_id, r.unidade_requerida,
                     r.created_at as aberto_em,
                     case when r.status = 'encerrado' then coalesce(r.encerrado_at, r.updated_at) end as encerrado_em,
                     case
                       when r.status = 'encerrado' and (r.documento_final is not null
                            or r.requerente_concordou_em is not null or r.resumo_conversa is not null)
                         then 'ENCERRADO_COM_ACORDO'
                       when r.status = 'encerrado' then 'ENCERRADO_SEM_ACORDO'
                       when cv.primeira_resposta is null then 'AGUARDANDO_REQUERIDO_ACEITAR'
                       when r.resumo_conversa is not null then 'AGUARDANDO_REQUERIDO_PROPOSTA'
                       else 'AGUARDANDO_REQUERENTE_AVALIAR'
                     end as estado,
                     r.resumo_conversa is not null as com_proposta,
                     (r.resumo_conversa is not null or pp.id is not null) as proposta_no_historico,
                     cv.primeira_resposta as respondido_em,
                     greatest(r.created_at, cv.ultima_em, r.requerente_concordou_em, r.requerido_concordou_em)
                       as vez_desde
                from public.requerimentos r
                left join conv cv on cv.requerimento_id = r.id
                left join propostas pp on pp.id = r.id
               where r.tipo = 'mediacao' /*filtro*/
            )
            select k.*,
                   case
                     when k.unidade_requerida is not null then null
                     when exists (select 1 from casos o
                                   where o.condominio_id = k.condominio_id
                                     and o.requerente_id = k.requerente_id
                                     and o.unidade_requerida is not null
                                     and o.estado = 'ENCERRADO_SEM_ACORDO'
                                     and o.encerrado_em <= k.aberto_em
                                     and k.aberto_em <= o.encerrado_em + interval '3 days')
                       then 'LEVADO'
                     else 'DIRECIONADO'
                   end as origem
              from casos k
             order by k.aberto_em, k.id
            """;

    private final JdbcClient jdbc;

    public CasosRepo(JdbcClient jdbc) {
        this.jdbc = jdbc;
    }

    /** Todos os diálogos de mediação da carteira. */
    public List<Caso> todos() {
        return jdbc.sql(SQL.replace("/*filtro*/", "")).query(CasosRepo::caso).list();
    }

    public List<Caso> doCondominio(UUID condominioId) {
        return jdbc.sql(SQL.replace("/*filtro*/", "and r.condominio_id = :c"))
                .param("c", condominioId).query(CasosRepo::caso).list();
    }

    private static Caso caso(ResultSet rs, int n) throws SQLException {
        return new Caso(rs.getObject("id", UUID.class), rs.getObject("condominio_id", UUID.class),
                rs.getObject("requerente_id", UUID.class), rs.getObject("requerido_id", UUID.class),
                rs.getString("unidade_requerida"), Tempo.ts(rs, "aberto_em"), Tempo.ts(rs, "encerrado_em"),
                rs.getString("estado"), rs.getString("origem"), rs.getBoolean("com_proposta"),
                rs.getBoolean("proposta_no_historico"), Tempo.ts(rs, "respondido_em"), Tempo.ts(rs, "vez_desde"));
    }
}
