package com.hugodearaujo.painel.dialogos;

import java.sql.ResultSet;
import java.sql.SQLException;
import java.time.OffsetDateTime;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;

import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Repository;

import com.hugodearaujo.painel.comum.EstadoSql;
import com.hugodearaujo.painel.comum.Fuso;

/**
 * Leituras dos casos (requerimentos de mediação) de um condomínio. As consultas de metadados não
 * leem texto nenhum (descrição, mensagens, proposta, termo): o texto só sai pelos métodos
 * {@code texto*}, que o serviço chama apenas quando as regras de privacidade do contrato permitem.
 */
@Repository
public class CasosRepository {

    /**
     * Diálogo com vizinho do mesmo morador que terminou sem acordo até 3 dias antes do caso {@code %1$s}
     * (só faz sentido para casos com o síndico). É a heurística do "levado ao síndico".
     */
    private static final String ORIGEM = """
            (select o.id from public.requerimentos o
              where o.condominio_id = %1$s.condominio_id and o.tipo = 'mediacao'
                and o.requerente_id = %1$s.requerente_id and o.unidade_requerida is not null
                and o.status = 'encerrado' and o.documento_final is null
                and o.requerente_concordou_em is null and o.resumo_conversa is null
                and coalesce(o.encerrado_at, o.updated_at) <= %1$s.created_at
                and coalesce(o.encerrado_at, o.updated_at) >= %1$s.created_at - interval '3 days'
              order by coalesce(o.encerrado_at, o.updated_at) desc, o.id
              limit 1)""";

    /** Metadados de cada caso, sem nenhum texto. Precisa de :cid. */
    private static final String BASE = """
            with base as (
              select r.id, r.condominio_id, r.requerente_id, r.requerido_id, r.unidade_requerida, r.created_at,
                     r.status, r.requerente_concordou_em, r.requerido_concordou_em,
                     (r.resumo_conversa is not null) as tem_proposta,
                     (r.documento_final is not null) as tem_documento,
                     case when r.status = 'encerrado' then coalesce(r.encerrado_at, r.updated_at) end as encerrado_em,
                     %s as estado,
                     %s as primeira_resposta,
                     (select max(c.created_at) from public.conversas c where c.requerimento_id = r.id) as ultima_conversa,
                     (select cr.unidade from public.condomino_residencias cr
                       where cr.user_id = r.requerente_id and cr.condominio_id = r.condominio_id
                       order by cr.created_at, cr.unidade limit 1) as unidade_requerente,
                     case when r.unidade_requerida is null then %s end as caso_origem_id
                from public.requerimentos r
               where r.condominio_id = :cid and r.tipo = 'mediacao'
            )
            select b.*,
                   case when b.status = 'encerrado' and b.primeira_resposta is null
                        then exists (select 1 from public.security_events se
                                      where se.event_type = 'SOPHIA_CASO_CRITICO'
                                        and position(b.id::text in se.event_description) > 0)
                        else false end as pela_sophia,
                   count(*) over () as total
              from base b
            """.formatted(EstadoSql.ESTADO, EstadoSql.PRIMEIRA_RESPOSTA, ORIGEM.formatted("r"));

    /** Um caso, só com metadados. */
    public record Caso(UUID id, UUID requerenteId, UUID requeridoId, String unidadeRequerida,
                       OffsetDateTime criadoEm, String status,
                       OffsetDateTime requerenteConcordouEm, OffsetDateTime requeridoConcordouEm,
                       boolean temProposta, boolean temDocumento, OffsetDateTime encerradoEm, Estado estado,
                       OffsetDateTime primeiraResposta, OffsetDateTime ultimaConversa, String unidadeRequerente,
                       UUID casoOrigemId, boolean pelaSophia) {

        /** Diálogo com o síndico: sem unidade requerida, o síndico é o requerido. */
        public boolean comSindico() {
            return unidadeRequerida == null;
        }

        public boolean parte(UUID userId) {
            return userId.equals(requerenteId) || userId.equals(requeridoId);
        }

        public OffsetDateTime atualizadoEm() {
            OffsetDateTime m = criadoEm;
            for (OffsetDateTime t : new OffsetDateTime[] {ultimaConversa, encerradoEm, requerenteConcordouEm,
                    requeridoConcordouEm}) {
                if (t != null && t.isAfter(m)) {
                    m = t;
                }
            }
            return m;
        }
    }

    /** Filtros da lista. Nulos/vazios não filtram. */
    public record Filtro(List<Estado> estados, String tipo, String mes, String unidade) {
    }

