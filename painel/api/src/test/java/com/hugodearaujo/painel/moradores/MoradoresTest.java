package com.hugodearaujo.painel.moradores;

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.contains;
import static org.hamcrest.Matchers.hasSize;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.util.Map;
import java.util.UUID;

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
import com.hugodearaujo.painel.comum.Telefones;
import com.jayway.jsonpath.JsonPath;

@SpringBootTest
@AutoConfigureMockMvc
@TestInstance(TestInstance.Lifecycle.PER_CLASS)
class MoradoresTest {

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

    private String novo(String nome, String unidade, String telefone) {
        return """
                {"nome":"%s","unidade":"%s","telefone":"%s"}""".formatted(nome, unidade, telefone);
    }

    @Test
    void criaMoradorComTelefoneNaMascaraDoPortalEReconhecivelPeloBot() throws Exception {
        String json = mvc.perform(post(BASE + "/moradores").with(Fixtures.sindico(Fixtures.S1)).with(csrf())
                        .contentType(MediaType.APPLICATION_JSON).content(novo("  Ana   Teste ", "201", "79988770002")))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.nome").value("Ana Teste"))
                .andExpect(jsonPath("$.telefone").value("(79) 98877-0002"))
                .andExpect(jsonPath("$.unidades", contains("201")))
                .andExpect(jsonPath("$.usouSophia").value(false))
                .andExpect(jsonPath("$.temLogin").value(false))
                .andReturn().getResponse().getContentAsString();
        UUID userId = UUID.fromString(JsonPath.read(json, "$.userId"));

        // gravado como o portal grava: perfil + residência + papel condomino
        Map<String, Object> perfil = jdbc.queryForMap("select full_name, phone from public.profiles where user_id = ?", userId);
        assertThat(perfil.get("phone")).isEqualTo("(79) 98877-0002");
        assertThat(jdbc.queryForObject("select count(*) from public.condomino_residencias where user_id = ? and condominio_id = ? and unidade = '201'",
                Integer.class, userId, Fixtures.T1)).isEqualTo(1);
        assertThat(jdbc.queryForObject("select count(*) from public.user_roles where user_id = ? and role = 'condomino'",
                Integer.class, userId)).isEqualTo(1);
        // o bot recebe "557988770002" (sem o 9) e compara pela forma canônica
        assertThat(Telefones.canonico((String) perfil.get("phone"))).isEqualTo(Telefones.canonico("557988770002"));
        // e a escrita aparece no audit_log da ODRCon em nome de quem cadastrou
        assertThat(jdbc.queryForObject("""
                select count(*) from public.audit_log a join public.profiles p on p.id = a.record_id
                 where p.user_id = ? and a.table_name = 'profiles' and a.action = 'CREATE' and a.user_id = ?
                """, Integer.class, userId, Fixtures.S1)).isEqualTo(1);

        // mesmo telefone na mesma unidade (escrito de outro jeito) → 409
        mvc.perform(post(BASE + "/moradores").with(Fixtures.sindico(Fixtures.S1)).with(csrf())
                        .contentType(MediaType.APPLICATION_JSON).content(novo("Outra Pessoa", "201", "+55 (79) 8877-0002")))
                .andExpect(status().isConflict()).andExpect(jsonPath("$.erro").exists());
        // em outra unidade pode
        mvc.perform(post(BASE + "/moradores").with(Fixtures.sindico(Fixtures.S1)).with(csrf())
                        .contentType(MediaType.APPLICATION_JSON).content(novo("Ana Teste", "202", "(79) 98877-0002")))
                .andExpect(status().isCreated());

        // editar, pôr em outra unidade, tirar dela
        mvc.perform(put(BASE + "/moradores/" + userId).with(Fixtures.sindico(Fixtures.S1)).with(csrf())
                        .contentType(MediaType.APPLICATION_JSON).content("{\"nome\":\"Ana Teste Silva\",\"telefone\":\"79 3211-0003\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.nome").value("Ana Teste Silva"))
                .andExpect(jsonPath("$.telefone").value("(79) 3211-0003"));
        mvc.perform(post(BASE + "/moradores/" + userId + "/unidades").with(Fixtures.sindico(Fixtures.S1)).with(csrf())
                        .contentType(MediaType.APPLICATION_JSON).content("{\"unidade\":\"Casa 1\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.unidades", contains("201", "Casa 1")));
        mvc.perform(post(BASE + "/moradores/" + userId + "/unidades").with(Fixtures.sindico(Fixtures.S1)).with(csrf())
                        .contentType(MediaType.APPLICATION_JSON).content("{\"unidade\":\"Casa 1\"}"))
                .andExpect(status().isConflict());
        mvc.perform(delete(BASE + "/moradores/" + userId + "/unidades/Casa 1").with(Fixtures.sindico(Fixtures.S1)).with(csrf()))
                .andExpect(status().isNoContent());
        mvc.perform(delete(BASE + "/moradores/" + userId + "/unidades/Casa 1").with(Fixtures.sindico(Fixtures.S1)).with(csrf()))
                .andExpect(status().isNotFound());
        // o perfil continua
        assertThat(jdbc.queryForObject("select count(*) from public.profiles where user_id = ?", Integer.class, userId))
                .isEqualTo(1);

        mvc.perform(get(BASE + "/moradores?busca=ana silva").with(Fixtures.sindico(Fixtures.S1)))
                .andExpect(status().isOk()).andExpect(jsonPath("$", hasSize(0)));
        mvc.perform(get(BASE + "/moradores?busca=teste sil").with(Fixtures.sindico(Fixtures.S1)))
                .andExpect(jsonPath("$", hasSize(1)));
        mvc.perform(get(BASE + "/moradores?unidade=101").with(Fixtures.sindico(Fixtures.S1)))
                .andExpect(jsonPath("$[*].userId", contains(Fixtures.M1.toString())))
                .andExpect(jsonPath("$[0].usouSophia").value(true));
    }

