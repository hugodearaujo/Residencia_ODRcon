package com.hugodearaujo.painel.metricas;

import java.sql.Array;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.time.OffsetDateTime;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.UUID;

import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Repository;

/**
 * Números de cadastro por condomínio (unidades, moradores, síndicos, acessos) e os casos críticos
 * registrados pelo bot. Os diálogos ficam em {@link CasosRepo}; os chamados, no pacote suporte.
 */
@Repository
public class CarteiraRepo {

    /** Síndicos de cada condomínio: o principal (condominios.sindico_id) e os de condominio_sindicos. */
    public static final String SINDICOS_CTE = """
            sind as (
              select c.id as condominio_id, c.sindico_id as user_id
                from public.condominios c where c.sindico_id is not null
              union
              select cs.condominio_id, cs.user_id from public.condominio_sindicos cs
            )""";

    /** "Tem WhatsApp": o perfil tem telefone com DDD (10 dígitos ou mais). */
    static final String COM_WHATSAPP = "length(regexp_replace(coalesce(p.phone, ''), '\\D', '', 'g')) >= 10";

    /**
     * Unidades ativas de public.unidades; se o condomínio não tem nenhuma linha lá, as unidades
     * distintas das residências. Unidade com morador = alguma residência com o mesmo nome.
     * Moradores que usaram = moradores do condomínio que foram requerente ou requerido de um
     * diálogo de mediação nele (o síndico só conta se também morar lá).
     */
    private static final String BASE = """
            with uni as (
              select u.condominio_id, u.nome_numero as unidade from public.unidades u where u.ativo
              union
              select cr.condominio_id, cr.unidade from public.condomino_residencias cr
               where not exists (select 1 from public.unidades u where u.condominio_id = cr.condominio_id)
            ),
            ocupadas as (
              select distinct cr.condominio_id, cr.unidade from public.condomino_residencias cr
            ),
            uni_n as (
              select u.condominio_id, count(*) as unidades, count(o.unidade) as com_morador
                from uni u
                left join ocupadas o on o.condominio_id = u.condominio_id and o.unidade = u.unidade
               group by u.condominio_id
            ),
            mor as (
              select cr.condominio_id, count(distinct cr.user_id) as moradores,
                     count(distinct cr.user_id) filter (where /*whats*/) as com_whatsapp
                from public.condomino_residencias cr
                left join public.profiles p on p.user_id = cr.user_id
               group by cr.condominio_id
            ),
            partes as (
              select r.condominio_id, r.requerente_id as user_id
                from public.requerimentos r where r.tipo = 'mediacao'
              union
              select r.condominio_id, r.requerido_id
                from public.requerimentos r where r.tipo = 'mediacao' and r.requerido_id is not null
            ),
            usaram as (
              select cr.condominio_id, count(distinct cr.user_id) as n
                from public.condomino_residencias cr
                join partes pt on pt.condominio_id = cr.condominio_id and pt.user_id = cr.user_id
               group by cr.condominio_id
            ),
            /*sind*/,
            acesso as (
              select s.condominio_id, max(v.ultima_em) as ultimo
                from sind s
                join painel.visitas v on v.user_id = s.user_id and v.area = 'sindico'
               group by s.condominio_id
            )
            select c.id, c.nome, c.cidade, c.estado as uf, coalesce(c.created_at, c.updated_at) as desde,
                   coalesce(un.unidades, 0) as unidades, coalesce(un.com_morador, 0) as com_morador,
                   coalesce(mo.moradores, 0) as moradores, coalesce(mo.com_whatsapp, 0) as com_whatsapp,
                   coalesce(us.n, 0) as usaram, ac.ultimo as ultimo_acesso
              from public.condominios c
              left join uni_n un on un.condominio_id = c.id
              left join mor mo on mo.condominio_id = c.id
              left join usaram us on us.condominio_id = c.id
              left join acesso ac on ac.condominio_id = c.id
             where true /*filtro*/
             order by c.nome, c.id
            """.replace("/*whats*/", COM_WHATSAPP).replace("/*sind*/", SINDICOS_CTE);

    private final JdbcClient jdbc;

    public CarteiraRepo(JdbcClient jdbc) {
        this.jdbc = jdbc;
    }

    /** Cadastro de um condomínio. */
    public record Base(UUID id, String nome, String cidade, String uf, OffsetDateTime desde,
                       long unidades, long unidadesComMorador, long moradores, long moradoresComWhatsapp,
                       long moradoresQueUsaram, OffsetDateTime ultimoAcessoSindico) {
    }

    /** Um evento SOPHIA_CASO_CRITICO e os condomínios em que quem o disparou mora. */
    public record Critico(UUID id, OffsetDateTime em, String categoria, Set<UUID> condominios) {
    }

    public record Sindico(UUID userId, String nome) {
    }

    public List<Base> bases() {
        return jdbc.sql(BASE.replace("/*filtro*/", "")).query(CarteiraRepo::base).list();
    }

    public java.util.Optional<Base> base(UUID condominioId) {
        return jdbc.sql(BASE.replace("/*filtro*/", "and c.id = :c")).param("c", condominioId)
                .query(CarteiraRepo::base).optional();
    }

