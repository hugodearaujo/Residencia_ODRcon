package com.hugodearaujo.painel.metricas;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.time.Duration;
import java.time.OffsetDateTime;
import java.time.YearMonth;
import java.time.format.TextStyle;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.UUID;

import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.request.RequestPostProcessor;

import com.hugodearaujo.painel.comum.EstadoSql;

import tools.jackson.databind.JsonNode;
import tools.jackson.databind.json.JsonMapper;

/**
 * Resumo do síndico, linhas/painel de condomínio e visão geral contra a réplica, com o cenário
 * descartável de {@link Cenario}. Os números esperados estão contados à mão na descrição do cenário.
 */
@SpringBootTest
@AutoConfigureMockMvc
class MetricasTest {

    @Autowired
    MockMvc mvc;
    @Autowired
    JdbcClient jdbc;
    @Autowired
    JsonMapper json;
    @Autowired
    CasosRepo casosRepo;

    Cenario c;

    @AfterEach
    void apagar() {
        if (c != null) {
            c.apagar();
        }
    }

    JsonNode getJson(String url, RequestPostProcessor quem) throws Exception {
        return json.readTree(mvc.perform(get(url).with(quem)).andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString());
    }

    static void instante(OffsetDateTime esperado, JsonNode valor) {
        assertTrue(valor.asString().endsWith("-03:00"), "data no fuso de Sergipe: " + valor);
        assertTrue(esperado.isEqual(OffsetDateTime.parse(valor.asString())), esperado + " != " + valor);
    }

    @Test
    void resumoDoSindico() throws Exception {
        c = new Cenario(jdbc).criar();
        JsonNode r = getJson("/api/sindico/condominios/" + c.t1 + "/resumo?mes=" + c.m, Quem.sindico(c.s));

        assertEquals(c.m.toString(), r.get("mes").asString());
        JsonNode atual = r.get("mesAtual");
        assertEquals(5, atual.get("abertos").asLong());
        assertEquals(2, atual.get("acordos").asLong());
        assertEquals(2, atual.get("semAcordo").asLong());
        assertEquals(1, atual.get("direcionadosAoSindico").asLong());
        assertEquals(1, atual.get("levadosAoSindico").asLong());
        assertEquals(0.5, atual.get("taxaAcordo").asDouble());
        assertEquals(36.0, atual.get("tempoMedianoAcordoHoras").asDouble());
        JsonNode anterior = r.get("mesAnterior");
        assertEquals(2, anterior.get("abertos").asLong());
        assertEquals(1, anterior.get("acordos").asLong());
        assertEquals(0, anterior.get("semAcordo").asLong());
        assertEquals(0, anterior.get("direcionadosAoSindico").asLong());
        assertEquals(0, anterior.get("levadosAoSindico").asLong());
        assertEquals(1.0, anterior.get("taxaAcordo").asDouble());
        assertEquals(24.0, anterior.get("tempoMedianoAcordoHoras").asDouble());
        // mês fechado: comparado com o anterior inteiro
        assertFalse(r.get("comparacao").get("parcial").asBoolean());
        assertEquals(nomeDoMes(c.m.minusMonths(1)), r.get("comparacao").get("rotulo").asString());

        assertEquals(5, r.get("emAndamento").asLong());
        assertEquals(3, r.get("comVoce").get("total").asLong());
        instante(c.c4AbertoEm, r.get("comVoce").get("maisAntigoDesde"));

        JsonNode serie = r.get("serie");
        assertEquals(6, serie.size());
        assertEquals(c.m.minusMonths(5).toString(), serie.get(0).get("mes").asString());
        assertEquals(List.of(0L, 0L, 0L, 0L, 2L, 5L), coluna(serie, "abertos"));
        assertEquals(List.of(0L, 0L, 0L, 0L, 1L, 2L), coluna(serie, "acordos"));
        assertEquals(List.of(0L, 0L, 0L, 0L, 0L, 2L), coluna(serie, "semAcordo"));
        assertEquals(List.of(false, false, false, false, false, false), marcas(serie, "parcial"));

        JsonNode adesao = r.get("adesao");
        assertEquals(5, adesao.get("unidades").asLong());
        assertEquals(3, adesao.get("unidadesComMorador").asLong());
        assertEquals(4, adesao.get("moradores").asLong());
        assertEquals(3, adesao.get("moradoresComWhatsapp").asLong());
        assertEquals(4, adesao.get("moradoresQueUsaram").asLong());

        assertEquals(1, r.get("criticos").get("mes").asLong());
        assertEquals(2, r.get("criticos").get("ultimos90Dias").asLong());
        assertEquals(2, r.get("chamados").get("abertos").asLong());
        assertEquals(1, r.get("chamados").get("naoLidos").asLong());

        JsonNode novidades = r.get("novidades");
        assertNotNull(novidades.get("desde").asString());
        assertEquals(3, novidades.get("dialogosNovos").asLong());
        assertEquals(1, novidades.get("encerradosDesde").asLong());
        assertEquals(1, novidades.get("respostasSuporte").asLong());

        // sem ?mes= é o mês atual; os números "de agora" não mudam
        JsonNode agora = getJson("/api/sindico/condominios/" + c.t1 + "/resumo", Quem.sindico(c.s));
        assertEquals(Tempo.mesAtual().toString(), agora.get("mes").asString());
        assertEquals(5, agora.get("emAndamento").asLong());
        // o mês em curso é comparado com o mesmo trecho do anterior, e a série marca o mês em curso
        assertTrue(agora.get("comparacao").get("parcial").asBoolean());
        assertTrue(agora.get("comparacao").get("rotulo").asString()
                .endsWith(" de " + nomeDoMes(Tempo.mesAtual().minusMonths(1))));
        assertEquals(List.of(false, false, false, false, false, true), marcas(agora.get("serie"), "parcial"));
    }

