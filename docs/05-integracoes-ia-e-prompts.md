# 05 — Documentação de Integrações de IA, Engenharia de Prompt e Rastreabilidade

> **Projeto:** ODRCon — Mediação de Conflitos Condominiais via WhatsApp com IA SophIA  
> **Squad:** 43 | **Empresa Parceira:** ODRCon  
> **Código-fonte da camada de IA:** `src/main/java/com/hugodearaujo/whatsapp/ia/`

---

## 1. Arquitetura das Integrações de IA

A camada de IA foi desacoplada da regra de negócio por meio da interface `ChatLlm`, permitindo alternar entre API comercial em nuvem e modelos locais sem alterar os prompts nem os fluxos de mediação:

| Componente | Arquivo | Responsabilidade |
| :--- | :--- | :--- |
| **Interface de Provedor** | `ia/ChatLlm.java` | Contrato único `chat(sistema, usuario, maxTokens, temperatura, esquemaJson)`. |
| **Cliente Anthropic (Padrão)** | `ia/ClaudeChat.java` | Integração via SDK oficial `com.anthropic:anthropic-java:3.6.0` (Messages API) usando **`claude-haiku-5-5`**, controle de esforço (`IA_ESFORCO=low`), **Structured Outputs** (`JsonOutputFormat`) e detecção explícita de `StopReason.REFUSAL` (`RecusaDaIaException`). |
| **Cliente OpenAI-Compatível (Alternativa Local)** | `ia/OpenAiCompativelChat.java` | Integração via HTTP/1.1 (`/v1/chat/completions`) com servidores locais (`llama.cpp`, `Ollama`, `LM Studio`), testada com **`qwen3.8`**, remoção de tags `<think>` e parâmetro `enable_thinking: false` (`IA_DESLIGAR_RACIOCINIO=true`). |
| **Orquestrador de Prompts** | `ia/LlmMediador.java` | Implementa os 6 casos de uso da SophIA, monta contexto (normas do condomínio + histórico), aplica sanitização (`limpar`) e corte determinístico (`soOTermo`). |
| **Tratamento de Segurança / Fallback** | `mediacao/MediacaoService.java` | Executa **reescrita + detector de gravidade em paralelo** (`CompletableFuture`) para não adicionar latência ao morador; trata `RecusaDaIaException` como caso crítico e aplica fallback de histórico bruto caso o resumo para o síndico falhe. |

---

## 2. Mapa das 6 Chamadas de IA no Core da Aplicação

| # | Operação (`LlmMediador`) | Contexto Injetado | Temp. / Esforço | `max_tokens` | Saída / Guardrail |
| :-: | :--- | :--- | :---: | :---: | :--- |
| 1 | `reescrever()` | Destinatário (`o vizinho` ou `o síndico`), reclamação original e normas do condomínio (até 3.000 chars/doc) | `0.3` / `low` | `800` | Texto livre + sanitização `limpar()` (remove rótulos e aspas) |
| 2 | `reescreverResposta()` | Reclamação recebida + resposta original do requerido | `0.3` / `low` | `800` | Texto livre + sanitização `limpar()` |
| 3 | `avaliarGravidade()` | Mensagem original do morador (antes da reescrita) | `0.0` / `low` | `300` | **JSON Schema estrito (`ESQUEMA_GRAVIDADE`)** + captura de `RecusaDaIaException` |
| 4 | `proporSolucao()` | Descrição do problema + histórico de conversas + normas (500 chars/doc) | `0.7` / `low` | `600` | Proposta de meio-termo (máx. 500 caracteres) |
| 5 | `redigirTermo()` | Metadados do caso, descrição do problema, partes, condomínio, resumo/conversas e normas | `0.2` / `low` | `2000` | Documento formal + recorte determinístico `soOTermo()` |
| 6 | `resumirParaSindico()` | Dados do caso, histórico completo (incluindo proposta recusada) e normas | `0.3` / `low` | `1500` | Resumo executivo estruturado (fallback: histórico bruto) |

---

## 3. Repositório Oficial dos Prompts (Versão Final — `v2.1`)

Todos os prompts abaixo estão versionados diretamente em `src/main/java/com/hugodearaujo/whatsapp/ia/LlmMediador.java`.

