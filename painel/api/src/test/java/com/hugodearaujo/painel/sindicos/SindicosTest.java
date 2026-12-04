package com.hugodearaujo.painel.sindicos;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNotEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.time.OffsetDateTime;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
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

/**
 * Cadastro de síndico com login de verdade (o mesmo formato do GoTrue, conferido no banco e no
 * POST /api/auth/login da api-a), e-mail existente, edição, nova senha e vínculos.
 */
@SpringBootTest
@AutoConfigureMockMvc
class SindicosTest {

    @Autowired
    MockMvc mvc;
    @Autowired
    JdbcClient jdbc;
    @Autowired
    JsonMapper json;

    Cenario c;
    final List<UUID> criados = new ArrayList<>();

    @AfterEach
    void apagar() {
        for (UUID u : criados) {
            jdbc.sql("delete from painel.visitas where user_id = :u").param("u", u).update();
            jdbc.sql("delete from public.user_roles where user_id = :u").param("u", u).update();
            jdbc.sql("delete from public.condominio_sindicos where user_id = :u").param("u", u).update();
            jdbc.sql("delete from public.condomino_condominios where user_id = :u").param("u", u).update();
            jdbc.sql("delete from public.profiles where user_id = :u").param("u", u).update();
            jdbc.sql("delete from auth.users where id = :u").param("u", u).update(); // identidades em cascata
            jdbc.sql("""
                    delete from public.audit_log
                     where record_id = :u or (table_name = 'profiles'
                           and coalesce(new_data, old_data) ->> 'user_id' = cast(:u as text))
                    """).param("u", u).update();
        }
        if (c != null) {
            c.apagar();
        }
    }

    JsonNode chamar(MockHttpServletRequestBuilder req, RequestPostProcessor quem, ResultMatcher esperado,
                    Object corpo) throws Exception {
        if (corpo != null) {
            req.contentType(MediaType.APPLICATION_JSON).content(json.writeValueAsString(corpo));
        }
        if (quem != null) {
            req.with(quem);
        }
        String resposta = mvc.perform(req.with(csrf())).andExpect(esperado)
                .andReturn().getResponse().getContentAsString();
        return resposta.isEmpty() ? null : json.readTree(resposta);
    }

    int login(String email, String senha) throws Exception {
        return mvc.perform(post("/api/auth/login").with(csrf()).contentType(MediaType.APPLICATION_JSON)
                        .content(json.writeValueAsString(Map.of("email", email, "senha", senha, "area", "sindico"))))
                .andReturn().getResponse().getStatus();
    }

    UUID sindicoPrincipal(UUID condominio) {
        return jdbc.sql("select sindico_id from public.condominios where id = :c").param("c", condominio)
                .query(UUID.class).optional().orElse(null);
    }

    List<UUID> vinculados(UUID condominio) {
        return jdbc.sql("select user_id from public.condominio_sindicos where condominio_id = :c order by user_id")
                .param("c", condominio).query(UUID.class).list();
    }

