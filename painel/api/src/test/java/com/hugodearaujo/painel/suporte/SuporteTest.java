package com.hugodearaujo.painel.suporte;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.util.Map;
import java.util.UUID;

import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultMatcher;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;
import org.springframework.test.web.servlet.request.RequestPostProcessor;

import com.hugodearaujo.painel.metricas.Cenario;
import com.hugodearaujo.painel.metricas.Quem;

import tools.jackson.databind.JsonNode;
import tools.jackson.databind.json.JsonMapper;

/** Chamados de suporte dos dois lados: situação, "não lido" e "sem resposta", validação e acesso. */
@SpringBootTest
@AutoConfigureMockMvc
class SuporteTest {

    @Autowired
    MockMvc mvc;
    @Autowired
    JdbcClient jdbc;
    @Autowired
    JsonMapper json;

    Cenario c;

    @AfterEach
    void apagar() {
        if (c != null) {
            c.apagar();
        }
    }

    JsonNode chamar(MockHttpServletRequestBuilder req, RequestPostProcessor quem, ResultMatcher esperado,
                    Object corpo) throws Exception {
        if (corpo != null) {
            req.contentType(MediaType.APPLICATION_JSON).content(json.writeValueAsString(corpo));
        }
        String resposta = mvc.perform(req.with(quem).with(csrf())).andExpect(esperado)
                .andReturn().getResponse().getContentAsString();
        return resposta.isEmpty() ? null : json.readTree(resposta);
    }

    static JsonNode item(JsonNode lista, String id) {
        for (JsonNode n : lista) {
            if (id.equals(n.get("id").asString())) {
                return n;
            }
        }
        throw new AssertionError("não achei " + id);
    }

    @Test
    void fluxoCompleto() throws Exception {
        c = new Cenario(jdbc).criar();
        String base = "/api/sindico/condominios/" + c.t1 + "/chamados";
        RequestPostProcessor sindico = Quem.sindico(c.s);

        // o síndico abre: lido para ele, esperando a ODRCon
        JsonNode d = chamar(post(base), sindico, status().isCreated(), Map.of(
                "assunto", "  Como cadastro um morador?  ", "categoria", "cadastro",
                "mensagem", "Olá, não achei onde cadastrar."));
        String id = d.get("id").asString();
        assertEquals("Como cadastro um morador?", d.get("assunto").asString());
        assertEquals("aberto", d.get("status").asString());
        assertEquals("cadastro", d.get("categoria").asString());
        assertEquals("sindico", d.get("ultimaMensagemDe").asString());
        assertFalse(d.get("naoLido").asBoolean());
        assertEquals(0, d.get("semRespostaHaHoras").asLong());
        assertEquals(c.t1.toString(), d.get("condominio").get("id").asString());
        assertFalse(d.get("condominio").get("demo").asBoolean());
        assertEquals("Síndico Teste api-b", d.get("abertoPor").get("nome").asString());
        assertTrue(d.get("resolvidoEm").isNull());
        assertEquals(1, d.get("mensagens").size());
        assertEquals("sindico", d.get("mensagens").get(0).get("autorPapel").asString());
        assertEquals("Síndico Teste api-b", d.get("mensagens").get(0).get("autorNome").asString());
        assertTrue(d.get("abertoEm").asString().endsWith("-03:00"));

        // a ODRCon vê como não lido, antes dos lidos
        JsonNode lista = chamar(get("/api/odrcon/chamados?condominioId=" + c.t1), Quem.odrcon(), status().isOk(), null);
        assertEquals(4, lista.size());
        assertTrue(item(lista, id).get("naoLido").asBoolean());
        assertTrue(lista.get(0).get("naoLido").asBoolean() && lista.get(1).get("naoLido").asBoolean());
        assertEquals(id, lista.get(0).get("id").asString()); // os dois não lidos: o mais recente primeiro
        assertEquals(c.ch1.toString(), lista.get(1).get("id").asString());
        assertTrue(item(lista, c.ch1.toString()).get("semRespostaHaHoras").asLong() >= 71);
        assertTrue(item(lista, c.ch2.toString()).get("semRespostaHaHoras").isNull());

        JsonNode resolvidos = chamar(get("/api/odrcon/chamados?status=resolvido&condominioId=" + c.t1),
                Quem.odrcon(), status().isOk(), null);
        assertEquals(1, resolvidos.size());
        assertEquals(c.ch3.toString(), resolvidos.get(0).get("id").asString());
        assertEquals(3, chamar(get("/api/odrcon/chamados?status=aberto,em_atendimento&condominioId=" + c.t1),
                Quem.odrcon(), status().isOk(), null).size());

        // a ODRCon abre (fica lido) e responde: aberto -> em atendimento
        d = chamar(get("/api/odrcon/chamados/" + id), Quem.odrcon(), status().isOk(), null);
        assertFalse(d.get("naoLido").asBoolean());
        d = chamar(post("/api/odrcon/chamados/" + id + "/mensagens"), Quem.odrcon(), status().isCreated(),
                Map.of("mensagem", "Pelo menu Moradores."));
        assertEquals("em_atendimento", d.get("status").asString());
        assertEquals("odrcon", d.get("ultimaMensagemDe").asString());
        assertTrue(d.get("semRespostaHaHoras").isNull());
        assertFalse(d.get("naoLido").asBoolean());
        assertEquals(2, d.get("mensagens").size());
        assertEquals("Equipe ODRCon", d.get("mensagens").get(1).get("autorNome").asString());

        // para o síndico é novidade, até abrir
        JsonNode doSindico = chamar(get(base), sindico, status().isOk(), null);
        assertTrue(item(doSindico, id).get("naoLido").asBoolean());
        assertTrue(item(doSindico, c.ch2.toString()).get("naoLido").asBoolean());
        assertFalse(item(doSindico, c.ch1.toString()).get("naoLido").asBoolean());
        assertFalse(item(doSindico, c.ch3.toString()).get("naoLido").asBoolean());
        JsonNode resumo = chamar(get("/api/sindico/condominios/" + c.t1 + "/resumo"), sindico, status().isOk(), null);
        assertEquals(3, resumo.get("chamados").get("abertos").asLong());
        assertEquals(2, resumo.get("chamados").get("naoLidos").asLong());
        d = chamar(get(base + "/" + id), sindico, status().isOk(), null);
        assertFalse(d.get("naoLido").asBoolean());
        assertFalse(item(chamar(get(base), sindico, status().isOk(), null), id).get("naoLido").asBoolean());

        // a ODRCon resolve: grava resolvidoEm e o síndico vê a novidade
        d = chamar(patch("/api/odrcon/chamados/" + id), Quem.odrcon(), status().isOk(), Map.of("status", "resolvido"));
        assertEquals("resolvido", d.get("status").asString());
        assertNotNull(d.get("resolvidoEm").asString());
        assertTrue(d.get("semRespostaHaHoras").isNull());
        assertTrue(item(chamar(get(base), sindico, status().isOk(), null), id).get("naoLido").asBoolean());

        // o síndico responde: o chamado reabre e volta a esperar a ODRCon
        d = chamar(post(base + "/" + id + "/mensagens"), sindico, status().isCreated(),
                Map.of("mensagem", "Ainda tenho uma dúvida."));
        assertEquals("aberto", d.get("status").asString());
        assertTrue(d.get("resolvidoEm").isNull());
        assertFalse(d.get("naoLido").asBoolean());
        assertEquals(0, d.get("semRespostaHaHoras").asLong());
        assertEquals(3, d.get("mensagens").size());
        assertTrue(item(chamar(get("/api/odrcon/chamados"), Quem.odrcon(), status().isOk(), null), id)
                .get("naoLido").asBoolean());

        // a ODRCon reabre/coloca em atendimento sem mensagem; mesma situação não muda nada
        d = chamar(patch("/api/odrcon/chamados/" + id), Quem.odrcon(), status().isOk(), Map.of("status", "em_atendimento"));
        assertEquals("em_atendimento", d.get("status").asString());
        String atualizado = d.get("atualizadoEm").asString();
        d = chamar(patch("/api/odrcon/chamados/" + id), Quem.odrcon(), status().isOk(), Map.of("status", "em_atendimento"));
        assertEquals(atualizado, d.get("atualizadoEm").asString());
    }