    public record Resultado(List<Caso> casos, long total) {
    }

    /** Hora e autor (sem o texto) de cada mensagem de usuário do caso, em ordem. */
    public record MensagemMeta(UUID autor, OffsetDateTime em) {
    }

    /** Mensagem com texto: só para quem é parte. */
    public record MensagemTexto(UUID autor, String texto, OffsetDateTime em) {
    }

    public record TextoDoCaso(String descricao, String proposta) {
    }

    private final JdbcClient jdbc;

    public CasosRepository(JdbcClient jdbc) {
        this.jdbc = jdbc;
    }

    public Resultado listar(UUID cid, Filtro f, int pagina, int tamanho) {
        List<String> onde = new ArrayList<>();
        Map<String, Object> params = new HashMap<>();
        params.put("cid", cid);
        if (f.estados() != null && !f.estados().isEmpty()) {
            onde.add("b.estado in (:estados)");
            params.put("estados", f.estados().stream().map(Enum::name).toList());
        }
        if ("VIZINHO".equals(f.tipo())) {
            onde.add("b.unidade_requerida is not null");
        } else if ("SINDICO".equals(f.tipo())) {
            onde.add("b.unidade_requerida is null");
        }
        if (f.mes() != null) {
            onde.add("(to_char(b.created_at at time zone '" + Fuso.SQL + "', 'YYYY-MM') = :mes"
                    + " or to_char(b.encerrado_em at time zone '" + Fuso.SQL + "', 'YYYY-MM') = :mes)");
            params.put("mes", f.mes());
        }
        if (f.unidade() != null) {
            onde.add("(lower(b.unidade_requerente) = lower(:unidade) or lower(b.unidade_requerida) = lower(:unidade))");
            params.put("unidade", f.unidade());
        }
        String sql = BASE + (onde.isEmpty() ? "" : " where " + String.join(" and ", onde))
                + " order by b.created_at desc, b.id desc limit :lim offset :off";
        params.put("lim", tamanho);
        params.put("off", (long) (pagina - 1) * tamanho);
        long[] total = {0};
        List<Caso> casos = jdbc.sql(sql).params(params).query((rs, n) -> {
            total[0] = rs.getLong("total");
            return caso(rs);
        }).list();
        if (casos.isEmpty() && pagina > 1) {
            // página depois do fim: o total vem da primeira página
            return new Resultado(List.of(), listar(cid, f, 1, 1).total());
        }
        return new Resultado(casos, total[0]);
    }

    public Optional<Caso> caso(UUID cid, UUID id) {
        return jdbc.sql(BASE + " where b.id = :id").param("cid", cid).param("id", id)
                .query((rs, n) -> caso(rs)).optional();
    }

    /** Casos com o síndico em que {@code sindicoId} é o requerido: abertos e os encerrados há até 30 dias. */
    public List<Caso> comSindico(UUID cid, UUID sindicoId) {
        return jdbc.sql(BASE + """
                 where b.unidade_requerida is null and b.requerido_id = :eu
                   and (b.status <> 'encerrado' or b.encerrado_em >= now() - interval '30 days')
                """).param("cid", cid).param("eu", sindicoId)
                .query((rs, n) -> caso(rs)).list();
    }

    public List<MensagemMeta> mensagensMeta(UUID casoId) {
        return jdbc.sql("""
                select user_id, created_at from public.conversas
                 where requerimento_id = :id and tipo = 'usuario' order by created_at, id
                """).param("id", casoId)
                .query((rs, n) -> new MensagemMeta(rs.getObject(1, UUID.class), rs.getObject(2, OffsetDateTime.class)))
                .list();
    }

    /**
     * Quando a SophIA guardou a proposta (resumo_conversa passou de vazio a preenchido), pelo audit_log
     * da ODRCon. Lê só a hora.
     */
    public Optional<OffsetDateTime> propostaEm(UUID casoId) {
        return jdbc.sql("""
                select min(a.created_at) from public.audit_log a
                 where a.table_name = 'requerimentos' and a.record_id = :id and a.action = 'UPDATE'
                   and (a.old_data->>'resumo_conversa') is null and (a.new_data->>'resumo_conversa') is not null
                """).param("id", casoId)
                .query((rs, n) -> rs.getObject(1, OffsetDateTime.class)).optional();
    }

