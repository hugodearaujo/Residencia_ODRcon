package com.hugodearaujo.whatsapp.ia;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import java.util.List;
import java.util.Map;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import com.hugodearaujo.whatsapp.odr.Documento;

import tools.jackson.databind.ObjectMapper;

class LlmMediadorTest {

    private final ChatGravado llm = new ChatGravado();
    private final LlmMediador mediador = new LlmMediador(llm, new ObjectMapper());

    @Test
    @DisplayName("reescrever tira rótulo e aspas que o modelo às vezes devolve")
    void reescreverLimpaRotuloEAspas() {
        llm.resposta = "  Reescrita sugerida: \"O morador pede que o vizinho reduza o volume.\"  ";

        String texto = mediador.reescrever("o vizinho é um babaca e faz barulho", false, List.of());

        assertThat(texto).isEqualTo("O morador pede que o vizinho reduza o volume.");
        assertThat(llm.usuario).contains("o vizinho é um babaca e faz barulho");
    }

    @Test
    @DisplayName("reescrever entende rótulos alternativos e aspas curvas")
    void reescreverLimpaOutrosRotulos() {
        llm.resposta = "Mensagem reescrita: “texto limpo”";
        assertThat(mediador.reescrever("x", false, List.of())).isEqualTo("texto limpo");

        llm.resposta = "Texto reescrito: texto sem aspas";
        assertThat(mediador.reescrever("x", false, List.of())).isEqualTo("texto sem aspas");

        llm.resposta = "Versão reescrita: outro texto";
        assertThat(mediador.reescrever("x", false, List.of())).isEqualTo("outro texto");
    }

    @Test
    @DisplayName("reescrever não estraga texto que já está limpo")
    void reescreverTextoLimpo() {
        llm.resposta = "O morador relata barulho após as 22h.";

        assertThat(mediador.reescrever("barulho", false, List.of()))
                .isEqualTo("O morador relata barulho após as 22h.");
    }

    @Test
    @DisplayName("normas do condomínio entram no prompt de reescrita")
    void reescreverComDocumentos() {
        llm.resposta = "ok";

        mediador.reescrever("barulho", false, List.of(
                new Documento("Regimento Interno", "Art. 10: silêncio após 22h.", "regimento"),
                new Documento("Estatuto", "Art. 1: destinação residencial.", null)));

        assertThat(llm.sistema).contains("Normas do condomínio (use apenas como diz a regra 5)");
        assertThat(llm.sistema).contains("REGIMENTO: Regimento Interno\nArt. 10: silêncio após 22h.");
        assertThat(llm.sistema).contains(": Estatuto\nArt. 1: destinação residencial.");
        assertThat(llm.temperatura).isEqualTo(0.3);
        assertThat(llm.maxTokens).isEqualTo(800);
    }

    @Test
    @DisplayName("reescrever diz ao modelo se a reclamação vai para o vizinho ou para o síndico")
    void reescreverIndicaODestinatario() {
        llm.resposta = "ok";

        mediador.reescrever("barulho", false, List.of());
        assertThat(llm.usuario).contains("Destinatário: o vizinho").contains("Reclamação: \"barulho\"");
        assertThat(llm.sistema).contains("Escreva na primeira pessoa");

        mediador.reescrever("barulho", true, List.of());
        assertThat(llm.usuario).contains("Destinatário: o síndico");
    }

    @Test
    @DisplayName("redigirTermo entrega só o documento, sem o que o modelo escreve antes ou depois")
    void redigirTermoCortaComentarios() {
        llm.resposta = """
                Segue o termo:

                TERMO DE ACORDO E COMPROMISSO
                Cláusula 1.
                ---
                Documento gerado automaticamente pela plataforma ODRCon
                Sistema de mediação SofIA em 01/02/2026 10:00

                Pendências para conferência antes da assinatura: CPF das partes.""";
        Mediador.DadosTermo dados = new Mediador.DadosTermo("Barulho", "mediacao", "01/02/2026",
                "Música alta", "Ana", "João", "Jardim", "Rua 1", "N/I", true, "resumo");

        String termo = mediador.redigirTermo(dados, List.of());

        assertThat(termo).startsWith("TERMO DE ACORDO E COMPROMISSO")
                .endsWith("Sistema de mediação SofIA em 01/02/2026 10:00")
                .doesNotContain("Segue o termo", "Pendências");
    }

