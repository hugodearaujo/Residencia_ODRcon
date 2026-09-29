# 📋 2. Backlog e Engenharia de Requisitos (AI-First)

> Documento de referência para a Entrega Parcial — Residência de Software III (UNIT / ODRCon).  
> *Documento elaborado em conjunto por Thiago Vinicius (@ThiagoBwZ) e Gabriel (@gabrielzzzzzzzzxxx).*

---

## 🏛️ 2.1 Épicos e Histórias de Usuário (User Stories)

### 📌 ÉPICO 01: Canal WhatsApp & Atendimento da Sofia (Chatbot)
Centraliza a comunicação diretamente no WhatsApp para garantir alta adesão dos moradores sem exigência de novos aplicativos.

#### US01: Abertura de Disputa pelo Solicitante
* **Como** Morador Solicitante,
* **Quero** iniciar uma reclamação enviando uma mensagem para a Sofia no WhatsApp informando o condomínio e a unidade do vizinho,
* **Para que** eu possa relatar o problema de forma rápida, sem burocracia e sem precisar baixar outro aplicativo.
* **Critérios de Aceite:**
  - O sistema deve validar se o remetente pertence a um condomínio cadastrado (RF02).
  - O sistema deve impedir que o morador abra uma disputa contra ele mesmo (EC01).
  - A Sofia deve solicitar a identificação do outro morador caso não seja informada inicialmente (EC03).

#### US02: Notificação do Morador Solicitado
* **Como** Morador Solicitado,
* **Quero** receber uma notificação neutra e respeitosa no meu WhatsApp sobre a existência de uma queixa,
* **Para que** eu possa entender a situação sem me sentir atacado e apresentar meu ponto de vista.
* **Critérios de Aceite:**
  - O sistema deve disparar mensagem automática para o telefone do morador citado (RF04).
  - Se o número não for encontrado, o solicitante deve ser avisado (EC02).

---

### 📌 ÉPICO 02: Moderação Inteligente & Mediação com IA Neutra
Garante que a conversa permaneça civilizada e embasada nas convenções reais do condomínio.

#### US03: Prevenção de Agressões Verbais (Comunicação Não-Violenta)
* **Como** Morador em conflito,
* **Quero** que a IA filtre insultos e sugira versões educadas para minhas mensagens exaltadas,
* **Para que** a negociação não degenere em brigas pessoais e foque na solução do problema.
* **Critérios de Aceite:**
  - Nenhuma ofensa, xingamento ou ameaça bruta deve ser repassada diretamente (RF06, EC04).
  - A Sofia deve propor uma reformulação em tom amigável e solicitar a aprovação do autor antes do envio.

#### US04: Consulta Automática a Regras Condominiais (RAG)
* **Como** Morador ou Síndico,
* **Quero** que a Sofia aponte os artigos da convenção interna relacionados ao conflito (ex: horário de silêncio),
* **Para que** as partes conheçam as regras oficiais sem que a IA invente normas inexistentes.
* **Critérios de Aceite:**
  - A IA deve consultar apenas a base de documentos do respectivo condomínio (RF07).
  - Caso não localize regra específica, a IA deve declarar que não encontrou norma aplicável (EC11).

---

### 📌 ÉPICO 03: Negociação de Acordos & Homologação Jurídica
Conduz as partes a um consenso prático e formaliza o compromisso.

#### US05: Troca de Propostas e Contrapropostas
* **Como** Morador participante da mediação,
* **Quero** receber propostas de solução, aceitá-las, recusá-las ou sugerir contrapropostas,
* **Para que** possamos construir um acordo equilibrado para ambas as partes.
* **Critérios de Aceite:**
  - O sistema deve registrar cada proposta e sua resposta formal (RF09).
  - O sistema deve identificar automaticamente quando ambos concordarem com o mesmo termo (RF10).

#### US06: Geração do Dossiê e Termo de Acordo
* **Como** Morador ou Síndico,
* **Quero** receber o documento final do acordo em formato PDF pronto para assinatura digital,
* **Para que** o acordo tenha validade formal e jurídica perante a administração do condomínio.
* **Critérios de Aceite:**
  - Gerar PDF estruturado com os termos pactuados (RF11, RF12).
  - Preservar a integridade jurídica e o histórico da negociação (RNF10).

---

### 📌 ÉPICO 04: Transbordo para Mediação Humana (Síndico)
Previne impasses e garante que casos graves tenham atenção direta da gestão.

#### US07: Encaminhamento com Resumo Executivo para o Síndico
* **Como** Síndico ou Mediador Humano,
* **Quero** receber um resumo objetivo dos principais pontos discutidos quando a IA não atingir um acordo,
* **Para que** eu possa intervir no caso sem precisar ler dezenas de mensagens informais no chat.
* **Critérios de Aceite:**
  - Escalar automaticamente em caso de recusa mútua, agressão grave ou falta de resposta/timeout (RF13, EC05, EC07).
  - Gerar síntese estruturada: partes envolvidas, motivo do impasse e propostas recusadas (RF14, RF15).

