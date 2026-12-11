# 🏛️ ODRCon — Mediação de Conflitos Condominiais via WhatsApp com IA SophIA

> Projeto desenvolvido na **Residência em Software & IA (Takeoff)** — Universidade Tiradentes (UNIT) & Porto Digital, em parceria com a **ODRCon** (Squad 43).

---

## 💡 Sobre o Projeto

A **ODRCon** facilita a resolução extrajudicial de conflitos em condomínios residenciais. Como muitos moradores resistem a instalar mais um aplicativo além do app do próprio condomínio, este MVP integra a mediação de conflitos **diretamente ao WhatsApp** (WhatsApp Cloud API), conduzida pela IA mediadora **SophIA**, em conjunto com um **Painel Web** para síndicos e equipe ODRCon — tudo conectado ao mesmo banco PostgreSQL/Supabase do portal ODRCon.

### Componentes da Solução

1. **Bot de WhatsApp com IA SophIA (`src/`)**: recebe e envia mensagens via **WhatsApp Cloud API (Meta)**, autentica o morador pelo telefone cadastrado, conduz todo o fluxo de mediação (abertura, notificação, resposta, proposta de meio-termo, termo de acordo e escalonamento ao síndico) e grava no mesmo banco do portal.
2. **Painel Web ODRCon (`painel/`)**: aplicação web em **React 19 + TypeScript + Tailwind CSS 4** com API em **Spring Boot**, dividida em duas visões:
   * **Síndico**: acompanhamento de casos direcionados/escalonados a ele, visão geral das mediações (respeitando privacidade — sem expor conversas privadas entre vizinhos), cadastro de moradores/unidades, regras do condomínio e suporte.
   * **Equipe ODRCon**: indicadores de uso, adesão e taxa de acordo por condomínio, gestão de condomínios/síndicos e suporte.
3. **Camada de IA (`src/main/java/com/hugodearaujo/whatsapp/ia/`)**: integração com a **Anthropic Messages API (`claude-haiku-5-5`)** via SDK oficial (`anthropic-java`), com suporte alternativo a modelos locais compatíveis com OpenAI (`qwen3.8` via llama.cpp / Ollama / LM Studio).

---

## 🤖 Papel da IA (SophIA)

1. **Moderação e Reescrita de Reclamações e Respostas**: remove palavrões, ofensas e tom agressivo, mantendo a primeira pessoa e apenas os fatos informados pelo morador, sem alucinar detalhes.
2. **Detector de Casos Críticos (Safety Filter)**: avalia em paralelo, com saída estruturada em JSON Schema (*Structured Outputs*), se o relato envolve crime, violência, assédio, risco à vida ou discriminação — bloqueando a mediação comum e registrando evento de segurança.
3. **Proposta de Meio-Termo**: quando o requerente não fica satisfeito com a resposta do vizinho, a SophIA consulta as normas do condomínio e sugere um acordo prático e imparcial (máx. 500 caracteres).
4. **Geração de Termo de Acordo**: redige o Termo de Acordo e Compromisso formal com base no histórico e no regimento do condomínio.
5. **Resumo Executivo para o Síndico**: em caso de impasse sem acordo, gera um resumo estruturado para transbordo à mediação humana (com fallback automático para histórico bruto em caso de falha da IA).

---

## 📂 Estrutura do Repositório

```text
Residencia_ODRcon/
├── src/                               # Bot de WhatsApp + Camada de IA (Java 25 + Spring Boot 4.1)
│   ├── main/java/com/hugodearaujo/whatsapp/
│   │   ├── webhook/                   # Webhook Meta (GET verificação + POST HMAC SHA-256)
│   │   ├── bot/                       # Roteamento, filas por número, sessões e handlers por etapa
│   │   ├── mediacao/                  # Regras de mediação, moderação paralela e textos
│   │   ├── ia/                        # ChatLlm, ClaudeChat, OpenAiCompativelChat, LlmMediador
│   │   ├── odr/                       # Repositório JDBC no PostgreSQL/Supabase e records
│   │   └── client/                    # Cliente HTTP da WhatsApp Cloud API (Graph API v24.0)
│   └── test/                          # Testes unitários (JUnit 5 + AssertJ + Mockito)
├── painel/                            # Painel Web do Síndico e da Equipe ODRCon
│   ├── api/                           # Backend Spring Boot (porta 8092 dev / 8091 prod)
│   ├── web/                           # Frontend React 19 + TypeScript + Tailwind 4 (porta 5173)
│   ├── db/                            # Schema (01_painel_schema.sql) e seed de demonstração
│   └── docs/                          # Contrato da API e especificação visual
├── docs/                              # Documentação do projeto (Entregas Parcial e Final)
│   ├── 01-problema-e-personas.md
│   ├── 02-requisitos-e-backlog.md
│   ├── 03-banco-de-dados-e-api.md
│   ├── 04-arquitetura-e-stack.md
│   ├── 05-integracoes-ia-e-prompts.md # Integrações de IA, prompts oficiais e rastreabilidade
│   └── 06-prompts-que-falharam.md     # Relato de prompts que falharam, ajustes e validação
├── .github/workflows/ci.yml           # Pipeline de CI (build + testes automatizados Maven)
├── BACKEND.md                         # Guia detalhado de operação e validação do Webhook
├── Dockerfile                         # Build multi-stage do bot WhatsApp
├── docker-compose.yml                 # Orquestração do container do bot na porta 8090
└── .env.example                       # Modelo de variáveis de ambiente e chaves de API
```