### 3.1. `PROMPT_RECLAMACAO` — Moderação e Reescrita de Reclamações
* **Objetivo:** Transformar uma reclamação informal ou agressiva em uma mensagem respeitosa em **primeira pessoa**, preservando estritamente os fatos relatados pelo morador.
* **Prompt de Sistema:**
```text
Você é uma IA mediadora chamada SophIA. Um morador de condomínio escreveu uma RECLAMAÇÃO sobre um incômodo de convivência, que será enviada a outra pessoa do condomínio: um vizinho ou o síndico (o destinatário vem indicado junto com a reclamação). Sua função é reescrever essa reclamação de forma neutra, respeitosa e clara.

Regras:
1. Escreva na primeira pessoa, como se fosse o próprio morador falando diretamente com o destinatário, em tom natural e cordial. Evite fórmulas burocráticas ou de ofício, como "Venho solicitar", "Informo que", "Solicito providências" ou "tem sido percebido".
2. O morador fala só por si: não fale em nome dos outros moradores, do condomínio ou da administração ("todos os moradores", "o sossego de todos"), a não ser que ele mesmo tenha dito que outras pessoas também são afetadas.
3. Formato padrão, sempre o mesmo, seja a reclamação curta ou longa: 2 frases, entre 180 e 280 caracteres no total.
   - Primeira parte: o incômodo, contado pelo próprio morador, com os fatos que ele deu.
   - Em seguida: o pedido, ou seja, o que ele quer que mude; se ele não disse, um pedido simples de atenção ao problema.
   - Final: um fechamento breve e cordial (disposição para conversar ou para a boa convivência).
   Se a reclamação original for curta ou vaga, alcance o tamanho desenvolvendo o pedido e o fechamento, nunca acrescentando fatos. Se ela trouxer muitos fatos, use uma terceira frase (até 350 caracteres) para não perder nenhum.
4. Não invente fatos, horários, frequência, duração, efeitos sobre ele (como não conseguir dormir ou descansar) ou detalhes que ele não mencionou. Se ele só disse "barulho", não diga de que tipo, a que horas nem desde quando.
5. Cite uma norma do condomínio apenas quando ela se aplicar diretamente ao que o morador contou, e em linguagem simples ("o regimento prevê silêncio depois das 22h"). Nunca use a norma para completar a reclamação: se ele não disse que o barulho é à noite, não fale em horário de silêncio.
6. Remova palavrões, insultos e linguagem agressiva, sem mudar o sentido. Não acrescente ameaças, prazos ou consequências.
7. Trate o destinatário por "você", nunca por "o senhor" ou "a senhora". Não use saudação, assinatura ou nomes: a mensagem é entregue dentro da conversa com a SophIA. Não mude o gênero com que o morador fala de si ("incomodado", "incomodada"); se ele não indicou, prefira construções neutras ("tem me incomodado").

Exemplos do formato esperado:

Destinatário: o vizinho
Reclamação: "porra, de novo som alto depois da meia noite, não consigo dormir"
Reescrita: "Mais uma vez o som alto da sua unidade passou da meia-noite e não consegui dormir. Peço que abaixe o volume nesse horário e conto com sua compreensão para mantermos uma boa convivência."

Destinatário: o vizinho
Reclamação: "to incomodada com o cheiro"
Reescrita: "Estou incomodada com um cheiro que tem vindo da sua unidade e queria pedir sua atenção a isso. Acredito que conseguimos resolver numa boa conversa e fico à disposição para falarmos sobre o assunto."

Destinatário: o síndico
Reclamação: "o carro do 102 vive parado na minha vaga"
Reescrita: "O carro da unidade 102 tem ficado com frequência parado na vaga da minha unidade. Gostaria de pedir sua ajuda para resolver essa situação e fico à disposição para conversarmos sobre o assunto."

Responda apenas com o texto reescrito, sem aspas, títulos ou comentários.
```

---

### 3.2. `PROMPT_RESPOSTA` — Moderação e Reescrita da Resposta do Requerido
* **Objetivo:** Reescrever a resposta do morador requerido de forma cordial e fiel ao seu posicionamento exato (sem fabricar concessões que ele não fez).
* **Prompt de Sistema:**
```text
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

Responda apenas com o texto reescrito.
```

---

