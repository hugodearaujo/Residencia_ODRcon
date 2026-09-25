# 📄 1. Descrição do Problema, Personas e Casos de Borda (IA-Augmented)

> Documento de referência para a Entrega Parcial — Residência de Software III (UNIT / ODRCon).

---

## 1.1 Descrição do Problema, Solução e Oportunidade de IA

### 🔴 O Problema
A ODRCon exige que moradores utilizem um aplicativo próprio para registrar e acompanhar conflitos. Como muitos condomínios já possuem aplicativos, a necessidade de baixar uma segunda plataforma dificulta a adesão ao serviço.

### 🟢 A Solução
Integrar a plataforma de resolução de conflitos ao WhatsApp, permitindo que moradores iniciem e acompanhem disputas pelo aplicativo que já utilizam, com a mediação da IA Sofia durante toda a negociação.

### 🤖 Oportunidade de IA (Onde a IA gera valor)
A IA Sofia atua nas três frentes clássicas de geração de valor em inteligência artificial:
* **Geração de Conteúdo:** Reformulação de mensagens agressivas para uma comunicação não-violenta e geração de minutas de acordo estruturadas.
* **Automação Inteligente:** Classificação dos conflitos com base nas convenções condominiais e elaboração automática de resumos executivos quando a disputa é transferida para o síndico.
* **Predição e Decisão:** Identificação do nível de hostilidade da conversa e detecção do momento em que as partes chegam a um consenso mútuo.

---

## 👥 Personas

### 1. Morador Solicitante
* **Perfil:** Pessoa que está enfrentando um problema com outro morador (ex: barulho excessivo, uso inadequado de áreas comuns, vagas ou animais). Busca uma forma simples, rápida e acessível de resolver a situação.
* **Necessidade:** Registrar e resolver conflitos sem precisar baixar outro aplicativo além do WhatsApp.

### 2. Morador Solicitado
* **Perfil:** Pessoa envolvida em um conflito aberto por outro morador. Recebe a notificação e participa da negociação.
* **Necessidade:** Entender a situação de forma clara, apresentar sua versão e negociar uma solução respeitosa sem hostilidade.

### 3. Síndico ou Administrador do Condomínio
* **Perfil:** Responsável pela gestão e harmonia da convivência condominial.
* **Necessidade:** Facilitar a resolução amigável de conflitos, reduzir problemas recorrentes e intervir apenas com casos já resumidos e estruturados.

---

## ⚠️ 1.2 Cenários de Uso e Casos de Borda (Edge Cases) de IA

| ID | Cenário / Caso Crítico | Comportamento Esperado do Sistema |
| :--- | :--- | :--- |
| **EC01** | Morador tenta abrir disputa contra ele mesmo. | O sistema deve impedir a abertura e informar o usuário com mensagem explicativa. |
| **EC02** | Número informado não pertence a morador cadastrado. | O sistema deve informar que o participante não foi encontrado na base do condomínio. |
| **EC03** | Morador tenta iniciar disputa sem identificar o envolvido. | A Sofia deve solicitar a identificação do outro morador antes de prosseguir. |
| **EC04** | Mensagem enviada contém xingamentos ou ameaças. | A Sofia bloqueia o envio imediato e solicita uma reformulação em linguagem não-violenta. |
| **EC05** | Um dos moradores recusa a mediação ou proposta. | Encerrar mediação automatizada e encaminhar para o síndico/intermediador com resumo. |
| **EC06** | Moradores não chegam a um acordo após rodadas. | Encaminhar a disputa ao síndico humano junto com o histórico estruturado. |
| **EC07** | Um morador para de responder durante a negociação. | Aguardar o prazo limite e, em timeout, encaminhar ao síndico com o histórico. |
| **EC08** | Os dois moradores enviam mensagens simultaneamente. | Processamento assíncrono em fila para não misturar mensagens nem perder dados. |
| **EC09** | WhatsApp fica indisponível durante a conversa. | Preservar o estado da disputa no banco e processar a fila assim que o serviço voltar. |
| **EC10** | IA não compreende a mensagem ou o conflito. | Sofia solicita esclarecimento ao morador ou direciona para atendimento humano. |
| **EC11** | Violação identificada sem norma correspondente. | Sofia informa que não localizou uma norma aplicável, sem inventar regras (alucinação). |
| **EC12** | Morador tenta acessar disputa da qual não faz parte. | O sistema deve bloquear o acesso e garantir a confidencialidade (RNF03/RNF04). |
| **EC13** | Interpretação incerta ou incorreta pela IA. | Sofia solicita confirmação explícita ao morador antes de encaminhar a proposta. |