    @Test
    void cadastroLoginSenhaEVinculos() throws Exception {
        c = new Cenario(jdbc).criar();
        String email = "sindico.apib." + UUID.randomUUID().toString().substring(0, 8) + "@teste.invalid";

        // e-mail novo: login criado, senha temporária devolvida uma vez
        JsonNode r = chamar(post("/api/odrcon/sindicos"), Quem.odrcon(), status().isCreated(), Map.of(
                "nome", " Ana Teste ", "email", email.toUpperCase(), "telefone", "79 99876-5432",
                "condominioId", c.t2.toString()));
        UUID ana = UUID.fromString(r.get("sindico").get("userId").asString());
        criados.add(ana);
        String senha = r.get("senhaTemporaria").asString();
        assertTrue(senha.matches("[A-HJ-NP-Za-km-np-z2-9]{12}"), senha);
        JsonNode linha = r.get("sindico");
        assertEquals("Ana Teste", linha.get("nome").asString());
        assertEquals(email, linha.get("email").asString());
        assertEquals("(79) 99876-5432", linha.get("telefone").asString());
        assertEquals(1, linha.get("condominios").size());
        assertEquals(c.t2.toString(), linha.get("condominios").get(0).get("id").asString());
        assertEquals(0, linha.get("pendentes").asLong());
        assertTrue(linha.get("ultimoAcesso").isNull());
        assertTrue(linha.get("criadoEm").asString().endsWith("-03:00"));

        // no banco, como o GoTrue grava
        Map<String, Object> u = jdbc.sql("""
                select email, aud, role, email_confirmed_at is not null as confirmado, confirmation_token,
                       recovery_token, email_change_token_new, email_change, email_change_token_current,
                       phone_change, phone_change_token, reauthentication_token, phone,
                       raw_app_meta_data ->> 'provider' as provider, raw_user_meta_data ->> 'full_name' as nome,
                       (raw_user_meta_data ->> 'email_verified')::boolean as verificado,
                       encrypted_password like '$2a$10$%' as bcrypt, instance_id::text as instancia
                  from auth.users where id = :u
                """).param("u", ana).query().singleRow();
        assertEquals(email, u.get("email"));
        assertEquals("authenticated", u.get("aud"));
        assertEquals("authenticated", u.get("role"));
        assertEquals(true, u.get("confirmado"));
        for (String token : List.of("confirmation_token", "recovery_token", "email_change_token_new", "email_change",
                "email_change_token_current", "phone_change", "phone_change_token", "reauthentication_token")) {
            assertEquals("", u.get(token), token);
        }
        assertEquals(null, u.get("phone"));
        assertEquals("email", u.get("provider"));
        assertEquals("Ana Teste", u.get("nome"));
        assertEquals(true, u.get("verificado"));
        assertEquals(true, u.get("bcrypt"));
        assertEquals("00000000-0000-0000-0000-000000000000", u.get("instancia"));
        Map<String, Object> ident = jdbc.sql("""
                select provider, provider_id, identity_data ->> 'sub' as sub, identity_data ->> 'email' as email
                  from auth.identities where user_id = :u
                """).param("u", ana).query().singleRow();
        assertEquals("email", ident.get("provider"));
        assertEquals(ana.toString(), ident.get("provider_id"));
        assertEquals(ana.toString(), ident.get("sub"));
        assertEquals(email, ident.get("email"));
        assertEquals(List.of("sindico"), jdbc.sql("select role::text from public.user_roles where user_id = :u")
                .param("u", ana).query(String.class).list());
        assertEquals("(79) 99876-5432", jdbc.sql("select phone from public.profiles where user_id = :u")
                .param("u", ana).query(String.class).single());
        assertEquals(ana, sindicoPrincipal(c.t2));
        assertEquals(List.of(ana), vinculados(c.t2));

        // entra no painel com a senha temporária (login da api-a)
        assertEquals(200, login(email, senha));

        // e-mail que já existe: só papel e vínculo; vira o principal de T1 e S continua síndico
        r = chamar(post("/api/odrcon/sindicos"), Quem.odrcon(), status().isCreated(), Map.of(
                "nome", "Outro Nome", "email", email, "condominioId", c.t1.toString()));
        assertTrue(r.get("senhaTemporaria").isNull());
        assertEquals("Ana Teste", r.get("sindico").get("nome").asString());
        assertEquals(2, r.get("sindico").get("condominios").size());
        assertEquals(ana, sindicoPrincipal(c.t1));
        assertTrue(vinculados(c.t1).containsAll(List.of(ana, c.s)));
        chamar(post("/api/odrcon/sindicos"), Quem.odrcon(), status().isConflict(), Map.of(
                "nome", "Ana Teste", "email", email, "condominioId", c.t1.toString()));

        // lista do condomínio: pendentes do síndico do cenário (C4, C15, C16) e chamados que ele abriu
        JsonNode lista = chamar(get("/api/odrcon/sindicos?condominioId=" + c.t1), Quem.odrcon(), status().isOk(), null);
        Map<String, JsonNode> porId = new HashMap<>();
        lista.forEach(n -> porId.put(n.get("userId").asString(), n));
        assertEquals(2, lista.size());
        JsonNode s = porId.get(c.s.toString());
        assertEquals(3, s.get("pendentes").asLong());
        assertTrue(c.c4AbertoEm.isEqual(OffsetDateTime.parse(s.get("pendenteMaisAntigoDesde").asString())));
        assertEquals(2, s.get("chamadosAbertos").asLong());
        assertEquals("(79) 99999-0009", s.get("telefone").asString());
        assertTrue(porId.get(ana.toString()).get("ultimoAcesso").asString().endsWith("-03:00")); // do login acima
        assertTrue(chamar(get("/api/odrcon/sindicos"), Quem.odrcon(), status().isOk(), null).size() >= 2);

        // edição
        linha = chamar(put("/api/odrcon/sindicos/" + ana), Quem.odrcon(), status().isOk(),
                Map.of("nome", "Ana Maria Teste", "telefone", "(79) 3211-1234"));
        assertEquals("Ana Maria Teste", linha.get("nome").asString());
        assertEquals("(79) 3211-1234", linha.get("telefone").asString());
        assertEquals("Ana Maria Teste", jdbc.sql("select raw_user_meta_data ->> 'full_name' from auth.users where id = :u")
                .param("u", ana).query(String.class).single());
        JsonNode erro = chamar(put("/api/odrcon/sindicos/" + ana), Quem.odrcon(), status().isBadRequest(),
                Map.of("nome", "A", "telefone", "123"));
        assertTrue(erro.get("campos").has("nome") && erro.get("campos").has("telefone"));
        chamar(put("/api/odrcon/sindicos/" + UUID.randomUUID()), Quem.odrcon(), status().isNotFound(),
                Map.of("nome", "Ninguém"));
        // telefone de demonstração (DDD 00) que não mudou: a edição passa e o número fica como está;
        // trocar por outro número inválido continua barrado
        jdbc.sql("update public.profiles set phone = '(00) 91234-5678' where user_id = :u").param("u", ana).update();
        linha = chamar(put("/api/odrcon/sindicos/" + ana), Quem.odrcon(), status().isOk(),
                Map.of("nome", "Ana Maria Teste", "telefone", "(00) 91234-5678"));
        assertEquals("(00) 91234-5678", linha.get("telefone").asString());
        chamar(put("/api/odrcon/sindicos/" + ana), Quem.odrcon(), status().isBadRequest(),
                Map.of("nome", "Ana Maria Teste", "telefone", "(00) 91234-0000"));

        // nova senha: a antiga para de funcionar
        String nova = chamar(post("/api/odrcon/sindicos/" + ana + "/senha"), Quem.odrcon(), status().isOk(), null)
                .get("senhaTemporaria").asString();
        assertNotEquals(senha, nova);
        assertEquals(401, login(email, senha));
        assertEquals(200, login(email, nova));
        chamar(post("/api/odrcon/sindicos/" + UUID.randomUUID() + "/senha"), Quem.odrcon(), status().isNotFound(), null);

        // desvincular o principal: o outro síndico vinculado assume
        chamar(delete("/api/odrcon/condominios/" + c.t1 + "/sindicos/" + ana), Quem.odrcon(), status().isNoContent(), null);
        assertEquals(c.s, sindicoPrincipal(c.t1));
        assertFalse(vinculados(c.t1).contains(ana));
        chamar(delete("/api/odrcon/condominios/" + c.t1 + "/sindicos/" + ana), Quem.odrcon(), status().isNotFound(), null);

        // vincular de novo pela rota de vínculo
        chamar(put("/api/odrcon/condominios/" + c.t1 + "/sindicos/" + ana), Quem.odrcon(), status().isNoContent(), null);
        assertEquals(ana, sindicoPrincipal(c.t1));
        assertTrue(vinculados(c.t1).containsAll(List.of(ana, c.s)));
        chamar(put("/api/odrcon/condominios/" + c.t1 + "/sindicos/" + UUID.randomUUID()), Quem.odrcon(),
                status().isNotFound(), null);
        chamar(put("/api/odrcon/condominios/" + UUID.randomUUID() + "/sindicos/" + ana), Quem.odrcon(),
                status().isNotFound(), null);

        // desvincular o último síndico de T2: fica sem principal
        chamar(delete("/api/odrcon/condominios/" + c.t2 + "/sindicos/" + ana), Quem.odrcon(), status().isNoContent(), null);
        assertEquals(null, sindicoPrincipal(c.t2));
    }

    @Test
    void validacaoEAcesso() throws Exception {
        c = new Cenario(jdbc).criar();
        Map<String, Object> invalido = new HashMap<>();
        invalido.put("nome", "");
        invalido.put("email", "nao-e-email");
        invalido.put("telefone", "123");
        JsonNode erro = chamar(post("/api/odrcon/sindicos"), Quem.odrcon(), status().isBadRequest(), invalido);
        for (String campo : List.of("nome", "email", "telefone", "condominioId")) {
            assertTrue(erro.get("campos").has(campo), campo);
        }
        chamar(post("/api/odrcon/sindicos"), Quem.odrcon(), status().isNotFound(), Map.of(
                "nome", "Fulano", "email", "fulano.apib@teste.invalid", "condominioId", UUID.randomUUID().toString()));
        assertEquals(0, jdbc.sql("select count(*) from auth.users where email = 'fulano.apib@teste.invalid'")
                .query(Long.class).single());
        chamar(get("/api/odrcon/sindicos"), Quem.sindico(c.s), status().isForbidden(), null);
        chamar(post("/api/odrcon/sindicos"), null, status().isUnauthorized(), Map.of("nome", "x"));
    }
}