    @Test
    void validacoesDoCadastro() throws Exception {
        // sem DDD
        mvc.perform(post(BASE + "/moradores").with(Fixtures.sindico(Fixtures.S1)).with(csrf())
                        .contentType(MediaType.APPLICATION_JSON).content(novo("Beto Teste", "201", "98877-0004")))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.campos.telefone").value(Telefones.MENSAGEM_INVALIDO));
        // unidade que não existe / desativada
        mvc.perform(post(BASE + "/moradores").with(Fixtures.sindico(Fixtures.S1)).with(csrf())
                        .contentType(MediaType.APPLICATION_JSON).content(novo("Beto Teste", "999", "79988770004")))
                .andExpect(status().isBadRequest()).andExpect(jsonPath("$.campos.unidade").exists());
        mvc.perform(post(BASE + "/moradores").with(Fixtures.sindico(Fixtures.S1)).with(csrf())
                        .contentType(MediaType.APPLICATION_JSON).content(novo("Beto Teste", "302", "79988770004")))
                .andExpect(status().isBadRequest()).andExpect(jsonPath("$.campos.unidade").value("Essa unidade está desativada."));
        // campos obrigatórios
        mvc.perform(post(BASE + "/moradores").with(Fixtures.sindico(Fixtures.S1)).with(csrf())
                        .contentType(MediaType.APPLICATION_JSON).content("{\"nome\":\"\"}"))
                .andExpect(status().isBadRequest()).andExpect(jsonPath("$.campos.nome").exists())
                .andExpect(jsonPath("$.campos.telefone").exists());
        // morador de outro condomínio não pode ser editado por aqui
        mvc.perform(put("/api/sindico/condominios/" + Fixtures.T2 + "/moradores/" + Fixtures.M1)
                        .with(Fixtures.sindico(Fixtures.S1)).with(csrf())
                        .contentType(MediaType.APPLICATION_JSON).content("{\"nome\":\"X Y\"}"))
                .andExpect(status().isForbidden());
        mvc.perform(put(BASE + "/moradores/" + UUID.randomUUID()).with(Fixtures.sindico(Fixtures.S1)).with(csrf())
                        .contentType(MediaType.APPLICATION_JSON).content("{\"nome\":\"X Y\"}"))
                .andExpect(status().isNotFound());
        assertThat(jdbc.queryForObject("""
                select count(*) from public.condomino_residencias cr join public.profiles p using (user_id)
                 where cr.condominio_id = ? and p.full_name = 'Beto Teste'""", Integer.class, Fixtures.T1)).isZero();
    }

    @Test
    void unidadesNasDuasAreas() throws Exception {
        mvc.perform(get(BASE + "/unidades").with(Fixtures.sindico(Fixtures.S1)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[*].nome").value(contains("101", "102", "201", "202", "302", "Casa 1", "Portaria")));
        mvc.perform(post(BASE + "/unidades").with(Fixtures.sindico(Fixtures.S1)).with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"nomes\":[\"401\",\" 402 \",\"401\",\"302\",\"101\"],\"tipo\":\"Apartamento\"}"))
                .andExpect(status().isCreated());
        // 401 e 402 criadas uma vez; 302 reativada; 101 intocada
        assertThat(jdbc.queryForList("select nome_numero from public.unidades where condominio_id = ? and ativo order by nome_numero",
                String.class, Fixtures.T1)).containsExactly("101", "102", "201", "202", "302", "401", "402", "Casa 1", "Portaria");
        mvc.perform(patch(BASE + "/unidades/402").with(Fixtures.sindico(Fixtures.S1)).with(csrf())
                        .contentType(MediaType.APPLICATION_JSON).content("{\"ativa\":false}"))
                .andExpect(status().isNoContent());
        mvc.perform(patch(BASE + "/unidades/nao-existe").with(Fixtures.sindico(Fixtures.S1)).with(csrf())
                        .contentType(MediaType.APPLICATION_JSON).content("{\"ativa\":false}"))
                .andExpect(status().isNotFound());
        mvc.perform(post(BASE + "/unidades").with(Fixtures.sindico(Fixtures.S1)).with(csrf())
                        .contentType(MediaType.APPLICATION_JSON).content("{\"nomes\":[\"501\"],\"tipo\":\"Garagem\"}"))
                .andExpect(status().isBadRequest()).andExpect(jsonPath("$.campos.tipo").exists());

        // ODRCon
        mvc.perform(post("/api/odrcon/condominios/" + Fixtures.T2 + "/unidades").with(Fixtures.equipe()).with(csrf())
                        .contentType(MediaType.APPLICATION_JSON).content("{\"nomes\":[\"Casa 9\"],\"tipo\":\"Casa\"}"))
                .andExpect(status().isCreated());
        mvc.perform(get("/api/odrcon/condominios/" + Fixtures.T2 + "/unidades").with(Fixtures.equipe()))
                .andExpect(jsonPath("$[*].nome").value(contains("101", "Casa 9")));
        mvc.perform(get("/api/odrcon/condominios/" + UUID.randomUUID() + "/unidades").with(Fixtures.equipe()))
                .andExpect(status().isNotFound());
        mvc.perform(get(BASE + "/unidades").with(Fixtures.sindico(Fixtures.S2))).andExpect(status().isForbidden());
    }
}
