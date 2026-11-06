package com.hugodearaujo.painel.dialogos;

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.contains;
import static org.hamcrest.Matchers.containsInAnyOrder;
import static org.hamcrest.Matchers.hasSize;
import static org.hamcrest.Matchers.nullValue;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.util.UUID;

import org.junit.jupiter.api.AfterAll;
import org.junit.jupiter.api.BeforeAll;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.TestInstance;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;

import com.hugodearaujo.painel.Fixtures;

/** A promessa central do painel: o síndico vê o resultado das mediações sem ler as conversas dos vizinhos. */
@SpringBootTest
@AutoConfigureMockMvc
@TestInstance(TestInstance.Lifecycle.PER_CLASS)
class DialogosTest {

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

    @BeforeEach
    void ultimaVisitaHaQuatroDiasEMeio() {
        jdbc.update("delete from painel.visitas where user_id = ?", Fixtures.S1);
        jdbc.update("""
                insert into painel.visitas (user_id, area, anterior_em, ultima_em)
                values (?, 'sindico', now() - interval '4 days 12 hours', now() - interval '1 hour')
                """, Fixtures.S1);
    }

    private ResultActions comoS1(String url) throws Exception {
        return mvc.perform(get(url).with(Fixtures.sindico(Fixtures.S1)));
    }

    private String corpo(String url) throws Exception {
        return comoS1(url).andExpect(status().isOk()).andReturn().getResponse().getContentAsString();
    }

    @Test
    void listaNaoTemTextoDeNenhumDialogo() throws Exception {
        String json = corpo(BASE + "/dialogos?tamanho=100");
        assertThat(json).doesNotContain("SEGREDO").doesNotContain("PROPOSTA-SECRETA").doesNotContain("TERMO-")
                .doesNotContain("DESCRICAO").doesNotContain("RESPOSTA-DO-SINDICO")
                .doesNotContain("descricao").doesNotContain("Morador Um").doesNotContain("Moradora Dois");
        comoS1(BASE + "/dialogos?tamanho=100")
                .andExpect(jsonPath("$.total").value(7))
                .andExpect(jsonPath("$.itens", hasSize(7)))
                // mais recentes primeiro
                .andExpect(jsonPath("$.itens[*].id").value(contains(Fixtures.C5.toString(), Fixtures.C6.toString(),
                        Fixtures.C3.toString(), Fixtures.C2.toString(), Fixtures.C4.toString(), Fixtures.C1.toString(),
                        Fixtures.C7.toString())));
    }

    @Test
    void naoPartesemAcordoNaoVeTermoNemConteudo() throws Exception {
        String json = corpo(BASE + "/dialogos/" + Fixtures.C2);
        assertThat(json).doesNotContain("SEGREDO");
        comoS1(BASE + "/dialogos/" + Fixtures.C2)
                .andExpect(jsonPath("$.estado").value("ENCERRADO_SEM_ACORDO"))
                .andExpect(jsonPath("$.sindicoEParte").value(false))
                .andExpect(jsonPath("$.termoAcordo").value(nullValue()))
                .andExpect(jsonPath("$.conteudo").value(nullValue()))
                .andExpect(jsonPath("$.temTermoAcordo").value(false))
                .andExpect(jsonPath("$.aceite.requerido").value("ACEITO"))
                .andExpect(jsonPath("$.termoAceite.versao").value("1"))
                .andExpect(jsonPath("$.termoAceite.texto", hasSize(6)))
                .andExpect(jsonPath("$.levadoAoSindicoId").value(Fixtures.C3.toString()))
                .andExpect(jsonPath("$.linhaDoTempo[*].tipo").value(contains("ABERTO", "ACEITE", "SEM_ACORDO",
                        "LEVADO_AO_SINDICO")))
                .andExpect(jsonPath("$.linhaDoTempo[1].texto").value("O Apto 102 aceitou o termo e respondeu"));
    }

