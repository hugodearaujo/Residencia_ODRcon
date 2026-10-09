package com.hugodearaujo.whatsapp.ia;

import java.net.http.HttpClient;
import java.time.Duration;
import java.time.ZoneId;
import java.time.ZonedDateTime;
import java.time.format.DateTimeFormatter;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.client.JdkClientHttpRequestFactory;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;

import com.hugodearaujo.whatsapp.odr.Documento;

import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;

/** Mediador via qualquer endpoint compatível com OpenAI /v1/chat/completions. */
@Component
public class LlmMediador implements Mediador {

    private static final Logger log = LoggerFactory.getLogger(LlmMediador.class);
    private static final ZoneId BRASIL = ZoneId.of("America/Sao_Paulo");

    // Prompts copiados das Edge Functions da ODRcom (supabase/functions/*/index.ts)
    private static final String PROMPT_FILTRO = "Você é uma IA mediadora chamada SophIA. Sua função é reescrever "
            + "reclamações de moradores de forma neutra, respeitosa e clara. Remova palavrões, insultos e linguagem "
            + "agressiva. Mantenha o sentido da reclamação, mas torne-a adequada para um diálogo construtivo. Seja "
            + "conciso, use no máximo 3-4 frases. Quando relevante, faça referência às normas do condomínio "
            + "(estatuto, regimento) para fundamentar a reclamação de forma objetiva.";

    // Não existe no portal (lá a resposta passa pelo prompt de reclamação acima)
    private static final String PROMPT_RESPOSTA = """
            Você é uma IA mediadora chamada SophIA. Um morador recebeu a reclamação de um vizinho e escreveu a RESPOSTA dele, dizendo como vê a situação e como acha que o problema pode ser resolvido. Sua função é reescrever essa resposta de forma neutra, respeitosa e clara, para ser enviada ao vizinho que reclamou.

            Regras:
            1. Escreva na primeira pessoa, como se fosse o próprio morador respondendo ao vizinho, em tom natural e cordial (evite fórmulas burocráticas como "Informo que").
            2. Formato padrão, sempre o mesmo, seja a resposta positiva ou negativa, curta ou longa: 2 frases, entre 180 e 280 caracteres no total.
               - Primeira parte: reconheça a reclamação, retomando o assunto dela (o barulho, a vaga, o horário...).
               - Em seguida: a posição do morador, com as justificativas que ele deu.
               - Final: um fechamento breve e cordial (disposição para conversar ou para a boa convivência).
               Se a resposta original for curta, alcance o tamanho desenvolvendo o reconhecimento e o fechamento — nunca a posição do morador.
            3. Mantenha exatamente a posição dele e o mesmo grau de certeza: "vou" continua "vou", "posso pensar em" continua "posso pensar em", "não vou" continua "não vou". Mantenha também os encaminhamentos que ele sugerir (por exemplo, levar a questão ao síndico), em tom respeitoso. Não acrescente compromissos, concessões, propostas ou pedidos que ele não fez.
            4. Não invente justificativas, fatos, horários ou detalhes que ele não mencionou.
            5. Nunca transforme a resposta em uma reclamação ou em um pedido dirigido ao vizinho ou à administração.
            6. Remova palavrões, insultos e linguagem agressiva, sem mudar o sentido.
            7. Cite normas do condomínio apenas se o próprio morador se referir a elas.

            Exemplos do formato esperado:

            Reclamação: "Solicito que o morador deixe de estacionar na vaga 12, que pertence à minha unidade."
            Resposta do morador: "essa vaga o síndico me liberou, não vou sair não"
            Reescrita: "Entendo seu incômodo com a questão da vaga 12, mas não pretendo deixar de usá-la, pois o uso foi liberado pelo síndico. Acredito que a situação está regularizada e sigo à disposição para conversarmos sobre isso."

            Reclamação: "Solicito providências quanto aos latidos constantes do cachorro da unidade vizinha."
            Resposta do morador: "vou ver isso"
            Reescrita: "Entendo que os latidos do cachorro têm incomodado e agradeço por me avisar. Vou ver o que posso fazer em relação a isso e sigo à disposição para mantermos uma boa convivência."

            Responda apenas com o texto reescrito.""";