---

## 🚀 Guia de Implantação (Como Recriar o Ambiente)

### 1. Pré-requisitos

* **Docker** e **Docker Compose**
* **Java 25 (JDK 25)** e **Maven 3.9+** (para execução local fora do Docker e testes)
* **Node.js 22+** e **npm** (para o frontend do `painel/web`)
* Instância **PostgreSQL / Supabase** com o schema da ODRCon
* Conta na **Meta for Developers** (WhatsApp Business Cloud API)
* Chave de API da **Anthropic** (`sk-ant-...`) **ou** servidor local compatível com OpenAI (Ollama / llama.cpp / LM Studio)

---

### 2. Configuração de Variáveis de Ambiente e Chaves de API (Bot WhatsApp)

Na raiz do repositório, crie o arquivo `.env` a partir do modelo:

```bash
cp .env.example .env
```

Preencha as variáveis abaixo (sem aspas e sem espaços em volta do `=`):

#### Integração WhatsApp (Meta Cloud API)
| Variável | Obrigatória | Descrição / Onde obter |
| :--- | :---: | :--- |
| `VERIFY_TOKEN` | Sim | Frase secreta definida por você e cadastrada em *Meta App Dashboard → WhatsApp → Configuração → Webhook*. |
| `WHATSAPP_TOKEN` | Sim | Token de acesso da WhatsApp Cloud API (*Configuração da API*). |
| `PHONE_NUMBER_ID` | Sim | ID do número de telefone cadastrado na Meta. |
| `APP_SECRET` | Recomendada | Segredo do aplicativo (*Configurações do app → Básico*). Valida a assinatura HMAC `X-Hub-Signature-256`. |

#### Banco de Dados (PostgreSQL / Supabase)
| Variável | Obrigatória | Descrição |
| :--- | :---: | :--- |
| `DB_URL` | Sim | URL JDBC do PostgreSQL (ex.: `jdbc:postgresql://host.docker.internal:54322/postgres`). |
| `DB_USER` | Sim | Usuário do banco (ex.: `postgres`). |
| `DB_PASSWORD` | Sim | Senha do banco. |

#### Serviços de Inteligência Artificial (SophIA)
| Variável | Obrigatória | Padrão | Descrição |
| :--- | :---: | :--- | :--- |
| `IA_PROVEDOR` | Sim | `anthropic` | Provedor ativo: `anthropic` (Claude via SDK oficial) ou `openai` (modelo local compatível com `/v1/chat/completions`). |
| `IA_MODELO` | Sim | `claude-haiku-5-5` | Nome do modelo (ex.: `claude-haiku-5-5` na Anthropic ou `qwen3.8` localmente). |
| `IA_API_KEY` | Sim (Anthropic) | — | Chave de API gerada no **Claude Console** (`sk-ant-...`). Para modelo local sem autenticação, pode ficar vazia. |
| `IA_ESFORCO` | Não | `low` | Nível de raciocínio do Claude (`low`, `medium` ou `high`). `low` reduz latência e custo por chamada. |
| `IA_URL` | Só se `openai` | — | URL base do endpoint OpenAI-compatível (ex.: `http://localhost:8080/v1`). |
| `IA_DESLIGAR_RACIOCINIO` | Não | `false` | Use `true` apenas em modelos locais (llama.cpp/Qwen) para desativar blocos `<think>` e acelerar ~3×. |

