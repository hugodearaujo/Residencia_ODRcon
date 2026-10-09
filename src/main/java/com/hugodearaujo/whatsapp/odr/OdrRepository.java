package com.hugodearaujo.whatsapp.odr;

import java.sql.ResultSet;
import java.sql.SQLException;
import java.time.OffsetDateTime;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import java.util.function.Supplier;

import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Repository;
import org.springframework.transaction.support.TransactionTemplate;

import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;

/**
 * Acesso às tabelas da ODRcom. As escritas reproduzem exatamente o que o portal faz em cada
 * tela, e rodam "como o usuário" (request.jwt.claims), para que auth.uid(), as RPCs e os
 * gatilhos de auditoria deles enxerguem quem agiu, como se fosse pelo portal.
 */
@Repository
public class OdrRepository {

    private static final String MORADOR_SQL = """
            select cr.id as residencia_id, p.user_id, p.full_name, p.phone,
                   c.id as condominio_id, c.nome as condominio_nome, cr.unidade,
                   (select u.tipo::text from public.unidades u
                     where u.condominio_id = cr.condominio_id and u.nome_numero = cr.unidade
                     limit 1) as tipo_unidade
              from public.condomino_residencias cr
              join public.profiles p on p.user_id = cr.user_id
              join public.condominios c on c.id = cr.condominio_id
            """;

    private final JdbcClient jdbc;
    private final TransactionTemplate tx;
    private final ObjectMapper json;

    public OdrRepository(JdbcClient jdbc, TransactionTemplate tx, ObjectMapper json) {
        this.jdbc = jdbc;
        this.tx = tx;
        this.json = json;
    }

    // ---------- cadastro ----------

    /** Todas as residências cujo morador tem este telefone. Vazio = número desconhecido. */
    public List<Morador> moradoresPorTelefone(String telefone) {
        String canonico = Telefones.canonico(telefone);
        return jdbc.sql(MORADOR_SQL + """
                 where p.phone is not null
                   and right(regexp_replace(p.phone, '\\D', '', 'g'), 8) = :fim
                 order by c.nome, cr.unidade
                """)
                .param("fim", Telefones.final8(telefone))
                .query(this::mapearMorador).list()
                .stream().filter(m -> Telefones.canonico(m.telefone()).equals(canonico)).toList();
    }

    public List<Morador> moradoresDaUnidade(UUID condominioId, String unidade) {
        return jdbc.sql(MORADOR_SQL + " where cr.condominio_id = :c and cr.unidade = :u order by cr.created_at")
                .param("c", condominioId).param("u", unidade)
                .query(this::mapearMorador).list();
    }

    public List<Morador> residenciasDoUsuario(UUID userId, UUID condominioId) {
        return jdbc.sql(MORADOR_SQL + " where cr.user_id = :u and cr.condominio_id = :c order by cr.created_at")
                .param("u", userId).param("c", condominioId)
                .query(this::mapearMorador).list();
    }

    public List<Unidade> unidades(UUID condominioId) {
        return jdbc.sql("""
                select nome_numero, tipo::text from public.unidades
                 where condominio_id = :c and ativo order by length(nome_numero), nome_numero
                """)
                .param("c", condominioId)
                .query((rs, n) -> new Unidade(rs.getString(1), rs.getString(2))).list();
    }

    public List<Documento> documentos(UUID condominioId) {
        return jdbc.sql("select titulo, conteudo, tipo::text from public.documentos where condominio_id = :c and ativo")
                .param("c", condominioId)
                .query((rs, n) -> new Documento(rs.getString(1), rs.getString(2), rs.getString(3))).list();
    }

    public Condominio condominio(UUID id) {
        return jdbc.sql("select nome, endereco, cnpj, cidade from public.condominios where id = :id")
                .param("id", id)
                .query((rs, n) -> new Condominio(rs.getString(1), rs.getString(2), rs.getString(3), rs.getString(4)))
                .single();
    }

