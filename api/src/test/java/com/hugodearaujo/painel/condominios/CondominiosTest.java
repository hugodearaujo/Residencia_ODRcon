package com.hugodearaujo.painel.condominios;

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.contains;
import static org.hamcrest.Matchers.containsInAnyOrder;
import static org.hamcrest.Matchers.hasSize;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.util.List;

import org.junit.jupiter.api.AfterAll;
import org.junit.jupiter.api.BeforeAll;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.TestInstance;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.web.servlet.MockMvc;

import com.hugodearaujo.painel.Fixtures;
import com.jayway.jsonpath.JsonPath;

@SpringBootTest
@AutoConfigureMockMvc
@TestInstance(TestInstance.Lifecycle.PER_CLASS)
class CondominiosTest {

    @Autowired
    MockMvc mvc;
    @Autowired
    JdbcTemplate jdbc;

    @BeforeAll
    void preparar() {
        Fixtures.criar(jdbc);
    }

    @AfterAll
    void limpar() {
        Fixtures.limpar(jdbc);
    }

    static final String DADOS = """
            {"nome":"%s","cnpj":%s,"endereco":"Rua Nova, 10","rua":"Rua Nova","numero":"10","bairro":"Centro",
             "cidade":"Aracaju","estado":"se","cep":"49000000","telefone":"79 3214-0000","email":"adm@teste.test",
             "responsavel":"Fulana"}""";