    @Test
    @DisplayName("resposta é reescrita com a reclamação como contexto")
    void reescreverResposta() {
        llm.resposta = "  \"Entendo o incômodo com o barulho e vou evitar depois das 22h.\"  ";

        String texto = mediador.reescreverResposta("barulho à noite", "vou parar", false);

        assertThat(texto).isEqualTo("Entendo o incômodo com o barulho e vou evitar depois das 22h.");
        assertThat(llm.usuario).contains("barulho à noite").contains("vou parar");
        assertThat(llm.sistema).contains("2 frases, entre 180 e 280 caracteres");
    }

    @Test
    @DisplayName("resposta do síndico é marcada como do síndico para o modelo")
    void reescreverRespostaDoSindico() {
        llm.resposta = "ok";

        mediador.reescreverResposta("lâmpada queimada", "pedi ao zelador", true);

        assertThat(llm.usuario).contains("Reclamação recebida pelo síndico").contains("Resposta do síndico");
        assertThat(llm.sistema).contains("Quando quem responde é o síndico");
    }

    @Test
    @DisplayName("avaliarGravidade lê o JSON mesmo cercado de texto")
    void avaliarGravidade() {
        llm.resposta = "Aqui está: {\"critico\": true, \"categoria\": \"crime\", "
                + "\"motivo\": \"relato de agressão\"} fim.";

        Mediador.Avaliacao avaliacao = mediador.avaliarGravidade("meu vizinho me agrediu");

        assertThat(avaliacao.critico()).isTrue();
        assertThat(avaliacao.categoria()).isEqualTo("crime");
        assertThat(avaliacao.motivo()).isEqualTo("relato de agressão");
        assertThat(llm.esquemaJson).isNotNull();
        assertThat(llm.temperatura).isZero();
    }

    @Test
    @DisplayName("avaliarGravidade usa os padrões quando o JSON vem incompleto")
    void avaliarGravidadeComJsonIncompleto() {
        llm.resposta = "{\"critico\": false}";

        Mediador.Avaliacao avaliacao = mediador.avaliarGravidade("barulho");

        assertThat(avaliacao.critico()).isFalse();
        assertThat(avaliacao.categoria()).isEqualTo("nenhuma");
        assertThat(avaliacao.motivo()).isEmpty();
    }

    @Test
    @DisplayName("avaliarGravidade falha quando a IA não devolve JSON")
    void avaliarGravidadeSemJson() {
        llm.resposta = "não sei responder";

        assertThatThrownBy(() -> mediador.avaliarGravidade("x"))
                .isInstanceOf(IllegalStateException.class)
                .hasMessageContaining("JSON");
    }

    @Test
    @DisplayName("recusa da IA na análise vira caso crítico")
    void avaliarGravidadeComRecusa() {
        llm.erro = new RecusaDaIaException("violence");

        Mediador.Avaliacao avaliacao = mediador.avaliarGravidade("texto");

        assertThat(avaliacao.critico()).isTrue();
        assertThat(avaliacao.categoria()).isEqualTo("recusado");
        assertThat(avaliacao.motivo()).contains("violence");
    }

    @Test
    @DisplayName("proporSolucao usa os textos padrão quando não há histórico nem documentos")
    void proporSolucaoSemContexto() {
        llm.resposta = "Proposta de meio-termo";

        String proposta = mediador.proporSolucao("barulho", List.of(), List.of());

        assertThat(proposta).isEqualTo("Proposta de meio-termo");
        assertThat(llm.sistema).contains("mediação de conflitos");
        assertThat(llm.usuario).contains("barulho").contains("Sem conversas registradas")
                .contains("Sem documentos disponíveis").contains("MEIO TERMO");
        assertThat(llm.maxTokens).isEqualTo(600);
        assertThat(llm.temperatura).isEqualTo(0.7);
    }

