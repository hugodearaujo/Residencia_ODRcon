# 📋 2. Backlog e Engenharia de Requisitos (AI-First)

> Documento de referência para a Entrega Parcial — Residência de Software III (UNIT / ODRCon).  
> *Documento elaborado a partir dos levantamentos e discussões conjuntas da equipe.*

---

## 🎯 2.1 Requisitos Funcionais (RF)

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

## 🛡️ 2.2 Requisitos Não Funcionais (RNF)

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

## 🧪 2.3 Critérios de Aceite de IA (AI Acceptance Criteria)

Para garantir a confiabilidade dos componentes de inteligência artificial:

1. **Moderação de Linguagem (RF06):**
   * A mensagem ofensiva bruta **nunca** deve ser enviada diretamente ao destinatário.
   * O usuário autor deve aprovar explicitamente a versão reescrita antes do envio.
2. **Identificação de Normas Condominiais (RF07):**
   * O sistema deve consultar apenas documentos oficiais do condomínio (RAG).
   * Em caso de dúvida ou ausência de norma, o modelo deve declarar que não encontrou regra específica, proibida qualquer alucinação de regras inexistentes (EC11).
3. **Resumo Executivo para o Síndico (RF14):**
   * O resumo deve conter: partes envolvidas, motivo do conflito, principais propostas recusadas e motivo do encaminhamento ao humano.