    /**
     * Mês em curso: o anterior é contado só do dia 1 até o mesmo dia e hora de agora, com a taxa
     * nesse mesmo trecho. Pedido como mês fechado, o anterior entra inteiro.
     */
    @Test
    void comparacaoDoMesEmCursoUsaOMesmoTrecho() throws Exception {
        c = new Cenario(jdbc).criarSemDialogos();
        YearMonth mes = Tempo.mesAtual();
        OffsetDateTime inicio = Tempo.inicioDoMes(mes);
        TrechoAnterior trecho = TrechoAnterior.de(mes, c.agora);
        assertTrue(trecho.parcial());
        OffsetDateTime de = trecho.inicio();
        OffsetDateTime ate = trecho.fim();

        // No trecho comparável do mês anterior: A (acordo) e B (sem acordo) abertos e encerrados nele;
        // D aberto nele e encerrado sem acordo já neste mês. E: aberto neste mês, segue aberto.
        UUID a = c.caso(c.p1, c.p2, "102", ponto(de, ate, 0.1));
        c.encerrarComAcordo(a, ponto(de, ate, 0.2), false);
        UUID b = c.caso(c.p2, c.p1, "101", ponto(de, ate, 0.3));
        c.encerrarSemAcordo(b, ponto(de, ate, 0.4));
        UUID d = c.caso(c.p1, c.p2, "102", ponto(de, ate, 0.5));
        c.encerrarSemAcordo(d, ponto(inicio, c.agora, 0.5));
        c.caso(c.p2, c.p1, "101", ponto(inicio, c.agora, 0.25));
        // C: aberto e encerrado com acordo depois do trecho, ainda no mês anterior (quando sobra mês;
        // em 29 a 31 de março, por exemplo, fevereiro inteiro já é o trecho).
        boolean sobraMes = ate.isBefore(inicio);
        if (sobraMes) {
            UUID depois = c.caso(c.p1, c.p2, "102", ponto(ate, inicio, 0.3));
            c.encerrarComAcordo(depois, ponto(ate, inicio, 0.6), false);
        }

        JsonNode r = getJson("/api/sindico/condominios/" + c.t1 + "/resumo", Quem.sindico(c.s));
        assertEquals(mes.toString(), r.get("mes").asString());
        assertTrue(r.get("comparacao").get("parcial").asBoolean());
        assertEquals(trecho.rotulo(), r.get("comparacao").get("rotulo").asString());
        JsonNode atual = r.get("mesAtual");
        assertEquals(1, atual.get("abertos").asLong());
        assertEquals(0, atual.get("acordos").asLong());
        assertEquals(1, atual.get("semAcordo").asLong());
        assertEquals(0.0, atual.get("taxaAcordo").asDouble());
        JsonNode anterior = r.get("mesAnterior");
        assertEquals(3, anterior.get("abertos").asLong()); // A, B e D; C fica fora
        assertEquals(1, anterior.get("acordos").asLong());
        assertEquals(1, anterior.get("semAcordo").asLong());
        assertEquals(0.5, anterior.get("taxaAcordo").asDouble()); // 1 de 2 encerrados no trecho
        assertTrue(anterior.get("tempoMedianoAcordoHoras").isNumber()); // só o A
        JsonNode serie = r.get("serie");
        assertEquals(mes.toString(), serie.get(5).get("mes").asString());
        assertTrue(serie.get(5).get("parcial").asBoolean());
        assertFalse(serie.get(4).get("parcial").asBoolean());
        assertEquals(sobraMes ? 4 : 3, serie.get(4).get("abertos").asLong()); // a série conta o mês inteiro

        // ?mes= com o mês atual é o mesmo pedido
        JsonNode explicito = getJson("/api/sindico/condominios/" + c.t1 + "/resumo?mes=" + mes, Quem.sindico(c.s));
        assertEquals(r.get("mesAnterior"), explicito.get("mesAnterior"));

        // O mês anterior pedido como mês fechado: inteiro, comparado com o seu anterior inteiro
        JsonNode fechado = getJson("/api/sindico/condominios/" + c.t1 + "/resumo?mes=" + mes.minusMonths(1),
                Quem.sindico(c.s));
        assertFalse(fechado.get("comparacao").get("parcial").asBoolean());
        assertEquals(nomeDoMes(mes.minusMonths(2)), fechado.get("comparacao").get("rotulo").asString());
        JsonNode inteiro = fechado.get("mesAtual");
        assertEquals(sobraMes ? 4 : 3, inteiro.get("abertos").asLong());
        assertEquals(sobraMes ? 2 : 1, inteiro.get("acordos").asLong());
        assertEquals(1, inteiro.get("semAcordo").asLong()); // B; D foi encerrado neste mês
        assertEquals(sobraMes ? 0.6667 : 0.5, inteiro.get("taxaAcordo").asDouble());
        assertEquals(0, fechado.get("mesAnterior").get("abertos").asLong());
        assertEquals(List.of(false, false, false, false, false, false), marcas(fechado.get("serie"), "parcial"));
    }