---

### 3. Subir o Bot de WhatsApp (Docker)

```bash
docker compose up -d --build
docker compose logs -f
```

O serviço sobe na porta **`8090`** do host (mapeando a porta `8080` do Spring Boot no container).

#### Validação rápida do Webhook
```bash
# Verifica o handshake do webhook (deve retornar 123)
curl "http://localhost:8090/webhook?hub.mode=subscribe&hub.verify_token=<SEU_VERIFY_TOKEN>&hub.challenge=123"
```

Mais comandos de simulação de mensagem e configuração do Cloudflare Tunnel estão documentados em [`BACKEND.md`](BACKEND.md).

---

### 4. Subir o Painel Web (Opcional — Síndico & Equipe ODRCon)

```bash
# 1. Configurar variáveis do painel
cp painel/.env.example painel/.env

# 2. Aplicar schema e seed de demonstração no PostgreSQL/Supabase
docker exec -i <container_postgres> psql -U postgres -d postgres -v ON_ERROR_STOP=1 < painel/db/01_painel_schema.sql
docker exec -i <container_postgres> psql -U postgres -d postgres -v ON_ERROR_STOP=1 < painel/db/02_demo_seed.sql

# 3. Subir API do painel (porta 8092)
cd painel/api && mvn -B -q -DskipTests package && java -jar target/painel-api.jar

# 4. Subir Frontend React (porta 5173)
cd painel/web && npm install && npm run dev
```

Consulte [`painel/README.md`](painel/README.md) para detalhes de deploy, contas de demonstração e contrato da API.

---

### 5. Executar os Testes Automatizados

Os testes unitários (incluindo os testes dos prompts, sanitização, detecção de gravidade e tratamento de `RecusaDaIaException`) rodam sem precisar de chaves de API reais nem banco em execução:

```bash
mvn -B -ntp verify
```

---

## 📚 Documentação Completa

* [`docs/01-problema-e-personas.md`](docs/01-problema-e-personas.md) — Problema, solução e personas
* [`docs/02-requisitos-e-backlog.md`](docs/02-requisitos-e-backlog.md) — Épicos, histórias de usuário e critérios de aceite de IA
* [`docs/03-banco-de-dados-e-api.md`](docs/03-banco-de-dados-e-api.md) — Modelagem de dados e fluxos
* [`docs/04-arquitetura-e-stack.md`](docs/04-arquitetura-e-stack.md) — Arquitetura e stack tecnológica
* [`docs/05-integracoes-ia-e-prompts.md`](docs/05-integracoes-ia-e-prompts.md) — **Integrações de IA, Repositório de Prompts e Rastreabilidade de Alterações**
* [`docs/06-prompts-que-falharam.md`](docs/06-prompts-que-falharam.md) — **Exemplos de Prompts que Falharam, Ajustes e Validação**
* [`BACKEND.md`](BACKEND.md) — Operação e testes do Webhook WhatsApp
* [`painel/README.md`](painel/README.md) — Guia do Painel Web (Síndico e Equipe ODRCon)

---

## 🌿 Padrão de Branches e Contribuição

* `main` — Versão estável consolidada para entrega e demonstração
* `dev` — Branch de integração contínua (CI ativo em `.github/workflows/ci.yml`)
* `feature/<nome>` / `bugfix/<nome>` / `doc/<nome>` — Branches de desenvolvimento integradas via Pull Request

---

## 👨‍💻 Equipe (Squad 43)

* **Hugo de Araújo** — **Líder da Squad** & Desenvolvedor ([@hugodearaujo](https://github.com/hugodearaujo))
* **Igor Merten** — Desenvolvedor, Testes Unitários & CI ([@igor-merten](https://github.com/igor-merten))
* **Thiago Vinicius do Nascimento Marques** — Documentação, Gestão & Testes Unitários ([@ThiagoBwZ](https://github.com/ThiagoBwZ))
* **Artur Nalbert** — Documentação & Testes ([@ArturNalbert](https://github.com/ArturNalbert))
* **João Lucas** — Documentação ([@JL079](https://github.com/JL079))
* **Michel Gabriel Cyprien Van Geem Filho** — Documentação & Gestão ([@gabrielzzzzzzzzxxx](https://github.com/gabrielzzzzzzzzxxx))
* **Victor Gabriel Rodrigues da Silva** — Documentação & Gestão ([@VictorGRS10](https://github.com/VictorGRS10))