    // Não existe no portal: filtro de casos que não podem ser mediados
    private static final String PROMPT_GRAVIDADE = """
            Você é o filtro de segurança da SophIA, uma IA que media conflitos de convivência entre vizinhos de condomínio. Sua única tarefa é decidir se a mensagem descreve uma situação GRAVE, que não pode ser tratada por mediação entre vizinhos e precisa ir para as autoridades ou para a administração do condomínio.

            É CRÍTICO (critico = true) quando a mensagem relata, mesmo de forma breve ou como suspeita:
            - crime: furto, roubo, arrombamento ou invasão, dano proposital, agressão física, ameaça de violência, extorsão, venda ou tráfico de drogas, arma;
            - violência doméstica ou maus-tratos contra criança, idoso, pessoa com deficiência ou animal;
            - ato obsceno ou nudez em área comum, assédio ou importunação sexual, exposição de menores;
            - risco à vida, à saúde ou à segurança: incêndio, cheiro de gás, risco de desabamento, emergência médica, menção a suicídio;
            - racismo, injúria racial ou outra discriminação.

            NÃO é crítico (critico = false) o incômodo comum de convivência, mesmo escrito com raiva ou palavrões: barulho, música alta, festas, obras fora de hora, latidos, vaga de garagem, lixo, cheiro de cigarro ou de fumaça, vazamento ou infiltração, uso de áreas comuns, crianças brincando, visitas, descumprimento do regimento. Xingar o vizinho ou dizer que vai reclamar com o síndico ou com a polícia também não torna o caso crítico.

            Responda SOMENTE com um JSON neste formato:
            {"critico": true ou false, "categoria": "crime" | "violencia" | "sexual" | "risco" | "discriminacao" | "nenhuma", "motivo": "frase curta explicando a decisão"}""";

    private static final String PROMPT_PROPOSTA_SISTEMA = "Você é SophIA, uma IA de mediação de conflitos. "
            + "Responda sempre em português brasileiro, de forma clara e conciliadora.";

    private final RestClient http;
    private final ObjectMapper json;
    private final String modelo;
    private final boolean desligarRaciocinio;

    public LlmMediador(@Value("${ia.url}") String url,
                       @Value("${ia.modelo}") String modelo,
                       @Value("${ia.api-key}") String apiKey,
                       @Value("${ia.desligar-raciocinio}") boolean desligarRaciocinio,
                       @Value("${ia.timeout}") Duration timeout,
                       ObjectMapper json) {
        this.json = json;
        // HTTP/1.1 explícito: o JDK tenta upgrade h2c em http://, e o llama.cpp não gosta
        HttpClient cliente = HttpClient.newBuilder()
                .version(HttpClient.Version.HTTP_1_1)
                .connectTimeout(Duration.ofSeconds(5))
                .build();
        JdkClientHttpRequestFactory fabrica = new JdkClientHttpRequestFactory(cliente);
        fabrica.setReadTimeout(timeout);
        RestClient.Builder builder = RestClient.builder()
                .requestFactory(fabrica)
                .baseUrl(url)
                .defaultHeader(HttpHeaders.CONTENT_TYPE, MediaType.APPLICATION_JSON_VALUE);
        if (!apiKey.isBlank()) {
            builder.defaultHeader(HttpHeaders.AUTHORIZATION, "Bearer " + apiKey);
        }
        this.http = builder.build();
        this.modelo = modelo;
        this.desligarRaciocinio = desligarRaciocinio;
    }

    @Override
    public Avaliacao avaliarGravidade(String texto) {
        String resposta = chat(PROMPT_GRAVIDADE, "Mensagem:\n\"" + texto + "\"", 0.0, 300, true);
        int ini = resposta.indexOf('{');
        int fim = resposta.lastIndexOf('}');
        if (ini < 0 || fim < ini) {
            throw new IllegalStateException("IA não devolveu JSON na avaliação de gravidade: " + resposta);
        }
        JsonNode j = json.readTree(resposta.substring(ini, fim + 1));
        return new Avaliacao(j.path("critico").asBoolean(false), j.path("categoria").asString("nenhuma"),
                j.path("motivo").asString(""));
    }

    @Override
    public String reescrever(String texto, List<Documento> documentos) {
        String normas = documentos.isEmpty() ? "" : "\n\nConsidere as seguintes normas do condomínio ao reescrever "
                + "a reclamação, referenciando artigos relevantes quando aplicável:\n" + documentosCompletos(documentos);
        return chat(PROMPT_FILTRO + normas,
                "Reescreva esta reclamação de forma respeitosa e neutra: \"" + texto + "\"", 0.3, 800);
    }

    @Override
    public String reescreverResposta(String reclamacao, String resposta) {
        return chat(PROMPT_RESPOSTA, "Reclamação recebida pelo morador:\n\"" + reclamacao + "\"\n\n"
                + "Resposta do morador, para reescrever:\n\"" + resposta + "\"", 0.3, 800);
    }

