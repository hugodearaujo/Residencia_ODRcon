package com.hugodearaujo.painel.auth;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.after;
import static org.mockito.Mockito.clearInvocations;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.timeout;
import static org.mockito.Mockito.verify;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.time.Duration;
import java.util.regex.Pattern;

import org.junit.jupiter.api.AfterAll;
import org.junit.jupiter.api.BeforeAll;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.TestInstance;
import org.mockito.ArgumentCaptor;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.mock.web.MockHttpSession;
import org.springframework.test.context.TestPropertySource;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.request.RequestPostProcessor;

import com.hugodearaujo.painel.Fixtures;
import com.hugodearaujo.painel.email.Correio;

@SpringBootTest
@AutoConfigureMockMvc
@TestInstance(TestInstance.Lifecycle.PER_CLASS)
@TestPropertySource(properties = "painel.url-publica=https://painel.exemplo.test/")
class RedefinicaoDeSenhaTest {

    private static final Pattern LINK = Pattern.compile("https://painel\\.exemplo\\.test/(sindico|odrcon)/redefinir-senha#([A-Za-z0-9_-]{43})");

    @Autowired
    MockMvc mvc;
    @Autowired
    JdbcTemplate jdbc;
    @Autowired
    RedefinicaoDeSenha servico;
    @MockitoBean
    Correio correio;

    /** Relógio dos limites: cada teste começa com os limites zerados e avança o tempo quando precisa. */
    LimiteDeTentativasTest.Relogio relogio;

    @BeforeAll
    void preparar() {
        Fixtures.criar(jdbc);
    }

    @AfterAll
    void limpar() {
        jdbc.update("delete from painel.redefinicoes_senha where user_id::text like 'eeeeeeee-%'");
        Fixtures.limpar(jdbc);
    }

    @BeforeEach
    void zerar() {
        clearInvocations(correio);
        relogio = new LimiteDeTentativasTest.Relogio();
        servico.usarRelogio(relogio);
    }

    private void avancar(Duration tempo) {
        relogio.agora = relogio.agora.plus(tempo);
    }

    private static RequestPostProcessor ip(String ip) {
        return r -> {
            r.setRemoteAddr(ip);
            return r;
        };
    }