    @Test
    void linhaEPainelDoCondominio() throws Exception {
        c = new Cenario(jdbc).criar();
        JsonNode linhas = getJson("/api/odrcon/condominios", Quem.odrcon());
        JsonNode t1 = porId(linhas, c.t1);
        JsonNode t2 = porId(linhas, c.t2);

        assertEquals("Teste api-b Movimentado", t1.get("nome").asString());
        assertEquals("Aracaju", t1.get("cidade").asString());
        assertEquals("SE", t1.get("uf").asString());
        assertFalse(t1.get("demo").asBoolean());
        assertEquals(5, t1.get("unidades").asLong());
        assertEquals(4, t1.get("moradores").asLong());
        assertEquals(0.6, t1.get("adesao").asDouble());
        assertEquals(9, t1.get("dialogos30d").asLong());
        assertEquals(180.0, t1.get("por100Unidades30d").asDouble());
        assertEquals(0.3333, t1.get("taxaAcordo90d").asDouble());
        assertEquals(3, t1.get("aguardandoSindico").asLong());
        assertEquals(2, t1.get("chamadosAbertos").asLong());
        assertEquals(1, t1.get("sindicos").size());
        assertEquals(c.s.toString(), t1.get("sindicos").get(0).get("userId").asString());
        assertEquals("Síndico Teste api-b", t1.get("sindicos").get(0).get("nome").asString());
        instante(c.agora, t1.get("ultimoAcessoSindico"));
        assertEquals(List.of(CarteiraService.ACORDO_BAIXO, CarteiraService.SINDICO_PARADO,
                CarteiraService.CHAMADO_PARADO), textos(t1.get("motivosAtencao")));

        assertEquals(10, t2.get("unidades").asLong());
        assertEquals(1, t2.get("moradores").asLong());
        assertEquals(0.1, t2.get("adesao").asDouble());
        assertEquals(0, t2.get("dialogos30d").asLong());
        assertEquals(0.0, t2.get("por100Unidades30d").asDouble());
        assertTrue(t2.get("taxaAcordo90d").isNull());
        assertEquals(0, t2.get("sindicos").size());
        assertTrue(t2.get("ultimoAcessoSindico").isNull());
        assertEquals(List.of(CarteiraService.SEM_DIALOGOS, CarteiraService.ADESAO_BAIXA),
                textos(t2.get("motivosAtencao")));

        JsonNode painel = getJson("/api/odrcon/condominios/" + c.t1, Quem.odrcon());
        assertEquals(t1, painel.get("linha"));
        JsonNode serie = painel.get("serie");
        assertEquals(8, serie.size());
        assertEquals(Tempo.mesAtual().toString(), serie.get(7).get("mes").asString());
        assertEquals(16, soma(serie, "abertos"));
        assertEquals(5, soma(serie, "acordos"));
        assertEquals(6, soma(serie, "semAcordo"));
        JsonNode estados = painel.get("estados");
        assertEquals(Map.of("AGUARDANDO_REQUERIDO_ACEITAR", 3L, "AGUARDANDO_REQUERENTE_AVALIAR", 1L,
                "AGUARDANDO_REQUERIDO_PROPOSTA", 1L, "ENCERRADO_COM_ACORDO", 5L, "ENCERRADO_SEM_ACORDO", 6L),
                mapa(estados));
        assertEquals(4, painel.get("adesao").get("moradoresQueUsaram").asLong());
        assertEquals(3, painel.get("criticos").get("total").asLong());
        assertEquals("crime", painel.get("criticos").get("porCategoria").get(0).get("categoria").asString());
        assertEquals(2, painel.get("criticos").get("porCategoria").get(0).get("total").asLong());
        assertEquals("violencia", painel.get("criticos").get("porCategoria").get(1).get("categoria").asString());

        mvc.perform(get("/api/odrcon/condominios/" + UUID.randomUUID()).with(Quem.odrcon()))
                .andExpect(status().isNotFound()).andExpect(jsonPath("$.erro").exists());
    }

