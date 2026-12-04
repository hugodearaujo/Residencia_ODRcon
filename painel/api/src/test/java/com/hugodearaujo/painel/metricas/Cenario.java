package com.hugodearaujo.painel.metricas;

import java.time.OffsetDateTime;
import java.time.YearMonth;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

import org.springframework.jdbc.core.simple.JdbcClient;

/**
 * Dois condomínios descartáveis para os testes da api-b (nunca o condomínio real de teste):
 *
 * <p>T1 "movimentado" (criado há 300 dias): unidades 101, 102, 201, 202, 301 ativas e 302 inativa;
 * moradores P1 (101, com telefone), P2 (102, com telefone), P3 (201, sem telefone), P4 (101, com
 * telefone); síndico S (não mora lá). Adesão 3/5.
 *
 * <p>Diálogos no mês M (6 meses atrás) e M-1, fora das janelas de 30/90 dias:
 * C1 P1→102 respondido, acordo em 24 h (sem proposta); C2 P2→201 respondido, acordo com proposta em 48 h;
 * C3 P3→101 sem resposta, encerrado sem acordo dia 15; C4 P3→síndico dia 16 (LEVADO, aberto, vez do síndico);
 * C5 P1→síndico (DIRECIONADO, síndico respondeu, vez do morador); C6 (M-1) P4→102 acordo em 24 h;
 * C7 aberto em M-1, encerrado sem acordo em M.
 *
 * <p>Diálogos nos últimos 30 dias: C8 P2→101 sem resposta, sem acordo; C9 P4→102 respondido, proposta
 * recusada (resumo gravado e depois limpo, como o bot faz), sem acordo; C10 P1→201 acordo em 24 h;
 * C11 P3→102 acordo com proposta em 48 h; C12 P2→201 sem resposta, sem acordo; C13 P1→102 respondido,
 * sem acordo; C14 P4→201 aberto sem resposta; C15 P2→síndico há 7 dias (DIRECIONADO, vez do síndico);
 * C16 P1→síndico logo depois do C13 (LEVADO, proposta, vez do síndico).
 *
 * <p>Chamados de T1: CH1 do síndico há 3 dias sem resposta; CH2 respondido pela ODRCon (há 9 dias e
 * há 1 dia), nunca aberto pelo síndico; CH3 resolvido e já lido. Casos críticos: P2 [crime] há 4 dias,
 * P2 [violencia] há 40 dias, P3 [crime] no mês M. Visita anterior do síndico: há 4 dias.
 *
 * <p>T2 "parado" (criado há 60 dias): 10 unidades, um morador P5 sem telefone, nenhum diálogo.
 */
public class Cenario {

    public final UUID t1 = UUID.randomUUID();
    public final UUID t2 = UUID.randomUUID();
    public final UUID p1 = UUID.randomUUID();
    public final UUID p2 = UUID.randomUUID();
    public final UUID p3 = UUID.randomUUID();
    public final UUID p4 = UUID.randomUUID();
    public final UUID p5 = UUID.randomUUID();
    public final UUID s = UUID.randomUUID();

    public final OffsetDateTime agora = Tempo.agora();
    /** Mês dos diálogos antigos: 6 meses atrás, fora das janelas de 30 e 90 dias. */
    public final YearMonth m = Tempo.mesAtual().minusMonths(6);

    public final List<UUID> casos = new ArrayList<>();
    public final List<UUID> eventos = new ArrayList<>();
    public UUID c4;
    public OffsetDateTime c4AbertoEm;
    public UUID ch1;
    public UUID ch2;
    public UUID ch3;

    private final JdbcClient jdbc;

    public Cenario(JdbcClient jdbc) {
        this.jdbc = jdbc;
    }

    public List<UUID> usuarios() {
        return List.of(p1, p2, p3, p4, p5, s);
    }

    /** Dia/hora no mês M (offset = meses antes de M), no fuso de Sergipe. */
    OffsetDateTime emM(int mesesAntes, int dia, int hora) {
        return Tempo.inicioDoMes(m.minusMonths(mesesAntes)).plusDays(dia - 1L).plusHours(hora);
    }