    @Test
    void naoParteComAcordoVeSoOTermoDeAcordo() throws Exception {
        String json = corpo(BASE + "/dialogos/" + Fixtures.C1);
        assertThat(json).doesNotContain("SEGREDO");
        comoS1(BASE + "/dialogos/" + Fixtures.C1)
                .andExpect(jsonPath("$.estado").value("ENCERRADO_COM_ACORDO"))
                .andExpect(jsonPath("$.termoAcordo").value("TERMO-DE-ACORDO-C1"))
                .andExpect(jsonPath("$.temTermoAcordo").value(true))
                .andExpect(jsonPath("$.conteudo").value(nullValue()));

        // acordo pela proposta da SophIA: termo sim, proposta não
        String c7 = corpo(BASE + "/dialogos/" + Fixtures.C7);
        assertThat(c7).doesNotContain("PROPOSTA-SECRETA").doesNotContain("SEGREDO").contains("TERMO-C7");
        comoS1(BASE + "/dialogos/" + Fixtures.C7)
                .andExpect(jsonPath("$.linhaDoTempo[*].tipo").value(contains("ABERTO", "ACEITE", "PROPOSTA", "ACORDO")));
    }

    @Test
    void parteLevadoVeDescricaoEOrigem() throws Exception {
        comoS1(BASE + "/dialogos/" + Fixtures.C3)
                .andExpect(jsonPath("$.tipo").value("SINDICO"))
                .andExpect(jsonPath("$.origem").value("LEVADO"))
                .andExpect(jsonPath("$.casoOrigemId").value(Fixtures.C2.toString()))
                .andExpect(jsonPath("$.unidadeRequerida").value(nullValue()))
                .andExpect(jsonPath("$.sindicoEParte").value(true))
                .andExpect(jsonPath("$.conteudo.descricao").value("DESCRICAO-PARA-O-SINDICO-C3"))
                .andExpect(jsonPath("$.conteudo.mensagens", hasSize(0)))
                .andExpect(jsonPath("$.aceite.requerido").value("PENDENTE"))
                .andExpect(jsonPath("$.aceite.requeridoEm").value(nullValue()));
    }

    @Test
    void parteDirecionadoVeMensagens() throws Exception {
        comoS1(BASE + "/dialogos/" + Fixtures.C4)
                .andExpect(jsonPath("$.origem").value("DIRECIONADO"))
                .andExpect(jsonPath("$.estado").value("AGUARDANDO_REQUERENTE_AVALIAR"))
                .andExpect(jsonPath("$.conteudo.descricao").value("DESCRICAO-DIRETA-C4"))
                .andExpect(jsonPath("$.conteudo.mensagens[0].autor").value("VOCE"))
                .andExpect(jsonPath("$.conteudo.mensagens[0].unidade").value(nullValue()))
                .andExpect(jsonPath("$.conteudo.mensagens[0].texto").value("RESPOSTA-DO-SINDICO-C4"))
                .andExpect(jsonPath("$.linhaDoTempo[1].texto").value("O síndico aceitou o termo e respondeu"));
    }

    @Test
    void aceitesDeduzidos() throws Exception {
        comoS1(BASE + "/dialogos/" + Fixtures.C5)
                .andExpect(jsonPath("$.estado").value("AGUARDANDO_REQUERIDO_ACEITAR"))
                .andExpect(jsonPath("$.aceite.requerente").value("ACEITO"))
                .andExpect(jsonPath("$.aceite.requerido").value("PENDENTE"));
        String c6 = corpo(BASE + "/dialogos/" + Fixtures.C6);
        assertThat(c6).doesNotContain("SEGREDO").doesNotContain("violencia");
        comoS1(BASE + "/dialogos/" + Fixtures.C6)
                .andExpect(jsonPath("$.aceite.requerido").value("ENCERRADO_PELA_SOPHIA"))
                .andExpect(jsonPath("$.linhaDoTempo[*].tipo").value(contains("ABERTO", "ENCERRADO_PELA_SOPHIA")));
    }