    @Test
    @DisplayName("proporSolucao inclui histórico e documentos (conteúdo cortado em 500)")
    void proporSolucaoComContexto() {
        llm.resposta = "ok";
        String conteudoLongo = "x".repeat(600);

        mediador.proporSolucao("barulho", List.of("[usuario]: resposta do vizinho"),
                List.of(new Documento("Regimento", conteudoLongo, "regimento")));

        assertThat(llm.usuario).contains("[usuario]: resposta do vizinho");
        assertThat(llm.usuario).contains("Regimento (regimento): " + "x".repeat(500));
        assertThat(llm.usuario).doesNotContain("x".repeat(501));
    }

    @Test
    @DisplayName("redigirTermo distingue resumo de conversas e preenche os dados")
    void redigirTermo() {
        llm.resposta = "TERMO";
        Mediador.DadosTermo dados = new Mediador.DadosTermo("Barulho", "mediacao", "01/02/2026",
                "Música alta", "Ana", "João", "Jardim", "Rua 1", "N/I", true, "resumo do acordo");

        String termo = mediador.redigirTermo(dados, List.of());

        assertThat(termo).isEqualTo("TERMO");
        assertThat(llm.sistema).contains("TERMO DE ACORDO E COMPROMISSO");
        assertThat(llm.usuario).contains("- Título: Barulho", "- Descrição do problema: Música alta",
                "- Requerente: Ana", "- Requerido: João", "- Nome: Jardim", "RESUMO DA MEDIAÇÃO:");
        assertThat(llm.usuario).doesNotContain("CONVERSAS DA MEDIAÇÃO:");
        assertThat(llm.maxTokens).isEqualTo(2000);
    }

    @Test
    @DisplayName("redigirTermo usa conversas quando não há resumo")
    void redigirTermoSemResumo() {
        llm.resposta = "TERMO";
        Mediador.DadosTermo dados = new Mediador.DadosTermo("Barulho", "mediacao", "01/02/2026",
                "Música alta", "Ana", "João", "Jardim", "Rua 1", null, false, "Ana: oi");

        mediador.redigirTermo(dados, List.of());

        assertThat(llm.usuario).contains("CONVERSAS DA MEDIAÇÃO:").contains("Ana: oi");
        assertThat(llm.usuario).doesNotContain("RESUMO DA MEDIAÇÃO:");
    }

    @Test
    @DisplayName("resumirParaSindico preenche os dados do requerimento")
    void resumirParaSindico() {
        llm.resposta = "RESUMO";
        Mediador.DadosResumo dados = new Mediador.DadosResumo("Barulho", "mediacao", "01/02/2026",
                "Ana", "João", "Jardim", "Ana: oi\nJoão: olá");

        String resumo = mediador.resumirParaSindico(dados, List.of());

        assertThat(resumo).isEqualTo("RESUMO");
        assertThat(llm.sistema).contains("RESUMO EXECUTIVO DA MEDIAÇÃO");
        assertThat(llm.usuario).contains("- Título: Barulho", "- Requerente: Ana", "- Requerido: João",
                "Ana: oi\nJoão: olá");
        assertThat(llm.maxTokens).isEqualTo(1500);
    }

    private static class ChatGravado implements ChatLlm {

        private String sistema;
        private String usuario;
        private int maxTokens;
        private double temperatura;
        private Map<String, Object> esquemaJson;
        private String resposta = "";
        private RuntimeException erro;

        @Override
        public String chat(String sistema, String usuario, int maxTokens, double temperatura,
                           Map<String, Object> esquemaJson) {
            this.sistema = sistema;
            this.usuario = usuario;
            this.maxTokens = maxTokens;
            this.temperatura = temperatura;
            this.esquemaJson = esquemaJson;
            if (erro != null) {
                throw erro;
            }
            return resposta;
        }
    }
}
