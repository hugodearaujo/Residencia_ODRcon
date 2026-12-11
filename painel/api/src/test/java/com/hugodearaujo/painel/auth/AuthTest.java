package com.hugodearaujo.painel.auth;

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.containsString;
import static org.hamcrest.Matchers.hasSize;
import static org.hamcrest.Matchers.nullValue;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.cookie;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.time.OffsetDateTime;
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
import org.springframework.mock.web.MockHttpSession;
import org.springframework.security.core.context.SecurityContext;
import org.springframework.security.web.context.HttpSessionSecurityContextRepository;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.test.web.servlet.request.RequestPostProcessor;

import com.hugodearaujo.painel.Fixtures;


@SpringBootTest
@AutoConfigureMockMvc
@TestInstance(TestInstance.Lifecycle.PER_CLASS)
class AuthTest {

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

    private static String login(String email, String senha, String area) {
        return """
                {"email":"%s","senha":"%s","area":"%s"}""".formatted(email, senha, area);
    }

    private static RequestPostProcessor ip(String ip) {
        return r -> {
            r.setRemoteAddr(ip);
            return r;
        };
    }

    @Test
    void loginDoSindicoCriaSessaoComAreaECondominios() throws Exception {
        MvcResult r = mvc.perform(post("/api/auth/login").with(csrf()).with(ip("10.0.0.1"))
                        .contentType(MediaType.APPLICATION_JSON).content(login(Fixtures.EMAIL_S1, Fixtures.SENHA, "sindico")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.usuario.id").value(Fixtures.S1.toString()))
                .andExpect(jsonPath("$.usuario.nome").value("Síndica Teste Um"))
                .andExpect(jsonPath("$.usuario.telefone").value("(79) 90000-0001"))
                .andExpect(jsonPath("$.area").value("sindico"))
                .andExpect(jsonPath("$.condominios", hasSize(1)))
                .andExpect(jsonPath("$.condominios[0].id").value(Fixtures.T1.toString()))
                .andExpect(jsonPath("$.condominios[0].demo").value(false))
                .andExpect(cookie().exists("XSRF-TOKEN"))
                .andReturn();

        MockHttpSession sessao = (MockHttpSession) r.getRequest().getSession(false);
        assertThat(sessao).isNotNull();
        SecurityContext ctx = (SecurityContext) sessao.getAttribute(
                HttpSessionSecurityContextRepository.SPRING_SECURITY_CONTEXT_KEY);
        assertThat(ctx.getAuthentication().getPrincipal()).isInstanceOf(UsuarioLogado.class);
        assertThat(ctx.getAuthentication().getAuthorities()).extracting(Object::toString).containsExactly("ROLE_SINDICO");

        // a sessão vale para as rotas do síndico, não para as da ODRCon
        mvc.perform(get("/api/auth/sessao").session(sessao))
                .andExpect(status().isOk()).andExpect(jsonPath("$.area").value("sindico"));
        mvc.perform(get("/api/sindico/condominios/" + Fixtures.T1 + "/unidades").session(sessao))
                .andExpect(status().isOk());
        mvc.perform(get("/api/odrcon/condominios/" + Fixtures.T1 + "/dados").session(sessao))
                .andExpect(status().isForbidden()).andExpect(jsonPath("$.erro").exists());

        // visita registrada; no segundo login, ultimoAcessoAnterior = a visita anterior
        OffsetDateTime primeira = jdbc.queryForObject(
                "select ultima_em from painel.visitas where user_id = ? and area = 'sindico'", OffsetDateTime.class, Fixtures.S1);
        assertThat(primeira).isNotNull();
        MvcResult r2 = mvc.perform(post("/api/auth/login").with(csrf()).with(ip("10.0.0.1")).session(sessao)
                        .contentType(MediaType.APPLICATION_JSON).content(login(Fixtures.EMAIL_S1, Fixtures.SENHA, "sindico")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.ultimoAcessoAnterior").exists())
                .andReturn();
        assertThat(r2.getResponse().getContentAsString()).doesNotContain("\"ultimoAcessoAnterior\":null");
        // sessão nova a cada login
        assertThat(r2.getRequest().getSession(false).getId()).isNotEqualTo(sessao.getId());
        assertThat(sessao.isInvalid()).isTrue();
    }

    @Test
    void loginDaEquipeOdrcon() throws Exception {
        MvcResult r = mvc.perform(post("/api/auth/login").with(csrf()).with(ip("10.0.0.2"))
                        .contentType(MediaType.APPLICATION_JSON).content(login(Fixtures.EMAIL_EQUIPE, Fixtures.SENHA, "odrcon")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.area").value("odrcon"))
                .andExpect(jsonPath("$.condominios", hasSize(0)))
                .andReturn();
        MockHttpSession sessao = (MockHttpSession) r.getRequest().getSession(false);
        mvc.perform(get("/api/odrcon/condominios/" + Fixtures.T1 + "/dados").session(sessao)).andExpect(status().isOk());
        mvc.perform(get("/api/sindico/condominios/" + Fixtures.T1 + "/unidades").session(sessao))
                .andExpect(status().isForbidden());
    }

    @Test
    void senhaErradaDa401() throws Exception {
        mvc.perform(post("/api/auth/login").with(csrf()).with(ip("10.0.0.3"))
                        .contentType(MediaType.APPLICATION_JSON).content(login(Fixtures.EMAIL_S1, "errada123", "sindico")))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.erro").value("E-mail ou senha incorretos."));
        mvc.perform(post("/api/auth/login").with(csrf()).with(ip("10.0.0.3"))
                        .contentType(MediaType.APPLICATION_JSON).content(login("ninguem@painel.test", "x", "sindico")))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void areaErradaDa403() throws Exception {
        // síndico tentando a área da ODRCon
        mvc.perform(post("/api/auth/login").with(csrf()).with(ip("10.0.0.4"))
                        .contentType(MediaType.APPLICATION_JSON).content(login(Fixtures.EMAIL_S1, Fixtures.SENHA, "odrcon")))
                .andExpect(status().isForbidden()).andExpect(jsonPath("$.erro").exists());
        // equipe tentando a área do síndico
        mvc.perform(post("/api/auth/login").with(csrf()).with(ip("10.0.0.4"))
                        .contentType(MediaType.APPLICATION_JSON).content(login(Fixtures.EMAIL_EQUIPE, Fixtures.SENHA, "sindico")))
                .andExpect(status().isForbidden());
        // papel sindico sem nenhum condomínio
        mvc.perform(post("/api/auth/login").with(csrf()).with(ip("10.0.0.4"))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(login(Fixtures.EMAIL_SEM_CONDOMINIO, Fixtures.SENHA, "sindico")))
                .andExpect(status().isForbidden());
    }

    @Test
    void cincoFalhasBloqueiamComRetryAfter() throws Exception {
        for (int i = 0; i < 5; i++) {
            mvc.perform(post("/api/auth/login").with(csrf()).with(ip("10.0.0.5"))
                            .contentType(MediaType.APPLICATION_JSON).content(login(Fixtures.EMAIL_S2, "errada" + i, "sindico")))
                    .andExpect(status().isUnauthorized());
        }
        // bloqueado mesmo com a senha certa
        mvc.perform(post("/api/auth/login").with(csrf()).with(ip("10.0.0.5"))
                        .contentType(MediaType.APPLICATION_JSON).content(login(Fixtures.EMAIL_S2, Fixtures.SENHA, "sindico")))
                .andExpect(status().isTooManyRequests())
                .andExpect(header().exists("Retry-After"))
                .andExpect(jsonPath("$.erro", containsString("Muitas tentativas")));
        // outro IP não é afetado
        mvc.perform(post("/api/auth/login").with(csrf()).with(ip("10.0.0.6"))
                        .contentType(MediaType.APPLICATION_JSON).content(login(Fixtures.EMAIL_S2, Fixtures.SENHA, "sindico")))
                .andExpect(status().isOk());
    }

    @Test
    void postSemCsrfDa403() throws Exception {
        mvc.perform(post("/api/auth/login").with(ip("10.0.0.7"))
                        .contentType(MediaType.APPLICATION_JSON).content(login(Fixtures.EMAIL_S1, Fixtures.SENHA, "sindico")))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.erro").exists());

        // o fluxo com o cookie XSRF-TOKEN está em CsrfFluxoTest (precisa de um contexto sem o csrf() de teste)

        // logado, mas PUT sem o header continua barrado
        mvc.perform(put("/api/conta").with(Fixtures.sindico(Fixtures.S1))
                        .contentType(MediaType.APPLICATION_JSON).content("{\"nome\":\"X\"}"))
                .andExpect(status().isForbidden());
    }

    @Test
    void semSessaoDa401EmJson() throws Exception {
        mvc.perform(get("/api/auth/sessao")).andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.erro").exists());
        mvc.perform(get("/api/sindico/condominios/" + Fixtures.T1 + "/dialogos")).andExpect(status().isUnauthorized());
        mvc.perform(get("/api/publico/config")).andExpect(status().isOk())
                .andExpect(jsonPath("$.suporteWhatsapp").value("5579998150492"))
                .andExpect(jsonPath("$.suporteWhatsappExibicao").value("(79) 99815-0492"));
    }

    @Test
    void logoutEncerraASessao() throws Exception {
        MvcResult r = mvc.perform(post("/api/auth/login").with(csrf()).with(ip("10.0.0.8"))
                        .contentType(MediaType.APPLICATION_JSON).content(login(Fixtures.EMAIL_S1, Fixtures.SENHA, "sindico")))
                .andExpect(status().isOk()).andReturn();
        MockHttpSession sessao = (MockHttpSession) r.getRequest().getSession(false);
        mvc.perform(post("/api/auth/logout").with(csrf()).session(sessao)).andExpect(status().isNoContent());
        assertThat(sessao.isInvalid()).isTrue();
    }

    @Test
    void contaETrocaDeSenha() throws Exception {
        UUID eu = Fixtures.SEM_CONDOMINIO;
        RequestPostProcessor logado = Fixtures.sindico(eu);
        mvc.perform(put("/api/conta").with(logado).with(csrf()).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"nome\":\"  Nome   Novo \",\"telefone\":\"+55 79 8877-0001\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.nome").value("Nome Novo"))
                .andExpect(jsonPath("$.telefone").value("(79) 98877-0001"));
        mvc.perform(put("/api/conta").with(logado).with(csrf()).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"nome\":\"Nome Novo\",\"telefone\":\"1234\"}"))
                .andExpect(status().isBadRequest()).andExpect(jsonPath("$.campos.telefone").exists());
        mvc.perform(put("/api/conta").with(logado).with(csrf()).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"nome\":\"Nome Novo\",\"telefone\":null}"))
                .andExpect(status().isOk()).andExpect(jsonPath("$.telefone").value(nullValue()));

        // senha: atual errada → 400; curta → 400; certa → 204 e a nova passa a valer
        mvc.perform(post("/api/auth/senha").with(logado).with(csrf()).with(ip("10.0.0.9"))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"senhaAtual\":\"errada\",\"novaSenha\":\"OutraSenha@1\"}"))
                .andExpect(status().isBadRequest()).andExpect(jsonPath("$.campos.senhaAtual").exists());
        mvc.perform(post("/api/auth/senha").with(logado).with(csrf()).with(ip("10.0.0.9"))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"senhaAtual\":\"Teste@12345\",\"novaSenha\":\"curta\"}"))
                .andExpect(status().isBadRequest()).andExpect(jsonPath("$.campos.novaSenha").exists());
        mvc.perform(post("/api/auth/senha").with(logado).with(csrf()).with(ip("10.0.0.9"))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"senhaAtual\":\"Teste@12345\",\"novaSenha\":\"OutraSenha@1\"}"))
                .andExpect(status().isNoContent());
        String hash = jdbc.queryForObject("select encrypted_password from auth.users where id = ?", String.class, eu);
        assertThat(hash).startsWith("$2a$10$");
        Boolean confere = jdbc.queryForObject("select extensions.crypt('OutraSenha@1', ?) = ?", Boolean.class, hash, hash);
        assertThat(confere).isTrue();
        // devolve a senha das fixtures (outros testes entram com ela)
        jdbc.update("update auth.users set encrypted_password = extensions.crypt(?, extensions.gen_salt('bf', 4)) where id = ?",
                Fixtures.SENHA, eu);
    }
}