    /** Moradores distintos da carteira inteira (quem mora em dois condomínios conta uma vez). */
    public long[] moradoresDistintos() {
        return jdbc.sql("""
                select count(distinct cr.user_id) as moradores,
                       count(distinct cr.user_id) filter (where /*whats*/) as com_whatsapp
                  from public.condomino_residencias cr
                  left join public.profiles p on p.user_id = cr.user_id
                """.replace("/*whats*/", COM_WHATSAPP))
                .query((rs, n) -> new long[] {rs.getLong("moradores"), rs.getLong("com_whatsapp")}).single();
    }

    /**
     * Moradores que agiram desde {@code inicio}: abriram um diálogo ou mandaram mensagem num
     * diálogo de mediação do condomínio onde moram.
     */
    public long moradoresAtivosDesde(OffsetDateTime inicio) {
        return jdbc.sql("""
                with atos as (
                  select r.condominio_id, r.requerente_id as user_id
                    from public.requerimentos r
                   where r.tipo = 'mediacao' and r.created_at >= :inicio
                  union
                  select r.condominio_id, c.user_id
                    from public.conversas c
                    join public.requerimentos r on r.id = c.requerimento_id
                   where r.tipo = 'mediacao' and c.tipo = 'usuario' and c.created_at >= :inicio
                )
                select count(distinct a.user_id) from atos a
                 where exists (select 1 from public.condomino_residencias cr
                                where cr.condominio_id = a.condominio_id and cr.user_id = a.user_id)
                """).param("inicio", inicio).query(Long.class).single();
    }

    /** Síndicos de cada condomínio, com o nome do perfil (ou o e-mail, se não houver nome). */
    public Map<UUID, List<Sindico>> sindicosPorCondominio() {
        record Linha(UUID condominioId, Sindico sindico) {
        }
        Map<UUID, List<Sindico>> porCondominio = new LinkedHashMap<>();
        jdbc.sql("with " + SINDICOS_CTE + """

                select s.condominio_id, s.user_id,
                       coalesce(nullif(trim(p.full_name), ''), u.email, 'Síndico') as nome
                  from sind s
                  left join public.profiles p on p.user_id = s.user_id
                  left join auth.users u on u.id = s.user_id
                 order by nome, s.user_id
                """).query((rs, n) -> new Linha(rs.getObject("condominio_id", UUID.class),
                        new Sindico(rs.getObject("user_id", UUID.class), rs.getString("nome"))))
                .list()
                .forEach(l -> porCondominio.computeIfAbsent(l.condominioId(), k -> new ArrayList<>()).add(l.sindico()));
        return porCondominio;
    }

    /**
     * Casos críticos (security_events SOPHIA_CASO_CRITICO). A categoria vem do [...] da descrição
     * que o bot grava ("... bloqueada [crime]: motivo"); o motivo nunca sai daqui. O evento é do
     * condomínio em que mora quem o disparou (condomino_residencias).
     */
    public List<Critico> criticos() {
        return jdbc.sql(CRITICOS.replace("/*filtro*/", "")).query(CarteiraRepo::critico).list();
    }

    /** Os casos críticos de quem mora no condomínio. */
    public List<Critico> criticosDoCondominio(UUID condominioId) {
        return jdbc.sql(CRITICOS.replace("/*filtro*/", """
                and exists (select 1 from public.condomino_residencias x
                             where x.user_id = e.user_id and x.condominio_id = :c)"""))
                .param("c", condominioId).query(CarteiraRepo::critico).list();
    }

    private static final String CRITICOS = """
            select e.id, e.created_at,
                   lower(trim(coalesce(substring(e.event_description from '\\[([^\\]]+)\\]'), 'outro')))
                     as categoria,
                   array_remove(array_agg(distinct cr.condominio_id), null) as condominios
              from public.security_events e
              left join public.condomino_residencias cr on cr.user_id = e.user_id
             where e.event_type = 'SOPHIA_CASO_CRITICO' /*filtro*/
             group by e.id, e.created_at, e.event_description
            """;

    private static Critico critico(ResultSet rs, int n) throws SQLException {
        return new Critico(rs.getObject("id", UUID.class), Tempo.ts(rs, "created_at"), rs.getString("categoria"),
                uuids(rs.getArray("condominios")));
    }

    private static Set<UUID> uuids(Array array) throws SQLException {
        Set<UUID> ids = new HashSet<>();
        if (array != null) {
            for (Object o : (Object[]) array.getArray()) {
                ids.add(o instanceof UUID u ? u : UUID.fromString(o.toString()));
            }
        }
        return ids;
    }

    private static Base base(ResultSet rs, int n) throws SQLException {
        return new Base(rs.getObject("id", UUID.class), rs.getString("nome"), rs.getString("cidade"),
                rs.getString("uf"), Tempo.ts(rs, "desde"), rs.getLong("unidades"), rs.getLong("com_morador"),
                rs.getLong("moradores"), rs.getLong("com_whatsapp"), rs.getLong("usaram"),
                Tempo.ts(rs, "ultimo_acesso"));
    }
}