    @Test
    void validacaoEAcesso() throws Exception {
        c = new Cenario(jdbc).criar();
        String base = "/api/sindico/condominios/" + c.t1 + "/chamados";
        RequestPostProcessor sindico = Quem.sindico(c.s);

        JsonNode erro = chamar(post(base), sindico, status().isBadRequest(),
                Map.of("assunto", "oi", "categoria", "urgente", "mensagem", "   "));
        assertNotNull(erro.get("erro").asString());
        assertTrue(erro.get("campos").has("assunto"));
        assertTrue(erro.get("campos").has("categoria"));
        assertTrue(erro.get("campos").has("mensagem"));
        chamar(post(base), sindico, status().isBadRequest(), null);
        chamar(post(base + "/" + c.ch1 + "/mensagens"), sindico, status().isBadRequest(),
                Map.of("mensagem", "x".repeat(4001)));
        chamar(patch("/api/odrcon/chamados/" + c.ch1), Quem.odrcon(), status().isBadRequest(),
                Map.of("status", "fechado"));
        chamar(get("/api/odrcon/chamados?status=fechado"), Quem.odrcon(), status().isBadRequest(), null);

        // outro síndico não entra; chamado de outro condomínio não aparece pela rota errada
        chamar(get(base), Quem.sindico(UUID.randomUUID()), status().isForbidden(), null);
        jdbc.sql("insert into public.condominio_sindicos (condominio_id, user_id) values (:c, :u)")
                .param("c", c.t2).param("u", c.s).update();
        chamar(get("/api/sindico/condominios/" + c.t2 + "/chamados/" + c.ch1), sindico, status().isNotFound(), null);
        chamar(post("/api/sindico/condominios/" + c.t2 + "/chamados/" + c.ch1 + "/mensagens"), sindico,
                status().isNotFound(), Map.of("mensagem", "oi"));
        assertEquals(0, chamar(get("/api/sindico/condominios/" + c.t2 + "/chamados"), sindico, status().isOk(), null)
                .size());
        chamar(get("/api/odrcon/chamados/" + UUID.randomUUID()), Quem.odrcon(), status().isNotFound(), null);
        chamar(get("/api/odrcon/chamados"), sindico, status().isForbidden(), null);
        mvc.perform(get(base)).andExpect(status().isUnauthorized()).andExpect(jsonPath("$.erro").exists());
        // sem CSRF, mutação é recusada
        mvc.perform(post(base).with(sindico).contentType(MediaType.APPLICATION_JSON)
                .content("{\"assunto\":\"Teste\",\"categoria\":\"outro\",\"mensagem\":\"oi\"}"))
                .andExpect(status().isForbidden());
    }
}
