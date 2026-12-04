package com.hugodearaujo.painel.regras;

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.contains;
import static org.hamcrest.Matchers.hasSize;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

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

@SpringBootTest
@AutoConfigureMockMvc
@TestInstance(TestInstance.Lifecycle.PER_CLASS)
class RegrasTest {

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

    private static String regra(String tipo, String titulo, String conteudo) {
        return """
                {"tipo":"%s","titulo":"%s","conteudo":"%s","dataVigencia":"2026-11-01"}""".formatted(tipo, titulo, conteudo);
    }

    @Test
    void publicarCriaVersaoNovaEDesativaAAnterior() throws Exception {
        String base = "/api/sindico/condominios/" + Fixtures.T1 + "/regras";
        mvc.perform(post(base).with(Fixtures.sindico(Fixtures.S1)).with(csrf()).contentType(MediaType.APPLICATION_JSON)
                        .content(regra("regimento", "Regimento Interno", "Art. 1º Silêncio das 22h às 7h.")))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.versao").value(1))
                .andExpect(jsonPath("$.ativo").value(true))
                .andExpect(jsonPath("$.dataVigencia").value("2026-11-01"));
        mvc.perform(post(base).with(Fixtures.sindico(Fixtures.S1)).with(csrf()).contentType(MediaType.APPLICATION_JSON)
                        .content(regra("estatuto", "Estatuto", "Capítulo I.")))
                .andExpect(status().isCreated()).andExpect(jsonPath("$.versao").value(1));
        mvc.perform(post(base).with(Fixtures.sindico(Fixtures.S1)).with(csrf()).contentType(MediaType.APPLICATION_JSON)
                        .content(regra("regimento", "Regimento Interno (revisado)", "Art. 1º Silêncio das 22h às 8h.")))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.versao").value(2))
                .andExpect(jsonPath("$.titulo").value("Regimento Interno (revisado)"));

        // ativas: só a v2 do regimento e a v1 do estatuto
        mvc.perform(get(base).with(Fixtures.sindico(Fixtures.S1)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(2)))
                .andExpect(jsonPath("$[?(@.tipo == 'regimento')].versao", contains(2)))
                .andExpect(jsonPath("$[?(@.tipo == 'estatuto')].versao", contains(1)));
        mvc.perform(get(base + "/versoes?tipo=regimento").with(Fixtures.sindico(Fixtures.S1)))
                .andExpect(jsonPath("$[*].versao", contains(2, 1)))
                .andExpect(jsonPath("$[*].ativo", contains(true, false)));
        assertThat(jdbc.queryForObject("""
                select count(*) from public.documentos where condominio_id = ? and tipo = 'regimento' and ativo""",
                Integer.class, Fixtures.T1)).isEqualTo(1);

        // ODRCon publica no mesmo histórico
        mvc.perform(post("/api/odrcon/condominios/" + Fixtures.T1 + "/regras").with(Fixtures.equipe()).with(csrf())
                        .contentType(MediaType.APPLICATION_JSON).content(regra("regimento", "Regimento v3", "Texto 3.")))
                .andExpect(status().isCreated()).andExpect(jsonPath("$.versao").value(3));
        mvc.perform(get("/api/odrcon/condominios/" + Fixtures.T1 + "/regras").with(Fixtures.equipe()))
                .andExpect(jsonPath("$[?(@.tipo == 'regimento')].versao", contains(3)));
    }

    @Test
    void validacoes() throws Exception {
        String base = "/api/sindico/condominios/" + Fixtures.T2 + "/regras";
        mvc.perform(post(base).with(Fixtures.sindico(Fixtures.S2)).with(csrf()).contentType(MediaType.APPLICATION_JSON)
                        .content(regra("convencao", "X", "Y")))
                .andExpect(status().isBadRequest()).andExpect(jsonPath("$.campos.tipo").exists());
        mvc.perform(post(base).with(Fixtures.sindico(Fixtures.S2)).with(csrf()).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"tipo\":\"regimento\",\"titulo\":\"\",\"conteudo\":\"\"}"))
                .andExpect(status().isBadRequest()).andExpect(jsonPath("$.campos.titulo").exists())
                .andExpect(jsonPath("$.campos.conteudo").exists());
        mvc.perform(get(base + "/versoes").with(Fixtures.sindico(Fixtures.S2))).andExpect(status().isBadRequest());
        mvc.perform(post(base).with(Fixtures.sindico(Fixtures.S1)).with(csrf()).contentType(MediaType.APPLICATION_JSON)
                        .content(regra("regimento", "X", "Y")))
                .andExpect(status().isForbidden());
    }
}