    /** O caso com o síndico que foi aberto a partir deste diálogo sem acordo (mesma heurística de ORIGEM). */
    public Optional<Caso> levadoAoSindico(UUID cid, Caso origem) {
        if (origem.comSindico() || origem.estado() != Estado.ENCERRADO_SEM_ACORDO || origem.encerradoEm() == null) {
            return Optional.empty();
        }
        return jdbc.sql(BASE + """
                 where b.unidade_requerida is null and b.requerente_id = :requerente
                   and b.created_at >= :encerrado and b.created_at <= :encerrado + interval '3 days'
                   and b.caso_origem_id = :origem
                 order by b.created_at, b.id limit 1
                """).param("cid", cid).param("requerente", origem.requerenteId())
                .param("encerrado", origem.encerradoEm()).param("origem", origem.id())
                .query((rs, n) -> caso(rs)).optional();
    }

    /** nome_numero → tipo (Apartamento, Casa, Outro), para os rótulos "Apto 101", "Casa 3". */
    public Map<String, String> tiposDeUnidade(UUID cid) {
        Map<String, String> tipos = new HashMap<>();
        jdbc.sql("select nome_numero, tipo::text from public.unidades where condominio_id = :cid")
                .param("cid", cid)
                .query((rs, n) -> tipos.put(rs.getString(1), rs.getString(2))).list();
        return tipos;
    }

    public Map<UUID, String> nomes(List<UUID> userIds) {
        Map<UUID, String> nomes = new HashMap<>();
        if (userIds.isEmpty()) {
            return nomes;
        }
        jdbc.sql("select user_id, full_name from public.profiles where user_id in (:ids)")
                .param("ids", userIds)
                .query((rs, n) -> nomes.put(rs.getObject(1, UUID.class), rs.getString(2))).list();
        return nomes;
    }

    // ---------- texto: só chamar quando o contrato permite ----------

    /** Termo de acordo (documento_final). Só para ENCERRADO_COM_ACORDO. */
    public String textoTermoDeAcordo(UUID casoId) {
        return jdbc.sql("select documento_final from public.requerimentos where id = :id")
                .param("id", casoId).query(String.class).optional().orElse(null);
    }

    /** Descrição e proposta. Só quando o síndico é parte. */
    public TextoDoCaso textoDoCaso(UUID casoId) {
        return jdbc.sql("select descricao, resumo_conversa from public.requerimentos where id = :id")
                .param("id", casoId)
                .query((rs, n) -> new TextoDoCaso(rs.getString(1), rs.getString(2))).single();
    }

    /** Descrições de vários casos. Só para casos em que o síndico é parte. */
    public Map<UUID, String> textoDescricoes(List<UUID> casoIds) {
        Map<UUID, String> d = new HashMap<>();
        if (casoIds.isEmpty()) {
            return d;
        }
        jdbc.sql("select id, descricao from public.requerimentos where id in (:ids)")
                .param("ids", casoIds)
                .query((rs, n) -> d.put(rs.getObject(1, UUID.class), rs.getString(2))).list();
        return d;
    }

    /** Mensagens com texto (o texto moderado que a outra parte recebeu). Só quando o síndico é parte. */
    public List<MensagemTexto> textoMensagens(UUID casoId) {
        return jdbc.sql("""
                select user_id, mensagem, created_at from public.conversas
                 where requerimento_id = :id and tipo = 'usuario' order by created_at, id
                """).param("id", casoId)
                .query((rs, n) -> new MensagemTexto(rs.getObject(1, UUID.class), rs.getString(2),
                        rs.getObject(3, OffsetDateTime.class)))
                .list();
    }

    private static Caso caso(ResultSet rs) throws SQLException {
        return new Caso(rs.getObject("id", UUID.class), rs.getObject("requerente_id", UUID.class),
                rs.getObject("requerido_id", UUID.class), rs.getString("unidade_requerida"),
                rs.getObject("created_at", OffsetDateTime.class), rs.getString("status"),
                rs.getObject("requerente_concordou_em", OffsetDateTime.class),
                rs.getObject("requerido_concordou_em", OffsetDateTime.class),
                rs.getBoolean("tem_proposta"), rs.getBoolean("tem_documento"),
                rs.getObject("encerrado_em", OffsetDateTime.class), Estado.valueOf(rs.getString("estado")),
                rs.getObject("primeira_resposta", OffsetDateTime.class),
                rs.getObject("ultima_conversa", OffsetDateTime.class), rs.getString("unidade_requerente"),
                rs.getObject("caso_origem_id", UUID.class), rs.getBoolean("pela_sophia"));
    }
}