    /** A visão geral da carteira muda exatamente pelo que o cenário acrescenta (período de 30 dias). */
    @Test
    void visaoGeralSomaOCenario() throws Exception {
        JsonNode antes = getJson("/api/odrcon/visao-geral?dias=30", Quem.odrcon());
        c = new Cenario(jdbc).criar();
        JsonNode depois = getJson("/api/odrcon/visao-geral?dias=30", Quem.odrcon());

        assertEquals(30, depois.get("periodoDias").asLong());
        Map<String, Long> esperado = new HashMap<>();
        esperado.put("carteira.condominios", 2L);
        esperado.put("carteira.unidades", 15L);
        esperado.put("carteira.moradores", 5L);
        esperado.put("carteira.moradoresComWhatsapp", 3L);
        esperado.put("uso.dialogos", 9L);
        esperado.put("uso.dialogosPeriodoAnterior", 0L);
        esperado.put("uso.moradoresAtivos", 4L);
        esperado.put("resultado.encerrados", 6L);
        esperado.put("resultado.acordos", 2L);
        esperado.put("sindico.direcionados", 1L);
        esperado.put("sindico.levados", 1L);
        esperado.put("sindico.aguardandoSindico", 3L);
        esperado.put("sindico.aguardandoMaisDe5Dias", 2L);
        esperado.put("criticos.total", 1L);
        esperado.put("suporte.abertos", 2L);
        esperado.put("suporte.naoLidos", 1L);
        esperado.put("suporte.semRespostaMaisDe48h", 1L);
        esperado.put("funil.abertos", 9L);
        esperado.put("funil.responderam", 5L);
        esperado.put("funil.chegaramAProposta", 3L);
        esperado.put("funil.acordos", 2L);
        esperado.forEach((caminho, delta) -> assertEquals(delta.longValue(),
                numero(depois, caminho) - numero(antes, caminho), caminho));
        assertEquals(16, soma(depois.get("serie"), "abertos") - soma(antes.get("serie"), "abertos"));
        assertEquals(5, soma(depois.get("serie"), "acordos") - soma(antes.get("serie"), "acordos"));
        assertEquals(6, soma(depois.get("serie"), "semAcordo") - soma(antes.get("serie"), "semAcordo"));
        assertEquals(8, depois.get("serie").size());

        JsonNode atencaoT1 = porCampo(depois.get("atencao"), "condominioId", c.t1);
        assertEquals(3, atencaoT1.get("motivos").size());
        assertEquals(List.of(CarteiraService.SEM_DIALOGOS, CarteiraService.ADESAO_BAIXA),
                textos(porCampo(depois.get("atencao"), "condominioId", c.t2).get("motivos")));
        for (String taxa : List.of("taxaAcordo", "acordoNaPrimeiraRodada", "taxaAceiteConvite")) {
            JsonNode v = depois.get("resultado").get(taxa);
            assertTrue(v.isNull() || (v.asDouble() >= 0 && v.asDouble() <= 1), taxa);
        }

        mvc.perform(get("/api/odrcon/visao-geral?dias=45").with(Quem.odrcon()))
                .andExpect(status().isBadRequest()).andExpect(jsonPath("$.campos.dias").exists());
        for (int dias : new int[] {7, 90}) {
            assertEquals(dias, getJson("/api/odrcon/visao-geral?dias=" + dias, Quem.odrcon()).get("periodoDias").asLong());
        }
    }