    /** condominios.sindico_id (o síndico principal). */
    public Optional<UUID> sindicoDe(UUID condominioId) {
        return jdbc.sql("select sindico_id from public.condominios where id = :c")
                .param("c", condominioId)
                .query((rs, n) -> rs.getObject(1, UUID.class)).list().stream()
                .filter(java.util.Objects::nonNull).findFirst();
    }

    public String nomeDoUsuario(UUID userId) {
        if (userId == null) {
            return null;
        }
        return jdbc.sql("select full_name from public.profiles where user_id = :u")
                .param("u", userId).query(String.class).optional().orElse(null);
    }

    // ---------- requerimentos ----------

    public Optional<Requerimento> requerimento(UUID id) {
        return jdbc.sql("select * from public.requerimentos where id = :id")
                .param("id", id).query(this::mapearRequerimento).optional();
    }

    public List<ConversaCaso> conversas(UUID requerimentoId) {
        return jdbc.sql("""
                select user_id, mensagem, tipo, created_at from public.conversas
                 where requerimento_id = :r order by created_at
                """)
                .param("r", requerimentoId)
                .query((rs, n) -> new ConversaCaso(rs.getObject(1, UUID.class), rs.getString(2),
                        rs.getString(3), rs.getObject(4, OffsetDateTime.class)))
                .list();
    }

    /** Casos em que esta residência é parte (reclamou ou foi reclamada), mais recentes primeiro. */
    public List<Requerimento> casosDo(Morador m) {
        return jdbc.sql("""
                select * from public.requerimentos
                 where condominio_id = :c and tipo = 'mediacao'
                   and (requerente_id = :u or requerido_id = :u
                        or (requerido_id is null and unidade_requerida = :unid))
                 order by created_at desc limit 10
                """)
                .param("c", m.condominioId()).param("u", m.userId()).param("unid", m.unidade())
                .query(this::mapearRequerimento).list();
    }

    /** Tela [5] do portal: cria o requerimento exatamente com os campos do SophiaIntroDialog. */
    public UUID criarRequerimento(Morador requerente, String unidadeRequerida, String descricao) {
        return comoUsuario(requerente.userId(), () -> jdbc.sql("""
                insert into public.requerimentos
                  (tipo, titulo, descricao, requerente_id, requerido_id, unidade_requerida, condominio_id, status)
                values ('mediacao', 'Diálogo iniciado pela SophIA', :descricao, :requerente,
                        public.get_user_id_from_unidade(:c, :unid), :unid, :c, 'aberto')
                returning id
                """)
                .param("descricao", descricao).param("requerente", requerente.userId())
                .param("c", requerente.condominioId()).param("unid", unidadeRequerida)
                .query(UUID.class).single());
    }

    /** Tela [2] "direcionar ao síndico": o síndico vira o requerido e não há unidade requerida. */
    public UUID criarRequerimentoComSindico(Morador requerente, UUID sindicoId, String descricao) {
        return comoUsuario(requerente.userId(), () -> jdbc.sql("""
                insert into public.requerimentos
                  (tipo, titulo, descricao, requerente_id, requerido_id, unidade_requerida, condominio_id, status)
                values ('mediacao', 'Diálogo com Síndico iniciado pela SophIA', :descricao, :requerente,
                        :sindico, null, :c, 'aberto')
                returning id
                """)
                .param("descricao", descricao).param("requerente", requerente.userId())
                .param("sindico", sindicoId).param("c", requerente.condominioId())
                .query(UUID.class).single());
    }

    /** Resposta do requerido (handleAcceptDialogue -> addConversa, 1ª conversa: inserção direta). */
    public void inserirResposta(UUID requerimentoId, UUID userId, String mensagem) {
        comoUsuario(userId, () -> jdbc.sql("""
                insert into public.conversas (requerimento_id, user_id, mensagem, tipo, ia_ativa)
                values (:r, :u, :m, 'usuario', false)
                """)
                .param("r", requerimentoId).param("u", userId).param("m", mensagem).update());
    }