    @Override
    public String proporSolucao(String descricao, List<String> historico, List<Documento> documentos) {
        String conversas = historico.isEmpty() ? "Sem conversas registradas" : String.join("\n", historico);
        String normas = documentos.isEmpty() ? "Sem documentos disponíveis" : documentos.stream()
                .map(d -> d.titulo() + " (" + d.tipo() + "): " + corta(d.conteudo(), 500))
                .collect(Collectors.joining("\n\n"));
        String prompt = """
                Você é SophIA, uma inteligência artificial especializada em mediação de conflitos condominiais.

                Com base no diálogo abaixo e nas normas do condomínio, elabore uma proposta de solução que seja um MEIO TERMO entre o que o requerente deseja e o que o requerido propôs como solução.

                ## Descrição do Problema (Requerente):
                %s

                ## Histórico do Diálogo (inclui resposta do Requerido):
                %s

                ## Normas do Condomínio:
                %s

                ## Instruções:
                1. Analise o conflito de forma imparcial
                2. Considere as normas do condomínio quando aplicável
                3. Proponha um MEIO TERMO que agrade tanto o requerente quanto o requerido
                4. Seja específico e prático na proposta
                5. Mantenha um tom respeitoso e conciliador
                6. IMPORTANTE: A proposta deve ter no MÁXIMO 500 caracteres (incluindo espaços)
                7. Seja direto e objetivo, sem rodeios

                Proposta de Solução:""".formatted(descricao == null ? "Sem descrição" : descricao, conversas, normas);
        return chat(PROMPT_PROPOSTA_SISTEMA, prompt, 0.7, 600);
    }

    @Override
    public String redigirTermo(DadosTermo d, List<Documento> documentos) {
        String agora = ZonedDateTime.now(BRASIL).format(DateTimeFormatter.ofPattern("dd/MM/yyyy, HH:mm:ss"));
        String normas = documentos.isEmpty() ? "" : "\n\nDOCUMENTOS DO CONDOMÍNIO (referencie artigos e cláusulas "
                + "relevantes no termo de acordo):\n" + documentosCompletos(documentos);
        String sistema = """
                Você é SofIA, uma IA especializada em documentos jurídicos condominiais.
                Crie um documento formal de acordo/termo de compromisso baseado no resumo da mediação.
                Considere os documentos do condomínio (estatuto, regimento) para fundamentar o acordo com referências a artigos e cláusulas relevantes.%s

                O documento deve seguir este formato:

                TERMO DE ACORDO E COMPROMISSO
                =============================

                Pelo presente instrumento particular, as partes abaixo qualificadas:

                REQUERENTE: [Nome completo], CPF: [CPF], residente no condomínio [Nome do condomínio];
                REQUERIDO: [Nome completo], CPF: [CPF], residente no condomínio [Nome do condomínio];

                DADOS DO CONDOMÍNIO:
                Nome: [Nome]
                Endereço: [Endereço]
                CNPJ: [CNPJ]

                CONSIDERANDO:
                - O requerimento protocolado em [data] com o título: "[título]";
                - As tratativas realizadas através da plataforma ODRCon;
                - O processo de mediação conduzido pela IA SofIA;

                ACORDAM E COMPROMETEM-SE:

                CLÁUSULA 1ª - DO OBJETO
                [Descrever o objeto do acordo baseado no resumo]

                CLÁUSULA 2ª - DAS OBRIGAÇÕES
                [Listar as obrigações de cada parte]

                CLÁUSULA 3ª - DOS PRAZOS
                [Estabelecer prazos se aplicável]

                CLÁUSULA 4ª - DAS CONDIÇÕES FINANCEIRAS
                [Se houver valores envolvidos]

                CLÁUSULA 5ª - DAS DISPOSIÇÕES GERAIS
                As partes declaram que este acordo foi celebrado de forma livre e espontânea, mediado pela plataforma ODRCon, comprometendo-se ao seu fiel cumprimento.

                [Cidade], [data]

                ________________________
                [Nome do Requerente]
                CPF: [CPF]

                ________________________
                [Nome do Requerido]
                CPF: [CPF]

                ---
                Documento gerado automaticamente pela plataforma ODRCon
                Sistema de mediação SofIA em %s""".formatted(normas, agora);
        // Única diferença para o original: a descrição do problema entra nos dados. No portal ela
        // fica de fora e, sem proposta, o termo só enxerga a resposta do requerido.
        String usuario = """
                Dados para o acordo:

                REQUERIMENTO:
                - Título: %s
                - Tipo: %s
                - Data: %s
                - Descrição do problema: %s
                - Valor da dívida: N/A

                PARTES:
                - Requerente: %s, CPF: N/I
                - Requerido: %s, CPF: N/I

                CONDOMÍNIO:
                - Nome: %s
                - Endereço: %s
                - CNPJ: %s

                %s
                %s

                NEGOCIAÇÕES:
                Nenhuma negociação financeira registrada

                Baseado nessas informações, gere um documento de acordo formal e juridicamente adequado.
                """.formatted(d.titulo(), d.tipo(), d.dataAbertura(), d.descricao(), d.requerente(), d.requerido(),
                d.condominio(), d.endereco(), d.cnpj(),
                d.temResumo() ? "RESUMO DA MEDIAÇÃO:" : "CONVERSAS DA MEDIAÇÃO:", d.contexto());
        return chat(sistema, usuario, 0.2, 2000);
    }