    private void pedir(String email, String area, String ip) throws Exception {
        mvc.perform(post("/api/auth/esqueci-senha").with(csrf()).with(ip(ip)).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"%s\",\"area\":\"%s\"}".formatted(email, area)))
                .andExpect(status().isAccepted());
    }

    /** Espera o e-mail (sai depois da resposta) e devolve [área, token] do link. */
    private String[] linkEnviado() {
        var captor = ArgumentCaptor.forClass(Correio.Mensagem.class);
        verify(correio, timeout(3000)).enviar(captor.capture());
        var m = LINK.matcher(captor.getValue().texto());
        assertThat(m.find()).as("link no texto").isTrue();
        assertThat(captor.getValue().html()).contains(m.group());
        return new String[] { m.group(1), m.group(2) };
    }

    private static String json(String token, String senha) {
        return senha == null ? "{\"token\":\"%s\"}".formatted(token) : "{\"token\":\"%s\",\"novaSenha\":\"%s\"}".formatted(token, senha);
    }

    @Test
    void sindicoPedeOLinkCriaASenhaNovaEJaEntra() throws Exception {
        pedir(Fixtures.EMAIL_S1, "sindico", "10.9.0.1");
        var captor = ArgumentCaptor.forClass(Correio.Mensagem.class);
        verify(correio, timeout(3000)).enviar(captor.capture());
        Correio.Mensagem m = captor.getValue();
        assertThat(m.para()).isEqualTo(Fixtures.EMAIL_S1);
        assertThat(m.assunto()).isEqualTo("Crie uma senha nova para o Painel do síndico da ODRCon");
        assertThat(m.texto()).startsWith("Olá, Síndica.").contains("vale por 1 hora");
        var link = LINK.matcher(m.texto());
        assertThat(link.find()).isTrue();
        assertThat(link.group(1)).isEqualTo("sindico");
        String token = link.group(2);

        // O banco guarda só o hash
        assertThat(jdbc.queryForObject("select count(*) from painel.redefinicoes_senha where token_hash = ?", Integer.class,
                RedefinicaoDeSenha.hash(token))).isEqualTo(1);
        assertThat(jdbc.queryForObject("select count(*) from painel.redefinicoes_senha where token_hash = ?", Integer.class,
                token)).isZero();

        mvc.perform(post("/api/auth/redefinir-senha/conferir").with(csrf()).with(ip("10.9.0.1"))
                        .contentType(MediaType.APPLICATION_JSON).content(json(token, null)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.email").value(Fixtures.EMAIL_S1))
                .andExpect(jsonPath("$.area").value("sindico"));

        var r = mvc.perform(post("/api/auth/redefinir-senha").with(csrf()).with(ip("10.9.0.1"))
                        .contentType(MediaType.APPLICATION_JSON).content(json(token, "Nova@senha9")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.area").value("sindico"))
                .andExpect(jsonPath("$.usuario.id").value(Fixtures.S1.toString()))
                .andReturn();
        var sessao = (MockHttpSession) r.getRequest().getSession(false);
        mvc.perform(get("/api/auth/sessao").session(sessao)).andExpect(status().isOk());

        // Uma vez só
        mvc.perform(post("/api/auth/redefinir-senha").with(csrf()).with(ip("10.9.0.1"))
                        .contentType(MediaType.APPLICATION_JSON).content(json(token, "Outra@senha9")))
                .andExpect(status().isGone())
                .andExpect(jsonPath("$.erro").value("Este link não vale mais. Peça um novo."));

        // A senha nova entra; a antiga não
        mvc.perform(post("/api/auth/login").with(csrf()).with(ip("10.9.0.2")).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"%s\",\"senha\":\"Nova@senha9\",\"area\":\"sindico\"}".formatted(Fixtures.EMAIL_S1)))
                .andExpect(status().isOk());
        mvc.perform(post("/api/auth/login").with(csrf()).with(ip("10.9.0.2")).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"%s\",\"senha\":\"%s\",\"area\":\"sindico\"}".formatted(Fixtures.EMAIL_S1, Fixtures.SENHA)))
                .andExpect(status().isUnauthorized());

        jdbc.update("update auth.users set encrypted_password = extensions.crypt(?, extensions.gen_salt('bf', 10)) where id = ?",
                Fixtures.SENHA, Fixtures.S1);
    }

    @Test
    void usarUmLinkInvalidaOsOutrosDaMesmaPessoa() throws Exception {
        pedir(Fixtures.EMAIL_EQUIPE, "odrcon", "10.9.1.1");
        String primeiro = linkEnviado()[1];
        clearInvocations(correio);
        avancar(Duration.ofSeconds(61));
        pedir(Fixtures.EMAIL_EQUIPE, "odrcon", "10.9.1.1");
        String segundo = linkEnviado()[1];
        assertThat(segundo).isNotEqualTo(primeiro);

        mvc.perform(post("/api/auth/redefinir-senha").with(csrf()).with(ip("10.9.1.1"))
                        .contentType(MediaType.APPLICATION_JSON).content(json(segundo, Fixtures.SENHA)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.area").value("odrcon"));
        mvc.perform(post("/api/auth/redefinir-senha/conferir").with(csrf()).with(ip("10.9.1.1"))
                        .contentType(MediaType.APPLICATION_JSON).content(json(primeiro, null)))
                .andExpect(status().isGone());
    }

    @Test
    void equipeQuePedeNaTelaDoSindicoRecebeOLinkDaEquipe() throws Exception {
        pedir(Fixtures.EMAIL_EQUIPE, "sindico", "10.9.2.1");
        assertThat(linkEnviado()[0]).isEqualTo("odrcon");
    }

    @Test
    void emailSemContaOuSemAcessoAoPainelRespondeIgualENaoManda() throws Exception {
        pedir("ninguem.aqui@painel.test", "sindico", "10.9.3.1");
        pedir(Fixtures.EMAIL_SEM_CONDOMINIO, "sindico", "10.9.3.1");
        verify(correio, after(800).never()).enviar(any());
    }

    @Test
    void oMesmoEmailRecebeUmLinkPorMinutoEAte3PorHora() throws Exception {
        pedir(Fixtures.EMAIL_S2, "sindico", "10.9.4.1");
        verify(correio, timeout(3000).times(1)).enviar(any());
        // "Enviar de novo" antes do minuto: responde igual, mas não manda
        pedir(Fixtures.EMAIL_S2, "sindico", "10.9.4.1");
        verify(correio, after(800).times(1)).enviar(any());

        avancar(Duration.ofSeconds(61));
        pedir(Fixtures.EMAIL_S2, "sindico", "10.9.4.1");
        verify(correio, timeout(3000).times(2)).enviar(any());
        avancar(Duration.ofSeconds(61));
        pedir(Fixtures.EMAIL_S2, "sindico", "10.9.4.2");
        verify(correio, timeout(3000).times(3)).enviar(any());
        // O 4º da hora, mesmo depois do minuto e de outro IP: não manda
        avancar(Duration.ofSeconds(61));
        pedir(Fixtures.EMAIL_S2, "sindico", "10.9.4.3");
        verify(correio, after(800).times(3)).enviar(any());
        // Passada a hora do primeiro, volta a mandar
        avancar(Duration.ofMinutes(57));
        pedir(Fixtures.EMAIL_S2, "sindico", "10.9.4.3");
        verify(correio, timeout(3000).times(4)).enviar(any());
    }

    @Test
    void oMesmoIpPedeDezVezesPorHora() throws Exception {
        for (int i = 0; i < 10; i++) {
            pedir("ip" + i + "@painel.test", "sindico", "10.9.5.1");
        }
        mvc.perform(post("/api/auth/esqueci-senha").with(csrf()).with(ip("10.9.5.1")).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"ip10@painel.test\",\"area\":\"sindico\"}"))
                .andExpect(status().isTooManyRequests());
    }

    @Test
    void linkInventadoOuSenhaCurta() throws Exception {
        mvc.perform(post("/api/auth/redefinir-senha/conferir").with(csrf()).with(ip("10.9.6.1"))
                        .contentType(MediaType.APPLICATION_JSON).content(json("x".repeat(43), null)))
                .andExpect(status().isGone());
        mvc.perform(post("/api/auth/redefinir-senha").with(csrf()).with(ip("10.9.6.1"))
                        .contentType(MediaType.APPLICATION_JSON).content(json("x".repeat(43), "curta")))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.campos.novaSenha").value("A nova senha precisa ter de 8 a 72 caracteres."));
        // Sem o cookie de CSRF, nem o pedido do link passa
        mvc.perform(post("/api/auth/esqueci-senha").with(ip("10.9.6.1")).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"a@b.c\",\"area\":\"sindico\"}"))
                .andExpect(status().isForbidden());
        verify(correio, after(300).never()).enviar(any());
    }
}
