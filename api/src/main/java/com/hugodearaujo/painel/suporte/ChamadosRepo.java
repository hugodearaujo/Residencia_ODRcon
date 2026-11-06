package com.hugodearaujo.painel.suporte;

import java.sql.ResultSet;
import java.sql.SQLException;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Repository;

import com.hugodearaujo.painel.comum.CondominioResumo;
import com.hugodearaujo.painel.metricas.Tempo;

/** Leitura e escrita de painel.chamados e painel.chamado_mensagens. */
@Repository
public class ChamadosRepo {

    private static final String SELECT = """
            select ch.id, ch.condominio_id, c.nome as condominio_nome, c.cidade, c.estado as uf, ch.aberto_por,
                   ch.assunto, ch.categoria, ch.status, ch.created_at, ch.atualizado_em, ch.resolvido_em,
                   ch.lido_sindico_em, ch.lido_odrcon_em,
                   ult.autor_papel as ultima_de, ult.created_at as ultima_em,
                   ms.ultima_sindico, ms.ultima_odrcon
              from painel.chamados ch
              join public.condominios c on c.id = ch.condominio_id
              left join lateral (
                select m.autor_papel, m.created_at from painel.chamado_mensagens m
                 where m.chamado_id = ch.id
                 order by m.created_at desc, m.id desc limit 1) ult on true
              left join lateral (
                select max(m.created_at) filter (where m.autor_papel = 'sindico') as ultima_sindico,
                       max(m.created_at) filter (where m.autor_papel = 'odrcon') as ultima_odrcon
                  from painel.chamado_mensagens m
                 where m.chamado_id = ch.id) ms on true
            """;

    private final JdbcClient jdbc;

    public ChamadosRepo(JdbcClient jdbc) {
        this.jdbc = jdbc;
    }

    /** Todos os chamados da carteira. */
    public List<Chamado> todos() {
        return jdbc.sql(SELECT + " order by ch.atualizado_em desc, ch.id").query(ChamadosRepo::chamado).list();
    }

    public List<Chamado> doCondominio(UUID condominioId) {
        return jdbc.sql(SELECT + " where ch.condominio_id = :c order by ch.atualizado_em desc, ch.id")
                .param("c", condominioId).query(ChamadosRepo::chamado).list();
    }

    public Optional<Chamado> chamado(UUID id) {
        return jdbc.sql(SELECT + " where ch.id = :id").param("id", id).query(ChamadosRepo::chamado).optional();
    }

    /** Mensagens em ordem; o nome é o do perfil de quem escreveu. */
    public List<ChamadoDetalhe.Mensagem> mensagens(UUID chamadoId) {
        return jdbc.sql("""
                select m.id, m.autor_papel, m.mensagem, m.created_at,
                       coalesce(nullif(trim(p.full_name), ''),
                                case when m.autor_papel = 'odrcon' then 'Equipe ODRCon' else 'Síndico' end) as autor_nome
                  from painel.chamado_mensagens m
                  left join public.profiles p on p.user_id = m.autor_id
                 where m.chamado_id = :id
                 order by m.created_at, m.id
                """).param("id", chamadoId)
                .query((rs, n) -> new ChamadoDetalhe.Mensagem(rs.getObject("id", UUID.class),
                        rs.getString("autor_papel"), rs.getString("autor_nome"), rs.getString("mensagem"),
                        Tempo.ts(rs, "created_at")))
                .list();
    }

    public ChamadoDetalhe.Pessoa pessoa(UUID userId) {
        return jdbc.sql("""
                select coalesce(nullif(trim(p.full_name), ''), u.email, 'Síndico') as nome, coalesce(u.email, '') as email
                  from (select cast(:u as uuid) as id) x
                  left join public.profiles p on p.user_id = x.id
                  left join auth.users u on u.id = x.id
                """).param("u", userId)
                .query((rs, n) -> new ChamadoDetalhe.Pessoa(rs.getString("nome"), rs.getString("email")))
                .single();
    }

    /** Cria o chamado já lido pelo síndico que o abriu; a primeira mensagem vai junto. */
    public UUID criar(UUID condominioId, UUID abertoPor, String assunto, String categoria, String mensagem) {
        UUID id = jdbc.sql("""
                insert into painel.chamados (condominio_id, aberto_por, assunto, categoria, lido_sindico_em)
                values (:c, :u, :assunto, :categoria, now())
                returning id
                """).param("c", condominioId).param("u", abertoPor).param("assunto", assunto)
                .param("categoria", categoria).query(UUID.class).single();
        inserirMensagem(id, abertoPor, Papel.SINDICO, mensagem);
        return id;
    }

    public void inserirMensagem(UUID chamadoId, UUID autor, Papel papel, String mensagem) {
        jdbc.sql("""
                insert into painel.chamado_mensagens (chamado_id, autor_id, autor_papel, mensagem)
                values (:id, :u, :papel, :mensagem)
                """).param("id", chamadoId).param("u", autor).param("papel", papel.valor())
                .param("mensagem", mensagem).update();
    }

    /** Resposta do síndico: lida por ele; um chamado resolvido volta a ficar aberto. */
    public void aposMensagemDoSindico(UUID chamadoId) {
        jdbc.sql("""
                update painel.chamados
                   set atualizado_em = now(), lido_sindico_em = now(),
                       resolvido_em = case when status = 'resolvido' then null else resolvido_em end,
                       status = case when status = 'resolvido' then 'aberto' else status end
                 where id = :id
                """).param("id", chamadoId).update();
    }

    /** Resposta da ODRCon: lida por ela; um chamado aberto passa a em atendimento. */
    public void aposMensagemDaOdrcon(UUID chamadoId) {
        jdbc.sql("""
                update painel.chamados
                   set atualizado_em = now(), lido_odrcon_em = now(),
                       status = case when status = 'aberto' then 'em_atendimento' else status end
                 where id = :id
                """).param("id", chamadoId).update();
    }

    /** Muda a situação; resolvido grava resolvido_em, qualquer outra limpa. */
    public void mudarStatus(UUID chamadoId, String status) {
        jdbc.sql("""
                update painel.chamados
                   set status = :s, atualizado_em = now(), lido_odrcon_em = now(),
                       resolvido_em = case when :s = 'resolvido' then now() else null end
                 where id = :id and status <> :s
                """).param("s", status).param("id", chamadoId).update();
    }

    public void marcarLido(UUID chamadoId, Papel quem) {
        String coluna = quem == Papel.SINDICO ? "lido_sindico_em" : "lido_odrcon_em";
        jdbc.sql("update painel.chamados set " + coluna + " = now() where id = :id").param("id", chamadoId).update();
    }

    private static Chamado chamado(ResultSet rs, int n) throws SQLException {
        return new Chamado(rs.getObject("id", UUID.class),
                CondominioResumo.de(rs.getObject("condominio_id", UUID.class), rs.getString("condominio_nome"),
                        rs.getString("cidade"), rs.getString("uf")),
                rs.getObject("aberto_por", UUID.class), rs.getString("assunto"), rs.getString("categoria"),
                rs.getString("status"), Tempo.ts(rs, "created_at"), Tempo.ts(rs, "atualizado_em"),
                Tempo.ts(rs, "resolvido_em"), Tempo.ts(rs, "lido_sindico_em"), Tempo.ts(rs, "lido_odrcon_em"),
                rs.getString("ultima_de"), Tempo.ts(rs, "ultima_em"), Tempo.ts(rs, "ultima_sindico"),
                Tempo.ts(rs, "ultima_odrcon"));
    }
}