    /** As taxas da visão geral conferidas contra o cenário isolado (o resto da carteira entra igual). */
    @Test
    void visaoGeralTaxasDoCenario() throws Exception {
        c = new Cenario(jdbc).criar();
        List<Caso> doT1 = casosRepo.doCondominio(c.t1);
        OffsetDateTime inicio = Tempo.inicioDosUltimosDias(30);
        Resultado r = Resultado.de(doT1, inicio, null);
        assertEquals(6, r.encerrados());
        assertEquals(2, r.acordos());
        assertEquals(0.3333, r.taxaAcordo());
        assertEquals(1, r.acordosSemProposta()); // C10 sem proposta, C11 com
        assertEquals(36.0, r.tempoMedianoAcordoHoras()); // C10: 24 h, C11: 48 h
        List<Caso> coorte = doT1.stream().filter(k -> k.abertoEntre(inicio, null)).toList();
        long responderam = coorte.stream().filter(Caso::respondido).count();
        long semResposta = coorte.stream().filter(k -> !k.respondido() && !k.aberto()).count();
        assertEquals(5, responderam);
        assertEquals(2, semResposta); // C8 e C12; C14 e C15 seguem abertos sem resposta
    }

    /**
     * O período vai até agora (hoje pela metade), então o anterior vai só até a mesma hora de N
     * dias atrás: um diálogo aberto depois dessa hora, mas antes do período atual, não entra em nenhum.
     */
    @Test
    void visaoGeralComparaOMesmoTrecho() throws Exception {
        c = new Cenario(jdbc).criarSemDialogos();
        JsonNode antes = getJson("/api/odrcon/visao-geral?dias=7", Quem.odrcon());
        OffsetDateTime inicio = Tempo.inicioDosUltimosDias(7);
        OffsetDateTime inicioAnterior = inicio.minusDays(7);
        OffsetDateTime fimAnterior = c.agora.minusDays(7);
        c.caso(c.p1, c.p2, "102", ponto(inicioAnterior, fimAnterior, 0.5));
        c.caso(c.p2, c.p1, "101", ponto(fimAnterior, inicio, 0.5));
        JsonNode depois = getJson("/api/odrcon/visao-geral?dias=7", Quem.odrcon());
        assertEquals(1, numero(depois, "uso.dialogosPeriodoAnterior") - numero(antes, "uso.dialogosPeriodoAnterior"));
        assertEquals(0, numero(depois, "uso.dialogos") - numero(antes, "uso.dialogos"));
    }