    @Test
    void comVoceVezDoSindicoPrimeiro() throws Exception {
        comoS1(BASE + "/com-voce")
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[*].id").value(contains(Fixtures.C3.toString(), Fixtures.C4.toString())))
                .andExpect(jsonPath("$[0].vezDe").value("SINDICO"))
                .andExpect(jsonPath("$[0].origem").value("LEVADO"))
                .andExpect(jsonPath("$[0].casoOrigemId").value(Fixtures.C2.toString()))
                .andExpect(jsonPath("$[0].nomeRequerente").value("Morador Um"))
                .andExpect(jsonPath("$[0].unidadeRequerente").value("101"))
                .andExpect(jsonPath("$[0].descricao").value("DESCRICAO-PARA-O-SINDICO-C3"))
                .andExpect(jsonPath("$[1].vezDe").value("MORADOR"))
                .andExpect(jsonPath("$[1].origem").value("DIRECIONADO"));
        // o outro síndico não tem nada com ele aqui (e nem acesso)
        mvc.perform(get(BASE + "/com-voce").with(Fixtures.sindico(Fixtures.S2))).andExpect(status().isForbidden());
    }

    @Test
    void filtrosEPaginacao() throws Exception {
        comoS1(BASE + "/dialogos?estado=ENCERRADO_COM_ACORDO")
                .andExpect(jsonPath("$.itens[*].id").value(containsInAnyOrder(Fixtures.C1.toString(), Fixtures.C7.toString())));
        comoS1(BASE + "/dialogos?estado=AGUARDANDO_REQUERIDO_ACEITAR,AGUARDANDO_REQUERENTE_AVALIAR")
                .andExpect(jsonPath("$.total").value(3));
        comoS1(BASE + "/dialogos?tipo=SINDICO")
                .andExpect(jsonPath("$.itens[*].id").value(containsInAnyOrder(Fixtures.C3.toString(), Fixtures.C4.toString())));
        comoS1(BASE + "/dialogos?unidade=101&tipo=VIZINHO")
                .andExpect(jsonPath("$.total").value(5));
        comoS1(BASE + "/dialogos?tamanho=2&pagina=2")
                .andExpect(jsonPath("$.total").value(7))
                .andExpect(jsonPath("$.pagina").value(2))
                .andExpect(jsonPath("$.itens", hasSize(2)));
        comoS1(BASE + "/dialogos?pagina=9")
                .andExpect(jsonPath("$.total").value(7)).andExpect(jsonPath("$.itens", hasSize(0)));
        comoS1(BASE + "/dialogos?estado=INVENTADO").andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.campos.estado").exists());
        comoS1(BASE + "/dialogos?mes=2026-13").andExpect(status().isBadRequest());
    }

    @Test
    void novoDesdeAUltimaVisita() throws Exception {
        comoS1(BASE + "/dialogos?tamanho=100")
                .andExpect(jsonPath("$.itens[?(@.novo == true)].id").value(containsInAnyOrder(
                        Fixtures.C3.toString(), Fixtures.C5.toString(), Fixtures.C6.toString())));
    }

    @Test
    void outroCondominioDa403EDialogoDeOutroCondominioDa404() throws Exception {
        mvc.perform(get("/api/sindico/condominios/" + Fixtures.T2 + "/dialogos").with(Fixtures.sindico(Fixtures.S1)))
                .andExpect(status().isForbidden()).andExpect(jsonPath("$.erro").exists());
        mvc.perform(get(BASE + "/dialogos/" + Fixtures.C1).with(Fixtures.sindico(Fixtures.S2)))
                .andExpect(status().isForbidden());
        // o caso C8 é de T2: pela URL de T1, não existe
        comoS1(BASE + "/dialogos/" + Fixtures.C8).andExpect(status().isNotFound());
        comoS1(BASE + "/dialogos/" + UUID.randomUUID()).andExpect(status().isNotFound());
        // a equipe da ODRCon não entra nas rotas do síndico
        mvc.perform(get(BASE + "/dialogos").with(Fixtures.equipe())).andExpect(status().isForbidden());
    }
}