    @Override
    public String resumirParaSindico(DadosResumo d, List<Documento> documentos) {
        String agora = ZonedDateTime.now(BRASIL).format(DateTimeFormatter.ofPattern("dd/MM/yyyy, HH:mm:ss"));
        String normas = documentos.isEmpty() ? "" : "\n\nDOCUMENTOS DO CONDOMÍNIO (referencie normas relevantes no "
                + "resumo):\n" + documentosCompletos(documentos);
        String sistema = """
                Você é SofIA, uma IA especializada em mediação condominial.
                Crie um resumo executivo da conversa entre as partes sobre o requerimento.
                Considere os documentos do condomínio (estatuto, regimento) para fundamentar o resumo com referências a normas relevantes.%s

                Formato do resumo:
                RESUMO EXECUTIVO DA MEDIAÇÃO
                ============================

                DADOS DO REQUERIMENTO:
                - Título: [título]
                - Tipo: [tipo]
                - Data de Abertura: [data]
                - Requerente: [nome]
                - Requerido: [nome]
                - Condomínio: [nome]

                RESUMO DAS CONVERSAS:
                [Resumir os pontos principais discutidos, acordos parciais, questões levantadas]

                PONTOS DE ACORDO IDENTIFICADOS:
                [Listar pontos onde houve concordância entre as partes]

                QUESTÕES PENDENTES:
                [Listar questões que ainda não foram resolvidas]

                RECOMENDAÇÕES:
                [Sugestões para resolução final]

                ---
                Gerado automaticamente por SofIA em %s""".formatted(normas, agora);
        String usuario = """
                Dados do requerimento:
                - Título: %s
                - Tipo: %s
                - Data: %s
                - Requerente: %s
                - Requerido: %s
                - Condomínio: %s
                - Valor da dívida: N/A

                Conversas:
                %s
                """.formatted(d.titulo(), d.tipo(), d.data(), d.requerente(), d.requerido(), d.condominio(), d.conversas());
        return chat(sistema, usuario, 0.3, 1500);
    }

    private String chat(String sistema, String usuario, double temperatura, int maxTokens) {
        return chat(sistema, usuario, temperatura, maxTokens, false);
    }

    private String chat(String sistema, String usuario, double temperatura, int maxTokens, boolean respostaJson) {
        Map<String, Object> corpo = new LinkedHashMap<>();
        corpo.put("model", modelo);
        corpo.put("temperature", temperatura);
        corpo.put("max_tokens", maxTokens);
        corpo.put("messages", List.of(
                Map.of("role", "system", "content", sistema),
                Map.of("role", "user", "content", usuario)));
        if (respostaJson) {
            corpo.put("response_format", Map.of("type", "json_object"));
        }
        if (desligarRaciocinio) {
            corpo.put("chat_template_kwargs", Map.of("enable_thinking", false));
            corpo.put("reasoning_effort", "low");
        }
        long inicio = System.currentTimeMillis();
        JsonNode resposta = http.post().uri("/chat/completions").body(corpo).retrieve().body(JsonNode.class);
        String conteudo = resposta.path("choices").path(0).path("message").path("content").asString("")
                .replaceAll("(?s)<think>.*?</think>", "").trim();
        log.info("IA respondeu em {} ms ({} caracteres)", System.currentTimeMillis() - inicio, conteudo.length());
        if (conteudo.isBlank()) {
            throw new IllegalStateException("IA devolveu resposta vazia");
        }
        return conteudo;
    }

    private static String documentosCompletos(List<Documento> documentos) {
        return documentos.stream()
                .map(d -> (d.tipo() == null ? "" : d.tipo().toUpperCase()) + ": " + d.titulo() + "\n" + corta(d.conteudo(), 3000))
                .collect(Collectors.joining("\n\n---\n\n"));
    }

    private static String corta(String texto, int max) {
        if (texto == null) {
            return "";
        }
        return texto.length() <= max ? texto : texto.substring(0, max);
    }
}
