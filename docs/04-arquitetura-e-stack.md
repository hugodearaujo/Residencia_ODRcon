# 🏗️ 4. Arquitetura de Software e Stack de Desenvolvimento

> Documento de referência para a Entrega Parcial — Residência de Software III (UNIT / ODRCon).  
> *Documento elaborado a partir dos levantamentos e definições técnicas da equipe.*

---

## 🛠️ 4.1 Escolha da Stack de Desenvolvimento e Inteligência Artificial

A escolha da stack equilibra robustez empresarial, segurança de dados e viabilidade financeira (custos de infraestrutura e tokens de IA):

| Camada | Tecnologia Selecionada | Modelo de Custo | Justificativa Técnica |
| :--- | :--- | :---: | :--- |
| **Backend** | **Java (Spring Boot)** | Gratuito (Open Source) | Robustez, tipagem forte, ecossistema corporativo maduro para regras de negócio e facilidade na construção de APIs REST seguras. |
| **Canal Oficial** | **WhatsApp Business Cloud API (Meta)** | Oficial (Meta) | Canal oficial de mensageria direta, eliminando a barreira de instalação de novos apps para o morador (RNF01) e evitando banimentos de números. |
| **Conectividade / Rede** | **Cloudflare Tunnel** | Gratuito | Cria um túnel seguro criptografado com terminação HTTPS/SSL para receber os Webhooks da Meta no servidor local/VPS sem expor portas públicas no roteador. |
| **Banco de Dados e Storage** | **Supabase (PostgreSQL)** | Gratuito / Freemium | Banco de dados relacional gerenciado na nuvem (PostgreSQL) com alta integridade referencial, recursos de auditoria e bucket de Storage para os PDFs dos acordos assinados. |
| **IA Principal (Mediação)** | **Anthropic Claude API** | Pago (por tokens) | Especializado em nuance textual, raciocínio lógico e Comunicação Não-Violenta (CNV). Ideal para a moderação de ofensas (RF06) e redação de minutas de acordo (RF11). |
| **IA Auxiliar (Triagem)** | **Qwen (3.8B / Alibaba Cloud)** | Gratuito / Open Source | Modelo compacto e de altíssima eficiência. Utilizado para triagem rápida de intenções, categorização do tipo de conflito e pré-filtragem de mensagens para redução de custos de API. |

---

## 📐 4.2 Desenho da Arquitetura do Sistema

O diagrama abaixo ilustra o fluxo completo desde a interação do morador no WhatsApp até a persistência no Supabase e o consumo dos serviços de IA:

```mermaid
flowchart TD
    subgraph Moradores["Usuários Finais"]
        M1["Morador Solicitante"] -->|"WhatsApp"| META["Meta WhatsApp Cloud API"]
        M2["Morador Solicitado"] -->|"WhatsApp"| META
    end

    subgraph Borda["Camada de Rede"]
        META -->|"Webhook HTTPS"| CF["Cloudflare Tunnel"]
        CF --> CONTROLLER["Webhook Controller (Spring Boot)"]
    end

    subgraph Backend["Backend Java (Spring Boot)"]
        CONTROLLER --> SERVICE["Service de Mediação"]
        SERVICE --> TRIAGEM["Módulo de Triagem"]
        SERVICE --> MODERACAO["Módulo de Moderação"]
        SERVICE --> ACORDOS["Gerador de Acordos"]
    end

    subgraph IA["Serviços de Inteligência Artificial"]
        TRIAGEM -->|"Classificação Rápida"| QWEN["Qwen 3.8"]
        MODERACAO -->|"Moderação e RAG"| CLAUDE["Anthropic Claude API"]
        ACORDOS -->|"Redação Formal"| CLAUDE
    end

    subgraph Persistencia["Supabase Cloud"]
        SERVICE --> DB[("Banco de Dados PostgreSQL")]
        ACORDOS --> STORAGE["Storage (PDFs dos Acordos)"]
    end

    subgraph Gestao["Painel Administrativo"]
        SERVICE -->|"Transbordo com Resumo"| SINDICO["Dashboard do Síndico"]
    end
```

---

## 📂 4.3 Estrutura de Pastas do Projeto (Spring Boot)

Estrutura padrão de pacotes adotada para a implementação do backend:

```text
src/main/java/br/com/odrcon/
├── config/              # Configurações de segurança, webhooks e CORS
├── controller/          # Endpoints REST e recepção de webhooks da Meta
├── domain/              # Entidades JPA (Morador, Condomínio, Disputa, Mensagem)
├── dto/                 # Payloads de transferência de dados (Request/Response)
├── repository/          # Interfaces Spring Data para comunicação com o Supabase
├── service/             # Regras de negócio da mediação e agendamento
│   ├── ai/              # Integrações com Claude API e Qwen
│   └── whatsapp/        # Formatação e disparo de mensagens da Meta
└── exception/           # Tratamento centralizado de erros e respostas HTTP
```

---

## ⚡ 4.4 Tratamento de Erros, Latência e Resiliência

1. **Validação do Webhook da Meta:**
   * Implementação do desafio de validação de token (`hub.verify_token`) exigido pela Meta durante o handshake do webhook.
   * Assinatura criptográfica SHA-256 no cabeçalho das mensagens para garantir que os disparos venham exclusivamente da Meta.
2. **Resiliência do Cloudflare Tunnel:**
   * Garantia de disponibilidade contínua e reconexão automática caso haja instabilidade transitória na rede do servidor.
3. **Estratégia de Latência e Fallback entre IAs:**
   * O modelo **Qwen** realiza a triagem preliminar de forma quase instantânea para identificar se a mensagem requer moderação.
   * Chamadas ao **Claude** para reformulação possuem timeout configurado de 6 a 8 segundos. Caso haja lentidão na API, o sistema notifica o morador de que a Sofia está processando a resposta.
4. **Proteção de Dados e LGPD (RNF03 / RNF05):**
   * O banco Supabase isola os dados por condomínio através de chaves estrangeiras.
   * Nenhuma credencial pessoal sensível (como senhas ou dados bancários) é transmitida nos prompts encaminhados aos modelos de IA.
