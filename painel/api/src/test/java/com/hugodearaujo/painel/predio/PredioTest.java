package com.hugodearaujo.painel.predio;

import static org.hamcrest.Matchers.contains;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.util.UUID;

import org.junit.jupiter.api.AfterAll;
import org.junit.jupiter.api.BeforeAll;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.TestInstance;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.web.servlet.MockMvc;

import com.hugodearaujo.painel.Fixtures;

@SpringBootTest
@AutoConfigureMockMvc
@TestInstance(TestInstance.Lifecycle.PER_CLASS)
class PredioTest {

    static final String BASE = "/api/sindico/condominios/" + Fixtures.T1;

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

    @Test
    void predioLeAsUnidadesComoOContratoManda() throws Exception {
        // T1: 101, 102, 201, 202, 302 (desativada), "Casa 1", "Portaria"
        mvc.perform(get(BASE + "/predio").with(Fixtures.sindico(Fixtures.S1)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.tipo").value("MISTO"))
                .andExpect(jsonPath("$.blocos[0].nome").doesNotExist())
                .andExpect(jsonPath("$.blocos[0].finais", contains("01", "02")))
                .andExpect(jsonPath("$.blocos[0].andares[*].numero", contains(3, 2, 1)))
                .andExpect(jsonPath("$.blocos[0].andares[0].unidades[0]").doesNotExist())
                .andExpect(jsonPath("$.blocos[0].andares[0].unidades[1].nome").value("302"))
                .andExpect(jsonPath("$.blocos[0].andares[0].unidades[1].ativa").value(false))
                .andExpect(jsonPath("$.blocos[0].andares[2].unidades[0].nome").value("101"))
                .andExpect(jsonPath("$.blocos[0].andares[2].unidades[0].andar").value(1))
                .andExpect(jsonPath("$.blocos[0].andares[2].unidades[0].final").value("01"))
                .andExpect(jsonPath("$.blocos[0].andares[2].unidades[0].moradores").value(1))
                .andExpect(jsonPath("$.blocos[0].andares[2].unidades[0].comWhatsapp").value(1))
                // 101 é parte de C3 (com o síndico, vez dele) e de C5 (aberto)
                .andExpect(jsonPath("$.blocos[0].andares[2].unidades[0].dialogosAtivos").value(2))
                .andExpect(jsonPath("$.blocos[0].andares[2].unidades[0].comVoce").value(true))
                // 102: Moradora Dois sem telefone; C4 é com o síndico, mas a vez é do morador
                .andExpect(jsonPath("$.blocos[0].andares[2].unidades[1].comWhatsapp").value(0))
                .andExpect(jsonPath("$.blocos[0].andares[2].unidades[1].comVoce").value(false))
                .andExpect(jsonPath("$.casas[0].nome").value("Casa 1"))
                .andExpect(jsonPath("$.outras[0].nome").value("Portaria"))
                .andExpect(jsonPath("$.totais.unidades").value(6))
                .andExpect(jsonPath("$.totais.comMorador").value(2))
                .andExpect(jsonPath("$.totais.comDialogoAtivo").value(2))
                .andExpect(jsonPath("$.totais.comVoce").value(1));
        mvc.perform(get("/api/odrcon/condominios/" + Fixtures.T1 + "/predio").with(Fixtures.equipe()))
                .andExpect(status().isOk()).andExpect(jsonPath("$.totais.comVoce").value(1));
    }

    @Test
    void acessoAoPredio() throws Exception {
        mvc.perform(get(BASE + "/predio").with(Fixtures.sindico(Fixtures.S2))).andExpect(status().isForbidden());
        mvc.perform(get("/api/odrcon/condominios/" + UUID.randomUUID() + "/predio").with(Fixtures.equipe()))
                .andExpect(status().isNotFound());
        mvc.perform(get("/api/odrcon/condominios/" + Fixtures.T1 + "/predio").with(Fixtures.sindico(Fixtures.S1)))
                .andExpect(status().isForbidden());
    }
}