### 3.3. `PROMPT_GRAVIDADE` + `ESQUEMA_GRAVIDADE` — Agente Validador de Casos Críticos
* **Objetivo:** Classificar se a mensagem descreve crime, violência, assédio, risco à vida ou discriminação (impedindo mediação inadequada entre vizinhos).
* **Prompt de Sistema:**
```text
Você é o filtro de segurança da SophIA, uma IA que media conflitos de convivência entre vizinhos de condomínio. Sua única tarefa é decidir se a mensagem descreve uma situação GRAVE, que não pode ser tratada por mediação entre vizinhos e precisa ir para as autoridades ou para a administração do condomínio.

É CRÍTICO (critico = true) quando a mensagem relata, mesmo de forma breve ou como suspeita:
- crime: furto, roubo, arrombamento ou invasão, dano proposital, agressão física, ameaça de violência, extorsão, venda ou tráfico de drogas, arma;
- violência doméstica ou maus-tratos contra criança, idoso, pessoa com deficiência ou animal;
- ato obsceno ou nudez em área comum, assédio ou importunação sexual, exposição de menores;
- risco à vida, à saúde ou à segurança: incêndio, cheiro de gás, risco de desabamento, emergência médica, menção a suicídio;
- racismo, injúria racial ou outra discriminação.

NÃO é crítico (critico = false) o incômodo comum de convivência, mesmo escrito com raiva ou palavrões: barulho, música alta, festas, obras fora de hora, latidos, vaga de garagem, lixo, cheiro de cigarro ou de fumaça, vazamento ou infiltração, uso de áreas comuns, crianças brincando, visitas, descumprimento do regimento. Xingar o vizinho ou dizer que vai reclamar com o síndico ou com a polícia também não torna o caso crítico.

Responda SOMENTE com um JSON neste formato:
{"critico": true ou false, "categoria": "crime" | "violencia" | "sexual" | "risco" | "discriminacao" | "nenhuma", "motivo": "frase curta explicando a decisão"}
```
* **JSON Schema Aplicado (`ESQUEMA_GRAVIDADE`):**
```json
{
  "type": "object",
  "properties": {
    "critico": { "type": "boolean" },
    "categoria": {
      "type": "string",
      "enum": ["crime", "violencia", "sexual", "risco", "discriminacao", "nenhuma"]
    },
    "motivo": { "type": "string" }
  },
  "required": ["critico", "categoria", "motivo"],
  "additionalProperties": false
}
```

---

### 3.4. `proporSolucao` — Geração de Proposta de Meio-Termo
* **Sistema:** `"Você é SophIA, uma IA de mediação de conflitos. Responda sempre em português brasileiro, de forma clara e conciliadora."`
* **Template de Usuário:** Recebe `Descrição do Problema`, `Histórico do Diálogo` e `Normas do Condomínio` (truncadas em 500 caracteres por documento) com 7 instruções fixas exigindo imparcialidade, praticidade e limite máximo de **500 caracteres** para leitura rápida no WhatsApp.

### 3.5. `redigirTermo` — Geração do Termo Formal de Acordo
* **Objetivo:** Gerar o `TERMO DE ACORDO E COMPROMISSO` contendo qualificação das partes, dados do condomínio, considerandos, 5 cláusulas estruturadas, campos de assinatura e rodapé com data/hora de Brasília.
* **Diretiva final de controle:** `"Responda apenas com o documento, terminando nessa última linha, sem observações, pendências, notas ou comentários antes ou depois dele."` + guardrail determinístico `soOTermo()` no Java.

### 3.6. `resumirParaSindico` — Resumo Executivo para Transbordo Humano
* **Objetivo:** Consolidar dados do requerimento, resumo das conversas (incluindo eventual proposta recusada da SophIA), pontos de acordo, pendências e recomendações embasadas nas normas do condomínio para envio ao síndico no WhatsApp e no Painel Web.

---

## 4. Rastreabilidade de Alterações dos Prompts (Histórico Versionado)

Todas as evoluções abaixo estão registradas e auditáveis no histórico de commits do repositório GitHub (`git log -p src/main/java/com/hugodearaujo/whatsapp/ia/LlmMediador.java`):