---

## 🎯 2.2 Requisitos Funcionais (RF)

| ID | Descrição do Requisito | Módulo / Envolvidos |
| :--- | :--- | :--- |
| **RF01** | O sistema deve permitir que o morador inicie uma disputa enviando uma mensagem para o número da Sofia no WhatsApp. | WhatsApp / Bot |
| **RF02** | O sistema deve identificar o condomínio e o morador que iniciou a disputa. | Backend / Auth |
| **RF03** | O sistema deve identificar o morador envolvido na disputa. | Backend / Cadastro |
| **RF04** | O sistema deve notificar o morador envolvido sobre a abertura da disputa. | WhatsApp / Mensageria |
| **RF05** | O sistema deve permitir que os moradores troquem mensagens por meio da Sofia. | Mediação / Sofia |
| **RF06** | O sistema deve utilizar a IA para reformular mensagens que contenham linguagem ofensiva ou inadequada. | IA / Moderação |
| **RF07** | O sistema deve utilizar a IA para identificar normas relacionadas ao conflito e apresentá-las aos envolvidos. | IA / RAG Normas |
| **RF08** | O sistema deve registrar as mensagens e informações relacionadas à disputa. | Banco de Dados |
| **RF09** | O sistema deve permitir que os envolvidos aceitem, recusem ou apresentem contrapropostas durante a negociação. | Mediação / Negociação |
| **RF10** | O sistema deve identificar quando os envolvidos chegarem a um acordo. | IA / Decisão |
| **RF11** | O sistema deve gerar um documento de acordo a partir dos termos negociados. | Dossiê / PDF |
| **RF12** | O sistema deve disponibilizar o documento de acordo para os envolvidos. | WhatsApp / Download |
| **RF13** | O sistema deve encaminhar a disputa para o síndico ou intermediador humano quando um dos envolvidos recusar a mediação/proposta ou quando não houver acordo. | Transbordo Humano |
| **RF14** | Ao encaminhar uma disputa para o intermediador humano, o sistema deve gerar um resumo das mensagens e dos principais pontos discutidos durante a negociação. | IA / Sumarização |
| **RF15** | O sistema deve permitir que o síndico ou intermediador humano acompanhe e dê continuidade às disputas encaminhadas. | Dashboard Síndico |

---

## 🛡️ 2.3 Requisitos Não Funcionais (RNF)

| ID | Descrição do Requisito | Categoria |
| :--- | :--- | :--- |
| **RNF01** | O sistema deve funcionar por meio do WhatsApp, sem exigir a instalação de um aplicativo adicional pelo morador. | Usabilidade / Acessibilidade |
| **RNF02** | As mensagens devem ser processadas e encaminhadas em tempo adequado para proporcionar uma comunicação fluida. | Desempenho |
| **RNF03** | O sistema deve garantir a confidencialidade das informações das disputas. | Segurança / LGPD |
| **RNF04** | O sistema deve controlar o acesso às informações de acordo com o perfil do usuário. | Segurança / Autorização |
| **RNF05** | As informações das disputas devem ser armazenadas de forma segura. | Segurança / Persistência |
| **RNF06** | O sistema deve possuir disponibilidade adequada para receber e processar mensagens continuamente. | Disponibilidade |
| **RNF07** | O sistema deve manter registros das alterações e ações realizadas durante uma disputa. | Auditoria / Rastreabilidade |
| **RNF08** | A solução deve ser capaz de suportar múltiplas disputas simultaneamente. | Escalabilidade |
| **RNF09** | O sistema deve utilizar mecanismos de autenticação e autorização para identificar os participantes das disputas. | Segurança / Identidade |
| **RNF10** | Os documentos gerados devem preservar a integridade dos termos acordados pelos envolvidos. | Integridade Jurídica |

---

## 🧪 2.4 Critérios de Aceite de IA (AI Acceptance Criteria)

Para garantir a confiabilidade dos componentes de inteligência artificial:

1. **Moderação de Linguagem (RF06):**
   * A mensagem ofensiva bruta **nunca** deve ser enviada diretamente ao destinatário.
   * O usuário autor deve aprovar explicitamente a versão reescrita antes do envio.
2. **Identificação de Normas Condominiais (RF07):**
   * O sistema deve consultar apenas documentos oficiais do condomínio (RAG).
   * Em caso de dúvida ou ausência de norma, o modelo deve declarar que não encontrou regra específica, proibida qualquer alucinação de regras inexistentes (EC11).
3. **Resumo Executivo para o Síndico (RF14):**
   * O resumo deve conter: partes envolvidas, motivo do conflito, principais propostas recusadas e motivo do encaminhamento ao humano.
