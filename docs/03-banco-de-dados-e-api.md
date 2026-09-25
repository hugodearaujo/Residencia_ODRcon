# 🗄️ 3. Banco de Dados e Design de API

> Documento de referência para a Entrega Parcial — Residência de Software III (UNIT / ODRCon).  
> *Documento elaborado a partir dos levantamentos e discussões conjuntas da equipe.*

---

## 📊 3.1 Modelo Entidade-Relacionamento (DER)

Abaixo está a modelagem do banco de dados relacional (PostgreSQL), contemplando as entidades de condomínio, moradores, histórico de disputas, moderação de mensagens e acordos gerados:

```mermaid
erDiagram
    CONDOMINIO ||--o{ MORADOR : possui
    CONDOMINIO ||--o{ REGRA_CONDOMINIAL : contem
    MORADOR ||--o{ DISPUTA : abre_como_solicitante
    MORADOR ||--o{ DISPUTA : citado_como_solicitado
    DISPUTA ||--o{ MENSAGEM : contem
    DISPUTA ||--o| ACORDO : consolida
    DISPUTA ||--o| RESUMO_SINDICO : encaminha

    CONDOMINIO {
        string id PK
        string nome
        string cnpj
        string endereco
    }

    MORADOR {
        string id PK
        string condominio_id FK
        string nome
        string telefone_whatsapp
        string bloco_unidade
    }

    DISPUTA {
        string id PK
        string solicitante_id FK
        string solicitado_id FK
        string status
        string categoria_conflito
    }

    MENSAGEM {
        string id PK
        string disputa_id FK
        string remetente_id FK
        string texto_original
        string texto_moderado_ia
        boolean precisa_reformular
    }

    REGRA_CONDOMINIAL {
        string id PK
        string condominio_id FK
        string titulo
        string texto_regra
    }

    ACORDO {
        string id PK
        string disputa_id FK
        string clausulas_acordo
        string link_pdf_assinado
    }

    RESUMO_SINDICO {
        string id PK
        string disputa_id FK
        string resumo_gerado_ia
        string motivo_transbordo
    }
```

---

## 🌐 3.2 Design da API (Principais Endpoints)

A API do backend (Java / Spring Boot) se comunica com a **API do WhatsApp** via Webhooks e fornece endpoints para o **Dashboard do Síndico**:

| Método | Endpoint | Descrição |
| :--- | :--- | :--- |
| **POST** | `/api/v1/webhook/whatsapp` | Recebe mensagens e eventos de entrega enviados pela API do WhatsApp. |
| **GET** | `/api/v1/disputas` | Lista as disputas ativas e finalizadas do condomínio (para o síndico). |
| **GET** | `/api/v1/disputas/{id}` | Retorna detalhes, linha do tempo e mensagens moderadas de uma disputa. |
| **POST** | `/api/v1/disputas/{id}/escalar` | Encaminha formalmente a disputa para o mediador humano com resumo gerado por IA. |
| **POST** | `/api/v1/disputas/{id}/acordo` | Gera a minuta final do acordo em PDF e dispara link para assinatura digital. |

---

## 🔄 3.3 Fluxo de Dados e Lógica do Sistema

1. **Entrada de Dados:** O morador envia mensagens de texto pelo WhatsApp para o número oficial da Sofia.
2. **Processamento Clássico:** O webhook no backend em Java recebe a requisição, valida o remetente no banco de dados e identifica a qual condomínio e unidade ele pertence.
3. **Pipeline de Inteligência Artificial:**
   * A mensagem passa pelo filtro de linguagem da Sofia (avalia hostilidade e xingamentos).
   * Se houver agressão, a Sofia barra o envio e devolve uma sugestão amigável para o próprio autor aprovar.
   * Se houver referência a normas (ex: som alto, regras de piscina), o sistema consulta o banco de normas do condomínio para embasar a conversa.
4. **Persistência:** Mensagens brutas e versões moderadas são salvas no banco com registro de data/hora (auditoria e integridade).
5. **Retorno e Entrega:** A mensagem aprovada é encaminhada para o WhatsApp do outro morador envolvido.

---

## 🛡️ 3.4 Tratamento de Exceções e Casos de Falha

* **Falha de Conexão com o WhatsApp (EC09):** Fila de mensageria assíncrona para reprocessamento, garantindo que mensagens não se percam em caso de queda da API externa.
* **Latência e Timeout de IA:** Caso o modelo de IA demore mais de 8 a 10 segundos, o sistema envia uma mensagem de "Aguarde um instante, a Sofia está processando..." para manter a conversa fluida sem derrubar a conexão.
* **Erros de Interpretação / Alucinação da IA (EC10, EC11, EC13):** Se a IA não tiver confiança na resposta ou não encontrar uma norma correspondente na convenção, ela é instruída a informar que não localizou a regra, sem inventar nenhuma norma.
* **Recusa ou Abandono de Disputa (EC05, EC07):** Se uma das partes desistir ou parar de responder pelo prazo configurado, o caso é escalado automaticamente com resumo para o síndico humano.
