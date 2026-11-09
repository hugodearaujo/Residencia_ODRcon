package com.hugodearaujo.painel.auth;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.cookie;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.mock.web.MockHttpSession;
import org.springframework.test.annotation.DirtiesContext;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

import com.hugodearaujo.painel.Fixtures;

import jakarta.servlet.http.Cookie;

/**
 * O fluxo das telas com o cookie XSRF-TOKEN de verdade. Contexto próprio e nenhum csrf() de teste:
 * o csrf() do spring-security-test troca o repositório de tokens do filtro no contexto inteiro.
 * (Ciclo de vida por método: com PER_CLASS a instância seria injetada com o contexto antigo.)
 */
@SpringBootTest
@AutoConfigureMockMvc
@DirtiesContext(classMode = DirtiesContext.ClassMode.BEFORE_CLASS)
class CsrfFluxoTest {

    @Autowired
    MockMvc mvc;
    @Autowired
    JdbcTemplate jdbc;

    @BeforeEach
    void preparar() {
        Fixtures.criar(jdbc);
    }

    @AfterEach
    void limpar() {
        Fixtures.limpar(jdbc);
    }

    @Test
    void cookieDoCsrfLoginELogout() throws Exception {
        String login = """
                {"email":"%s","senha":"%s","area":"sindico"}""".formatted(Fixtures.EMAIL_S1, Fixtures.SENHA);

        MvcResult c = mvc.perform(get("/api/auth/csrf")).andExpect(status().isNoContent())
                .andExpect(cookie().exists("XSRF-TOKEN"))
                .andExpect(cookie().httpOnly("XSRF-TOKEN", false))
                .andReturn();
        String token = c.getResponse().getCookie("XSRF-TOKEN").getValue();

        // cookie sem o header: barrado
        mvc.perform(post("/api/auth/login").cookie(new Cookie("XSRF-TOKEN", token))
                        .contentType(MediaType.APPLICATION_JSON).content(login))
                .andExpect(status().isForbidden()).andExpect(jsonPath("$.erro").exists());
        // header com outro valor: barrado
        mvc.perform(post("/api/auth/login").cookie(new Cookie("XSRF-TOKEN", token)).header("X-XSRF-TOKEN", "outro")
                        .contentType(MediaType.APPLICATION_JSON).content(login))
                .andExpect(status().isForbidden());
        // cookie + header iguais: entra, e o token é trocado
        MvcResult r = mvc.perform(post("/api/auth/login").cookie(new Cookie("XSRF-TOKEN", token))
                        .header("X-XSRF-TOKEN", token)
                        .contentType(MediaType.APPLICATION_JSON).content(login))
                .andExpect(status().isOk())
                .andExpect(cookie().exists("XSRF-TOKEN"))
                .andReturn();
        String novo = r.getResponse().getCookie("XSRF-TOKEN").getValue();
        MockHttpSession sessao = (MockHttpSession) r.getRequest().getSession(false);

        // logout com o token novo
        mvc.perform(post("/api/auth/logout").session(sessao).cookie(new Cookie("XSRF-TOKEN", novo))
                        .header("X-XSRF-TOKEN", novo))
                .andExpect(status().isNoContent());
        mvc.perform(get("/api/auth/sessao").session(sessao)).andExpect(status().isUnauthorized());
    }

    /** Sem Set-Cookie nos arquivos estáticos, o Cloudflare pode guardá-los; as telas e a API seguem com o cookie. */
    @Test
    void arquivosEstaticosSaemSemCookie() throws Exception {
        mvc.perform(get("/assets/react-abc123.js"))
                .andExpect(cookie().doesNotExist("XSRF-TOKEN"))
                .andExpect(header().doesNotExist("Set-Cookie"));
        mvc.perform(get("/favicon.svg"))
                .andExpect(cookie().doesNotExist("XSRF-TOKEN"))
                .andExpect(header().doesNotExist("Set-Cookie"));

        mvc.perform(get("/sindico/entrar")).andExpect(cookie().exists("XSRF-TOKEN"));
        mvc.perform(get("/api/auth/csrf")).andExpect(cookie().exists("XSRF-TOKEN"));
    }
}