    OffsetDateTime diasAtras(double dias) {
        return agora.minusSeconds((long) (dias * 86_400));
    }

    public Cenario criar() {
        condominio(t1, "Teste api-b Movimentado", agora.minusDays(300), s);
        condominio(t2, "Teste api-b Parado", agora.minusDays(60), null);
        for (String u : List.of("101", "102", "201", "202", "301")) {
            unidade(t1, u, true);
        }
        unidade(t1, "302", false);
        for (int i = 1; i <= 10; i++) {
            unidade(t2, "A-" + (100 + i), true);
        }
        perfil(p1, "Morador Um", "(79) 99999-0001");
        perfil(p2, "Morador Dois", "79999990002");
        perfil(p3, "Morador Três", null);
        perfil(p4, "Morador Quatro", "+55 79 99999-0004");
        perfil(p5, "Morador Cinco", null);
        perfil(s, "Síndico Teste api-b", "(79) 99999-0009");
        jdbc.sql("insert into public.user_roles (user_id, role) values (:u, 'sindico')").param("u", s).update();
        residencia(t1, p1, "101");
        residencia(t1, p2, "102");
        residencia(t1, p3, "201");
        residencia(t1, p4, "101");
        residencia(t2, p5, "A-101");

        // ---- mês M e M-1 ----
        UUID c1 = caso(p1, p2, "102", emM(0, 5, 10));
        resposta(c1, p2, emM(0, 5, 12));
        encerrarComAcordo(c1, emM(0, 6, 10), false);
        UUID c2 = caso(p2, p3, "201", emM(0, 8, 10));
        resposta(c2, p3, emM(0, 8, 11));
        encerrarComAcordo(c2, emM(0, 10, 10), true);
        UUID c3 = caso(p3, p1, "101", emM(0, 12, 10));
        encerrarSemAcordo(c3, emM(0, 15, 10));
        c4AbertoEm = emM(0, 16, 10);
        c4 = caso(p3, s, null, c4AbertoEm);
        UUID c5 = caso(p1, s, null, emM(0, 20, 10));
        resposta(c5, s, emM(0, 20, 15));
        UUID c6 = caso(p4, p2, "102", emM(1, 10, 10));
        resposta(c6, p2, emM(1, 10, 18));
        encerrarComAcordo(c6, emM(1, 11, 10), false);
        UUID c7 = caso(p1, p3, "201", emM(1, 20, 10));
        resposta(c7, p3, emM(1, 20, 12));
        encerrarSemAcordo(c7, emM(0, 2, 10));

        // ---- últimos 30 dias ----
        UUID c8 = caso(p2, p1, "101", diasAtras(20));
        encerrarSemAcordo(c8, diasAtras(18));
        UUID c9 = caso(p4, p2, "102", diasAtras(15));
        resposta(c9, p2, diasAtras(15).plusHours(1));
        jdbc.sql("update public.requerimentos set resumo_conversa = 'Proposta de teste' where id = :id")
                .param("id", c9).update();
        jdbc.sql("update public.requerimentos set resumo_conversa = null where id = :id").param("id", c9).update();
        encerrarSemAcordo(c9, diasAtras(14));
        UUID c10 = caso(p1, p3, "201", diasAtras(12));
        resposta(c10, p3, diasAtras(12).plusHours(2));
        encerrarComAcordo(c10, diasAtras(11), false);
        UUID c11 = caso(p3, p2, "102", diasAtras(10));
        resposta(c11, p2, diasAtras(10).plusHours(1));
        encerrarComAcordo(c11, diasAtras(8), true);
        UUID c12 = caso(p2, p3, "201", diasAtras(6));
        encerrarSemAcordo(c12, diasAtras(5));
        UUID c13 = caso(p1, p2, "102", diasAtras(3));
        resposta(c13, p2, diasAtras(3).plusHours(1));
        encerrarSemAcordo(c13, diasAtras(2).minusHours(2));
        caso(p4, p3, "201", diasAtras(1));
        caso(p2, s, null, diasAtras(7));
        UUID c16 = caso(p1, s, null, diasAtras(2));
        resposta(c16, s, diasAtras(2).plusHours(1));
        jdbc.sql("update public.requerimentos set resumo_conversa = 'Proposta de teste' where id = :id")
                .param("id", c16).update();

        // ---- chamados ----
        ch1 = chamado("Dúvida sem resposta", "aberto", diasAtras(3), null, null, null);
        mensagem(ch1, s, "sindico", diasAtras(3));
        ch2 = chamado("Problema respondido", "em_atendimento", diasAtras(10), null, null, diasAtras(9));
        mensagem(ch2, s, "sindico", diasAtras(10));
        mensagem(ch2, UUID.randomUUID(), "odrcon", diasAtras(9));
        mensagem(ch2, UUID.randomUUID(), "odrcon", diasAtras(1));
        ch3 = chamado("Resolvido e lido", "resolvido", diasAtras(22), diasAtras(20), diasAtras(19), diasAtras(20));
        mensagem(ch3, s, "sindico", diasAtras(22));
        mensagem(ch3, UUID.randomUUID(), "odrcon", diasAtras(21));

        // ---- casos críticos e visita ----
        critico(p2, "Reclamação de Apto 102 bloqueada [crime]: motivo de teste", diasAtras(4));
        critico(p2, "Resposta de Apto 102 no caso x bloqueada [violencia]: motivo de teste", diasAtras(40));
        critico(p3, "Reclamação de Apto 201 bloqueada [crime]: motivo de teste", emM(0, 3, 9));
        jdbc.sql("""
                insert into painel.visitas (user_id, area, anterior_em, ultima_em) values (:u, 'sindico', :a, :b)
                """).param("u", s).param("a", diasAtras(4)).param("b", agora).update();
        return this;
    }