    /** Telas [6]-Não, [13]-Não e [15]-Não: encerra sem acordo (a [15] também limpa a proposta). */
    public boolean encerrarSemAcordo(UUID requerimentoId, UUID userId, boolean limparProposta) {
        String sql = "update public.requerimentos set status = 'encerrado', encerrado_at = now()"
                + (limparProposta ? ", resumo_conversa = null" : "")
                + " where id = :id and status <> 'encerrado'";
        return comoUsuario(userId, () -> jdbc.sql(sql).param("id", requerimentoId).update()) > 0;
    }

    /** Tela [10]-Sim (handleResponseSatisfied). */
    public boolean requerenteSatisfeito(UUID requerimentoId, UUID userId) {
        return comoUsuario(userId, () -> jdbc.sql("""
                update public.requerimentos
                   set status = 'encerrado', requerente_concordou_em = now(), encerrado_at = now()
                 where id = :id and status in ('aberto', 'aguardando_confirmacao_requerente')
                """).param("id", requerimentoId).update()) > 0;
    }

    /** Tela [13]-Sim (handleProposalAccept): a proposta fica guardada em resumo_conversa. */
    public boolean salvarProposta(UUID requerimentoId, UUID userId, String proposta) {
        return comoUsuario(userId, () -> jdbc.sql("""
                update public.requerimentos set resumo_conversa = :p where id = :id and status = 'aberto'
                """).param("p", proposta).param("id", requerimentoId).update()) > 0;
    }

    /** Tela [15]-Sim: mesma RPC que o portal chama, com auth.uid() = requerido. */
    public void concordarComProposta(UUID requerimentoId, UUID userId) {
        String resultado = comoUsuario(userId, () -> jdbc.sql(
                        "select public.registrar_concordancia_proposta_requerido(:id)::text")
                .param("id", requerimentoId).query(String.class).single());
        JsonNode r = json.readTree(resultado);
        if (r.has("error") || (r.has("success") && !r.get("success").asBoolean())) {
            throw new IllegalStateException("registrar_concordancia_proposta_requerido: " + resultado);
        }
    }

    /** Deixa rastro do caso crítico em security_events, pela mesma função que as RPCs deles usam. */
    public void registrarCasoCritico(UUID userId, String descricao) {
        comoUsuario(userId, () -> jdbc.sql("select 1 from public.log_security_event('SOPHIA_CASO_CRITICO', :d)")
                .param("d", descricao).query((rs, n) -> 1).list());
    }

    /** O que o generate-agreement grava. */
    public void salvarTermo(UUID requerimentoId, String termo) {
        jdbc.sql("update public.requerimentos set documento_final = :t where id = :id")
                .param("t", termo).param("id", requerimentoId).update();
    }

    // ---------- infraestrutura ----------

    private <T> T comoUsuario(UUID userId, Supplier<T> acao) {
        return tx.execute(status -> {
            jdbc.sql("select set_config('request.jwt.claims', :c, true)")
                    .param("c", "{\"sub\":\"" + userId + "\",\"role\":\"authenticated\"}")
                    .query(String.class).single();
            return acao.get();
        });
    }

    private Morador mapearMorador(ResultSet rs, int n) throws SQLException {
        return new Morador(rs.getObject("residencia_id", UUID.class), rs.getObject("user_id", UUID.class),
                rs.getString("full_name"), rs.getString("phone"), rs.getObject("condominio_id", UUID.class),
                rs.getString("condominio_nome"), rs.getString("unidade"), rs.getString("tipo_unidade"));
    }

    private Requerimento mapearRequerimento(ResultSet rs, int n) throws SQLException {
        return new Requerimento(rs.getObject("id", UUID.class), rs.getObject("condominio_id", UUID.class),
                rs.getObject("requerente_id", UUID.class), rs.getObject("requerido_id", UUID.class),
                rs.getString("unidade_requerida"), rs.getString("titulo"), rs.getString("tipo"),
                rs.getString("descricao"), rs.getString("status"), rs.getString("resumo_conversa"),
                rs.getString("documento_final"), rs.getObject("requerente_concordou_em", OffsetDateTime.class),
                rs.getObject("requerido_concordou_em", OffsetDateTime.class),
                rs.getObject("created_at", OffsetDateTime.class));
    }
}
