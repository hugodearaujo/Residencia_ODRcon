# Exemplos de Prompts que Falharam, Ajustes Realizados e Validação

**Projeto:** ODRCon — Mediação de Conflitos Condominiais via WhatsApp com IA SophIA | **Squad:** 43

Durante o desenvolvimento e os testes reais no WhatsApp com a SophIA (`LlmMediador.java`), identificamos falhas concretas no comportamento dos modelos de linguagem. Abaixo estão os **3 principais casos de falha**, como os prompts e o código foram corrigidos e como a equipe validou os resultados.

---

### Falha 1 — Reescrita de Reclamação (`PROMPT_FILTRO` → `PROMPT_RECLAMACAO`)

* **O que falhou:** A primeira versão do prompt (herdada da Edge Function `filter-complaint` do portal ODRCon) era curta e genérica. Ao receber reclamações simples como *"barulho"* ou *"som alto"*, o modelo apresentava três problemas recorrentes:
  1. **Tom artificial de ofício:** reescrevia em terceira pessoa burocrática (*"Venho solicitar atenção ao ruído que tem sido percebido..."*), quebrando a naturalidade de uma conversa no WhatsApp;
  2. **Alucinação por contaminação do regimento:** usava as normas do condomínio para *inventar fatos* que o morador nunca contou (por exemplo, o morador dizia apenas *"barulho"* e a IA completava com *"especialmente após as 22h"* ou *"não consigo dormir"*);
  3. **Ruído de formatação:** devolvia prefixos como `Reescrita sugerida: "..."`, que iam parar na mensagem enviada ao morador.
* **Como foi ajustado:** Substituímos `PROMPT_FILTRO` por `PROMPT_RECLAMACAO` com **7 regras explícitas** (primeira pessoa, falar só por si, formato fixo de 2 frases / 180–280 caracteres, proibição direta de inventar horários/efeitos e regra restritiva para citar normas apenas quando diretamente aplicáveis), passamos a informar explicitamente o **destinatário** (`o vizinho` ou `o síndico`), adicionamos **3 exemplos *few-shot*** e implementamos a função sanitizadora `limpar()` no Java para remover rótulos e aspas caso o modelo ainda os inclua.
* **Como a equipe validou:** Testes manuais no WhatsApp com casos reais curtos, vagos e agressivos aprovados pela equipe, somados aos testes unitários automatizados em `LlmMediadorTest.java` (`reescreverLimpaRotuloEAspas`, `reescreverLimpaOutrosRotulos`, `reescreverIndicaODestinatario` e `reescreverComDocumentos`).

---

### Falha 2 — Termo Formal de Acordo (`redigirTermo`)

* **O que falhou:** Ao gerar o *Termo de Acordo e Compromisso* usando o Claude Haiku, observamos duas falhas críticas:
  1. **Vazamento de notas fora do documento:** mesmo recebendo um template fechado, o modelo acrescentava introduções antes do título (*"Segue o termo:"*) e um bloco extra após o rodapé (como *"Pendências para conferência antes da assinatura: CPF das partes"*), poluindo um documento formal entregue às duas partes;
  2. **Perda de contexto:** o template original do portal não enviava a descrição inicial do problema; quando havia acordo direto sem proposta intermediária, o termo enxergava apenas a resposta do requerido.
* **Como foi ajustado:** Em dois níveis (defesa em profundidade):
  1. **No prompt:** incluímos o campo `Descrição do problema` nos dados de entrada e acrescentamos a diretiva explícita no final do prompt de sistema: *"Responda apenas com o documento, terminando nessa última linha, sem observações, pendências, notas ou comentários antes ou depois dele."*
  2. **No código (guardrail determinístico):** criamos o método `soOTermo()` em `LlmMediador.java`, que recorta automaticamente qualquer texto antes de `TERMO DE ACORDO` e tudo o que vier após a linha de rodapé `Sistema de mediação SofIA em ...` — garantindo integridade mesmo que o modelo ignore a instrução.
* **Como a equipe validou:** Teste unitário automatizado dedicado (`redigirTermoCortaComentarios` em `LlmMediadorTest.java`) simulando exatamente prefixo `"Segue o termo:"` e rodapé com `"Pendências para conferência..."`, além dos testes `redigirTermo` e `redigirTermoSemResumo` no pipeline de CI (GitHub Actions).

---

### Falha 3 (Complementar) — Saída Fora do Padrão e Recusa de Segurança no Detector de Gravidade (`PROMPT_GRAVIDADE`)

* **O que falhou:** Em mensagens contendo relatos severos (violência/crime) ou em modelos locais (`qwen3.8`), o detector de gravidade podia retornar texto em volta do JSON (quebrando o parse) ou o próprio filtro de segurança da Anthropic bloqueava a chamada (`StopReason.REFUSAL`), gerando erro inesperado em vez de encerrar a mediação.
* **Como foi ajustado:** Aplicamos **Structured Outputs** (`ESQUEMA_GRAVIDADE` via JSON Schema estrito + `temperature = 0.0`), extração segura do bloco `{...}` com valores padrão defensivos e captura de `RecusaDaIaException`, convertendo automaticamente qualquer recusa do modelo em `Avaliacao(critico = true, categoria = "recusado")`, o que bloqueia a mediação e registra evento em `security_events`.
* **Como a equipe validou:** Suíte de 4 testes automatizados em `LlmMediadorTest.java` (`avaliarGravidade`, `avaliarGravidadeComJsonIncompleto`, `avaliarGravidadeSemJson` e `avaliarGravidadeComRecusa`) + `RecusaDaIaExceptionTest.java`, todos executados automaticamente a cada push no GitHub Actions (`mvn verify`).