    /**
     * Só o T1 (unidades 101 e 102, P1 e P2 morando nelas, síndico S), sem nenhum diálogo: o teste
     * abre os seus com {@link #caso} nos instantes que quer conferir e conta janelas exatas.
     */
    public Cenario criarSemDialogos() {
        condominio(t1, "Teste api-b Comparação", agora.minusDays(400), s);
        unidade(t1, "101", true);
        unidade(t1, "102", true);
        perfil(p1, "Morador Um", "(79) 99999-0001");
        perfil(p2, "Morador Dois", "79999990002");
        perfil(s, "Síndico Teste api-b", "(79) 99999-0009");
        jdbc.sql("insert into public.user_roles (user_id, role) values (:u, 'sindico')").param("u", s).update();
        residencia(t1, p1, "101");
        residencia(t1, p2, "102");
        return this;
    }

    /** Apaga tudo o que o cenário criou, inclusive o que os gatilhos da ODRCon gravaram no audit_log. */
    public void apagar() {
        List<UUID> usuarios = usuarios();
        List<String> textos = usuarios.stream().map(UUID::toString).toList();
        jdbc.sql("delete from painel.visitas where user_id in (:u)").param("u", usuarios).update();
        if (!eventos.isEmpty()) {
            jdbc.sql("delete from public.security_events where id in (:e)").param("e", eventos).update();
        }
        jdbc.sql("delete from public.condominios where id in (:a, :b)").param("a", t1).param("b", t2).update();
        jdbc.sql("delete from public.user_roles where user_id in (:u)").param("u", usuarios).update();
        jdbc.sql("delete from public.profiles where user_id in (:u)").param("u", usuarios).update();
        jdbc.sql("""
                delete from public.audit_log
                 where condominio_id in (:a, :b) or record_id in (:a, :b)
                    or (table_name = 'profiles' and coalesce(new_data, old_data) ->> 'user_id' in (:u))
                """).param("a", t1).param("b", t2).param("u", textos).update();
    }

    // ---------- inserções ----------

    private void condominio(UUID id, String nome, OffsetDateTime criado, UUID sindico) {
        jdbc.sql("""
                insert into public.condominios (id, nome, endereco, responsavel, telefone, cidade, estado,
                                                sindico_id, created_at, updated_at)
                values (:id, :nome, 'Rua de Teste, 1', 'Responsável Teste', '(79) 3000-0000', 'Aracaju', 'SE',
                        :s, :c, :c)
                """).param("id", id).param("nome", nome).param("s", sindico).param("c", criado).update();
    }