    @Test
    void sindicoNaoMudaNomeNemCnpj() throws Exception {
        mvc.perform(put("/api/sindico/condominios/" + Fixtures.T1 + "/dados").with(Fixtures.sindico(Fixtures.S1)).with(csrf())
                        .contentType(MediaType.APPLICATION_JSON).content(DADOS.formatted("TESTE-PAINEL Invadido", "\"11222333000181\"")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.nome").value("TESTE-PAINEL Condomínio Um"))
                .andExpect(jsonPath("$.cnpj").doesNotExist())
                .andExpect(jsonPath("$.estado").value("SE"))
                .andExpect(jsonPath("$.cep").value("49000-000"))
                .andExpect(jsonPath("$.telefone").value("(79) 3214-0000"))
                .andExpect(jsonPath("$.demo").value(false));
        mvc.perform(get("/api/sindico/condominios/" + Fixtures.T2 + "/dados").with(Fixtures.sindico(Fixtures.S1)))
                .andExpect(status().isForbidden());
        mvc.perform(put("/api/sindico/condominios/" + Fixtures.T1 + "/dados").with(Fixtures.sindico(Fixtures.S1)).with(csrf())
                        .contentType(MediaType.APPLICATION_JSON).content("{\"endereco\":\"\",\"telefone\":\"12\",\"estado\":\"XX\"}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.campos.endereco").exists())
                .andExpect(jsonPath("$.campos.telefone").exists())
                .andExpect(jsonPath("$.campos.estado").exists())
                .andExpect(jsonPath("$.campos.responsavel").exists());
    }

    @Test
    void odrconMudaNomeECnpj() throws Exception {
        mvc.perform(put("/api/odrcon/condominios/" + Fixtures.T2 + "/dados").with(Fixtures.equipe()).with(csrf())
                        .contentType(MediaType.APPLICATION_JSON).content(DADOS.formatted("TESTE-PAINEL Renomeado", "\"11.222.333/0001-81\"")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.nome").value("TESTE-PAINEL Renomeado"))
                .andExpect(jsonPath("$.cnpj").value("11.222.333/0001-81"));
        mvc.perform(put("/api/odrcon/condominios/" + Fixtures.T2 + "/dados").with(Fixtures.equipe()).with(csrf())
                        .contentType(MediaType.APPLICATION_JSON).content(DADOS.formatted("TESTE-PAINEL Renomeado", "\"11222333000180\"")))
                .andExpect(status().isBadRequest()).andExpect(jsonPath("$.campos.cnpj").exists());
    }

    @Test
    void cadastroComGeradorDeTorres() throws Exception {
        String corpo = """
                {"dados": %s, "unidades": {"modo":"TORRES","blocos":["a","B"],"andares":3,"unidadesPorAndar":2}}"""
                .formatted(DADOS.formatted("TESTE-PAINEL Torres", "null"));
        String json = mvc.perform(post("/api/odrcon/condominios").with(Fixtures.equipe()).with(csrf())
                        .contentType(MediaType.APPLICATION_JSON).content(corpo))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.nome").value("TESTE-PAINEL Torres"))
                .andExpect(jsonPath("$.demo").value(false))
                .andReturn().getResponse().getContentAsString();
        String id = JsonPath.read(json, "$.id");
        List<String> nomes = jdbc.queryForList("""
                select nome_numero from public.unidades where condominio_id = ?::uuid and tipo = 'Apartamento' and ativo
                 order by nome_numero""", String.class, id);
        assertThat(nomes).containsExactly("A-101", "A-102", "A-201", "A-202", "A-301", "A-302",
                "B-101", "B-102", "B-201", "B-202", "B-301", "B-302");
        mvc.perform(get("/api/odrcon/condominios/" + id + "/predio").with(Fixtures.equipe()))
                .andExpect(jsonPath("$.tipo").value("TORRES"))
                .andExpect(jsonPath("$.blocos[*].nome", contains("A", "B")))
                .andExpect(jsonPath("$.blocos[0].andares[*].numero", contains(3, 2, 1)))
                .andExpect(jsonPath("$.totais.unidades").value(12));
    }

    @Test
    void cadastroDeCasasEListaEValidacao() throws Exception {
        String casas = """
                {"dados": %s, "unidades": {"modo":"CASAS","quantidade":3}}""".formatted(DADOS.formatted("TESTE-PAINEL Casas", "null"));
        String json = mvc.perform(post("/api/odrcon/condominios").with(Fixtures.equipe()).with(csrf())
                        .contentType(MediaType.APPLICATION_JSON).content(casas))
                .andExpect(status().isCreated()).andReturn().getResponse().getContentAsString();
        String id = JsonPath.read(json, "$.id");
        mvc.perform(get("/api/odrcon/condominios/" + id + "/unidades").with(Fixtures.equipe()))
                .andExpect(jsonPath("$[*].nome", contains("Casa 1", "Casa 2", "Casa 3")))
                .andExpect(jsonPath("$[*].tipo", contains("Casa", "Casa", "Casa")));

        String lista = """
                {"dados": %s, "unidades": {"modo":"LISTA","nomes":["101","Casa 7","Loja 1","101"]}}"""
                .formatted(DADOS.formatted("TESTE-PAINEL Lista", "null"));
        String json2 = mvc.perform(post("/api/odrcon/condominios").with(Fixtures.equipe()).with(csrf())
                        .contentType(MediaType.APPLICATION_JSON).content(lista))
                .andExpect(status().isCreated()).andReturn().getResponse().getContentAsString();
        mvc.perform(get("/api/odrcon/condominios/" + JsonPath.read(json2, "$.id") + "/unidades").with(Fixtures.equipe()))
                .andExpect(jsonPath("$", hasSize(3)))
                .andExpect(jsonPath("$[*].tipo", contains("Apartamento", "Casa", "Outro")));

        String ruim = """
                {"dados": %s, "unidades": {"modo":"TORRES","blocos":["Torre Norte"],"andares":3,"unidadesPorAndar":2}}"""
                .formatted(DADOS.formatted("TESTE-PAINEL Ruim", "null"));
        mvc.perform(post("/api/odrcon/condominios").with(Fixtures.equipe()).with(csrf())
                        .contentType(MediaType.APPLICATION_JSON).content(ruim))
                .andExpect(status().isBadRequest()).andExpect(jsonPath("$.campos['unidades.blocos']").exists());
        assertThat(jdbc.queryForObject("select count(*) from public.condominios where nome = 'TESTE-PAINEL Ruim'",
                Integer.class)).isZero();
        mvc.perform(post("/api/odrcon/condominios").with(Fixtures.sindico(Fixtures.S1)).with(csrf())
                        .contentType(MediaType.APPLICATION_JSON).content(casas))
                .andExpect(status().isForbidden());
    }

    @Test
    void casasComNumeroProprioELimites() throws Exception {
        String casas = """
                {"dados": %s, "unidades": {"modo":"CASAS","quantidade":3,"numeros":["10","","12a"]}}"""
                .formatted(DADOS.formatted("TESTE-PAINEL Casas Numeradas", "null"));
        String json = mvc.perform(post("/api/odrcon/condominios").with(Fixtures.equipe()).with(csrf())
                        .contentType(MediaType.APPLICATION_JSON).content(casas))
                .andExpect(status().isCreated()).andReturn().getResponse().getContentAsString();
        mvc.perform(get("/api/odrcon/condominios/" + JsonPath.read(json, "$.id") + "/unidades").with(Fixtures.equipe()))
                .andExpect(jsonPath("$[*].nome", containsInAnyOrder("Casa 10", "Casa 2", "Casa 12A")))
                .andExpect(jsonPath("$[*].tipo", contains("Casa", "Casa", "Casa")));

        String[][] ruins = {
                {"{\"modo\":\"CASAS\",\"quantidade\":301}", "unidades.quantidade"},
                {"{\"modo\":\"CASAS\",\"quantidade\":2,\"numeros\":[\"1\",\"1\"]}", "unidades.numeros"},
                {"{\"modo\":\"CASAS\",\"quantidade\":2,\"numeros\":[\"\",\"1\"]}", "unidades.numeros"},
                {"{\"modo\":\"CASAS\",\"quantidade\":2,\"numeros\":[\"1\"]}", "unidades.numeros"},
                {"{\"modo\":\"CASAS\",\"quantidade\":1,\"numeros\":[\"Lote 1\"]}", "unidades.numeros"},
                {"{\"modo\":\"TORRES\",\"blocos\":[\"A\",\"a\"],\"andares\":2,\"unidadesPorAndar\":2}", "unidades.blocos"},
                {"{\"modo\":\"TORRES\",\"blocos\":" + blocos(27) + ",\"andares\":1,\"unidadesPorAndar\":1}", "unidades.blocos"},
        };
        for (String[] caso : ruins) {
            String corpo = "{\"dados\": %s, \"unidades\": %s}"
                    .formatted(DADOS.formatted("TESTE-PAINEL Limite", "null"), caso[0]);
            mvc.perform(post("/api/odrcon/condominios").with(Fixtures.equipe()).with(csrf())
                            .contentType(MediaType.APPLICATION_JSON).content(corpo))
                    .andExpect(status().isBadRequest())
                    .andExpect(jsonPath("$.campos['" + caso[1] + "']").exists());
        }
        assertThat(jdbc.queryForObject("select count(*) from public.condominios where nome = 'TESTE-PAINEL Limite'",
                Integer.class)).isZero();

        String vinteSeis = """
                {"dados": %s, "unidades": {"modo":"TORRES","blocos":%s,"andares":1,"unidadesPorAndar":1}}"""
                .formatted(DADOS.formatted("TESTE-PAINEL Vinte e Seis", "null"), blocos(26));
        mvc.perform(post("/api/odrcon/condominios").with(Fixtures.equipe()).with(csrf())
                        .contentType(MediaType.APPLICATION_JSON).content(vinteSeis))
                .andExpect(status().isCreated());
    }

    /** ["A","B",…] com n nomes (depois do Z, "A1", "B1"…). */
    private static String blocos(int n) {
        StringBuilder sb = new StringBuilder("[");
        for (int i = 0; i < n; i++) {
            sb.append(i == 0 ? "" : ",").append('"').append((char) ('A' + i % 26)).append(i >= 26 ? "1" : "").append('"');
        }
        return sb.append(']').toString();
    }
}