    /** O estado calculado com as conversas agregadas é o mesmo da regra do bot (EstadoSql.ESTADO). */
    @Test
    void estadoIgualAoDoBot() {
        c = new Cenario(jdbc).criar();
        Map<UUID, String> doBot = new HashMap<>();
        jdbc.sql("select r.id, " + EstadoSql.ESTADO + " as estado from public.requerimentos r where "
                        + EstadoSql.SO_MEDIACAO)
                .query((rs, n) -> doBot.put(rs.getObject("id", UUID.class), rs.getString("estado"))).list();
        Map<UUID, String> nosso = new HashMap<>();
        casosRepo.todos().forEach(k -> nosso.put(k.id(), k.estado()));
        assertEquals(doBot, nosso);
        assertTrue(nosso.keySet().containsAll(c.casos));
        // origem e "vez desde" de casos específicos
        Caso c4 = casosRepo.doCondominio(c.t1).stream().filter(k -> k.id().equals(c.c4)).findFirst().orElseThrow();
        assertEquals("LEVADO", c4.origem());
        assertTrue(c4.vezDoRequerido());
        assertTrue(Duration.between(c4.vezDesde(), c.c4AbertoEm).isZero());
    }

    @Test
    void acesso() throws Exception {
        c = new Cenario(jdbc).criar();
        mvc.perform(get("/api/sindico/condominios/" + c.t1 + "/resumo").with(Quem.sindico(UUID.randomUUID())))
                .andExpect(status().isForbidden());
        mvc.perform(get("/api/sindico/condominios/" + c.t1 + "/resumo?mes=2026-13").with(Quem.sindico(c.s)))
                .andExpect(status().isBadRequest()).andExpect(jsonPath("$.campos.mes").exists());
        mvc.perform(get("/api/odrcon/visao-geral").with(Quem.sindico(c.s))).andExpect(status().isForbidden());
        mvc.perform(get("/api/sindico/condominios/" + c.t1 + "/resumo").with(Quem.odrcon()))
                .andExpect(status().isForbidden());
        mvc.perform(get("/api/odrcon/condominios")).andExpect(status().isUnauthorized());
    }

    // ---------- utilidades ----------

    static JsonNode porId(JsonNode lista, UUID id) {
        return porCampo(lista, "id", id);
    }

    static JsonNode porCampo(JsonNode lista, String campo, UUID id) {
        for (JsonNode n : lista) {
            if (id.toString().equals(n.get(campo).asString())) {
                return n;
            }
        }
        throw new AssertionError("não achei " + id + " em " + lista);
    }

    static List<String> textos(JsonNode lista) {
        List<String> t = new ArrayList<>();
        lista.forEach(n -> t.add(n.asString()));
        return t;
    }

    static List<Long> coluna(JsonNode serie, String campo) {
        List<Long> v = new ArrayList<>();
        serie.forEach(n -> v.add(n.get(campo).asLong()));
        return v;
    }

    static long soma(JsonNode serie, String campo) {
        return coluna(serie, campo).stream().mapToLong(Long::longValue).sum();
    }

    static List<Boolean> marcas(JsonNode serie, String campo) {
        List<Boolean> v = new ArrayList<>();
        serie.forEach(n -> v.add(n.get(campo).asBoolean()));
        return v;
    }

    /** O instante a uma fração do caminho entre {@code de} e {@code ate}. */
    static OffsetDateTime ponto(OffsetDateTime de, OffsetDateTime ate, double fracao) {
        return de.plus(Duration.ofMillis((long) (Duration.between(de, ate).toMillis() * fracao)));
    }

    /** "outubro": o nome do mês pelo próprio Java, para conferir o rótulo do servidor. */
    static String nomeDoMes(YearMonth mes) {
        return mes.getMonth().getDisplayName(TextStyle.FULL_STANDALONE, Locale.of("pt", "BR"));
    }

    static Map<String, Long> mapa(JsonNode objeto) {
        Map<String, Long> m = new HashMap<>();
        objeto.properties().forEach(e -> m.put(e.getKey(), e.getValue().asLong()));
        return m;
    }

    static long numero(JsonNode raiz, String caminho) {
        JsonNode n = raiz;
        for (String parte : caminho.split("\\.")) {
            n = n.get(parte);
        }
        return n.asLong();
    }
}