    private void unidade(UUID condominio, String nome, boolean ativa) {
        jdbc.sql("""
                insert into public.unidades (condominio_id, nome_numero, tipo, ativo)
                values (:c, :n, 'Apartamento', :a)
                """).param("c", condominio).param("n", nome).param("a", ativa).update();
    }

    private void perfil(UUID user, String nome, String telefone) {
        jdbc.sql("insert into public.profiles (user_id, full_name, phone) values (:u, :n, :t)")
                .param("u", user).param("n", nome).param("t", telefone).update();
    }

    private void residencia(UUID condominio, UUID user, String unidade) {
        jdbc.sql("insert into public.condomino_residencias (condominio_id, user_id, unidade) values (:c, :u, :n)")
                .param("c", condominio).param("u", user).param("n", unidade).update();
    }

    UUID caso(UUID requerente, UUID requerido, String unidadeRequerida, OffsetDateTime em) {
        UUID id = jdbc.sql("""
                insert into public.requerimentos (condominio_id, requerente_id, requerido_id, unidade_requerida,
                                                  status, tipo, titulo, descricao, created_at, updated_at)
                values (:c, :req, :rdo, :u, 'aberto', 'mediacao', 'Teste api-b', 'descrição de teste', :em, :em)
                returning id
                """).param("c", t1).param("req", requerente).param("rdo", requerido).param("u", unidadeRequerida)
                .param("em", em).query(UUID.class).single();
        casos.add(id);
        return id;
    }

    private void resposta(UUID caso, UUID autor, OffsetDateTime em) {
        jdbc.sql("""
                insert into public.conversas (requerimento_id, tipo, user_id, mensagem, created_at)
                values (:r, 'usuario', :u, 'resposta de teste', :em)
                """).param("r", caso).param("u", autor).param("em", em).update();
    }

    void encerrarComAcordo(UUID caso, OffsetDateTime em, boolean comProposta) {
        jdbc.sql("""
                update public.requerimentos
                   set status = 'encerrado', encerrado_at = :em, requerente_concordou_em = :em,
                       resumo_conversa = case when :p then 'Proposta de teste' end
                 where id = :id
                """).param("em", em).param("p", comProposta).param("id", caso).update();
    }

    void encerrarSemAcordo(UUID caso, OffsetDateTime em) {
        jdbc.sql("update public.requerimentos set status = 'encerrado', encerrado_at = :em where id = :id")
                .param("em", em).param("id", caso).update();
    }

    private UUID chamado(String assunto, String status, OffsetDateTime aberto, OffsetDateTime resolvido,
                         OffsetDateTime lidoSindico, OffsetDateTime lidoOdrcon) {
        return jdbc.sql("""
                insert into painel.chamados (condominio_id, aberto_por, assunto, categoria, status, created_at,
                                             atualizado_em, resolvido_em, lido_sindico_em, lido_odrcon_em)
                values (:c, :s, :a, 'duvida', :st, :ab, :ab, :r, :ls, :lo)
                returning id
                """).param("c", t1).param("s", s).param("a", assunto).param("st", status).param("ab", aberto)
                .param("r", resolvido).param("ls", lidoSindico).param("lo", lidoOdrcon).query(UUID.class).single();
    }

    private void mensagem(UUID chamado, UUID autor, String papel, OffsetDateTime em) {
        jdbc.sql("""
                insert into painel.chamado_mensagens (chamado_id, autor_id, autor_papel, mensagem, created_at)
                values (:c, :a, :p, 'mensagem de teste', :em)
                """).param("c", chamado).param("a", autor).param("p", papel).param("em", em).update();
        jdbc.sql("update painel.chamados set atualizado_em = greatest(atualizado_em, :em) where id = :c")
                .param("em", em).param("c", chamado).update();
    }

    private void critico(UUID user, String descricao, OffsetDateTime em) {
        eventos.add(jdbc.sql("""
                insert into public.security_events (event_type, event_description, user_id, created_at)
                values ('SOPHIA_CASO_CRITICO', :d, :u, :em) returning id
                """).param("d", descricao).param("u", user).param("em", em).query(UUID.class).single());
    }
}