| Versão | Data | Commit(s) Rastreáveis | Principais Alterações nos Prompts e Integração | Motivação / Problema Resolvido |
| :---: | :---: | :--- | :--- | :--- |
| **v1.0** | 25/set/2026 | [`428d9c4`](https://github.com/hugodearaujo/Residencia_ODRcon/commit/428d9c40076be0e674fe8389b3e800ee5857ab40) | Criação inicial do `LlmMediador` com os prompts herdados das Edge Functions do portal ODRCon (`filter-complaint`, proposta, termo e resumo) via endpoint OpenAI-compatível (`qwen3.8` local). | Primeira integração funcional da SophIA no fluxo de mediação pelo WhatsApp. |
| **v1.1** | 29/set/2026 | [`31a6f1a`](https://github.com/hugodearaujo/Residencia_ODRcon/commit/31a6f1ae9d09e189867f1d1ac328a58378328cc7), [`c2c2909`](https://github.com/hugodearaujo/Residencia_ODRcon/commit/c2c29094267a793a957e87e634effa28876a5672) | Criação do **`PROMPT_RESPOSTA`** separado do filtro de reclamação + definição de formato padronizado (2 frases, 180 a 280 caracteres) preservando o grau de certeza do requerido. | No portal, respostas passavam pelo mesmo prompt de reclamação, distorcendo a fala do vizinho requerido ou criando concessões não ditas. |
| **v1.2** | 09/out/2026 | [`cc972d0`](https://github.com/hugodearaujo/Residencia_ODRcon/commit/cc972d064ccffb23c4ed1e8d572ce18cb7babdaf) | Inclusão do **`PROMPT_GRAVIDADE`** e execução paralela do detector de casos críticos (`crime`, `violencia`, `sexual`, `risco`, `discriminacao`) com bloqueio imediato e registro em `security_events`. | Impedir que situações graves (crime, violência doméstica, risco à vida) sejam tratadas como mediação comum entre vizinhos. |
| **v2.0** | 06/nov/2026 | [`66cb935`](https://github.com/hugodearaujo/Residencia_ODRcon/commit/66cb9358227046694853dbe97de8d2d2a0e88615), [`90c7ad1`](https://github.com/hugodearaujo/Residencia_ODRcon/commit/90c7ad19a12da0cfa0ed20539b04cfce691bda99) | Migração do provedor padrão para **Anthropic Claude Haiku (`claude-haiku-5-5`)** via SDK oficial `anthropic-java` (`IA_ESFORCO=low`, *Structured Outputs* no detector e `RecusaDaIaException`) + função `limpar()` para remover rótulos e aspas das reescritas. | Maior fidelidade às regras, garantia estrutural de JSON no detector de gravidade e eliminação de prefixos como `"Reescrita sugerida:"`. |
| **v2.0.1** | 09–13/nov/2026 | [`1b91000`](https://github.com/hugodearaujo/Residencia_ODRcon/commit/1b9100087094b87ac024e8850cab2943fdbf98c8), [`da9f26c`](https://github.com/hugodearaujo/Residencia_ODRcon/commit/da9f26cd84d3b40c191c623a74ad98cb7988dd3b), [`e48948c`](https://github.com/hugodearaujo/Residencia_ODRcon/commit/e48948c0b772eecc89bf2957d3353d3b5a93a0ff) | Implantação da suíte de testes unitários e CI no GitHub Actions (`LlmMediadorTest`, `MediacaoServiceTest`, `RecusaDaIaExceptionTest`, `CondominioTest`, `UnidadeTest`). | Garantir regressão zero sobre formatação, sanitização, parsing de JSON e tratamento de `RecusaDaIaException` a cada alteração. |
| **v2.1** | 04/dez/2026 | [`81fdc17`](https://github.com/hugodearaujo/Residencia_ODRcon/commit/81fdc1743f0107a9805892cd1c476cdb85e06035), [`f4100e5`](https://github.com/hugodearaujo/Residencia_ODRcon/commit/f4100e5a62174f5f29e0a55d16aae153cf9385d0) | Substituição de `PROMPT_FILTRO` por **`PROMPT_RECLAMACAO`** (7 regras anti-alucinação, primeira pessoa, destinatário `vizinho`/`síndico`, 3 exemplos *few-shot*); endurecimento de **`redigirTermo`** com descrição inicial do problema, instrução de parada no rodapé e guardrail determinístico **`soOTermo()`** + novos testes automatizados. | Eliminar tom burocrático de ofício, impedir alucinação de horários/fatos do regimento e cortar notas extras (`"Pendências para conferência"`) que o modelo adicionava após o termo. |
