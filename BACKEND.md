# whatsapp-webhook

Webhook da **WhatsApp Cloud API (Meta)** em Spring Boot. Para toda mensagem recebida,
responde ao remetente com *"Aplicativo em manutenção, mande mensagem mais tarde"*.

- `GET /webhook` — verificação da Meta (`hub.mode`, `hub.verify_token`, `hub.challenge`)
- `POST /webhook` — eventos; sempre devolve 200, ignora `statuses`, responde cada item de `messages`
- Se `APP_SECRET` estiver preenchido, valida o header `X-Hub-Signature-256`

Roda em Docker na porta **8090** do Mac (Spring na 8080 dentro do container),
que é onde a rota `https://whatsapp-webhook.hugodearaujo.com` do Cloudflare Tunnel entrega.

## Estrutura

```
pom.xml                       Spring Boot 4.1.1, Java 25 (starter-webmvc + starter-restclient)
Dockerfile                    multi-stage: maven:3.9-eclipse-temurin-25 -> eclipse-temurin:25-jre
docker-compose.yml            ports 8090:8080, env_file .env, restart unless-stopped
.env.example                  modelo das variáveis (copie para .env, que fica fora do git)
src/main/resources/application.properties
src/main/java/com/hugodearaujo/whatsapp/
  WhatsappWebhookApplication.java
  webhook/                    porta de entrada da Meta
    WebhookController.java    GET (verificação) e POST (assinatura HMAC, parse, sempre 200) -> router
    WebhookPayload.java       records do JSON da Meta; mensagens() achata em IncomingMessage
  bot/                        o comportamento
    IncomingMessage.java      mensagem recebida achatada (id, from, nome, tipo, texto, opcaoId)
    MessageHandler.java       interface: aceita(msg) / tratar(msg)
    MessageRouter.java        marca lida + "digitando..." e entrega ao 1º handler que aceitar (@Order)
    ManutencaoHandler.java    fallback: responde "Aplicativo em manutenção..."
  client/
    WhatsappClient.java       Graph API: texto(), botoes(), lista(), marcarLida(), marcarLidaEDigitando()
```

Fluxo: Meta -> `POST /webhook` -> `WebhookPayload.mensagens()` -> `MessageRouter.rotear()` -> handler -> `WhatsappClient`.
Pra criar um comportamento novo: uma classe `@Component` que implementa `MessageHandler`, com `@Order`
menor que o do fallback. Botão e lista voltam no webhook como `tipo=interactive` com `opcaoId` preenchido.

## Subir

```bash
cp .env.example .env      # preencha VERIFY_TOKEN, WHATSAPP_TOKEN, PHONE_NUMBER_ID (APP_SECRET opcional)
docker compose up -d --build
docker compose logs -f
```

## Validar

```bash
# 1) verificação local -> deve imprimir 123
curl "http://localhost:8090/webhook?hub.mode=subscribe&hub.verify_token=<VERIFY_TOKEN>&hub.challenge=123"

# 2) verificação pelo túnel -> também 123
curl "https://whatsapp-webhook.hugodearaujo.com/webhook?hub.mode=subscribe&hub.verify_token=<VERIFY_TOKEN>&hub.challenge=123"

# 3) simula uma mensagem recebida -> 200 e o número em "from" recebe a resposta no WhatsApp
curl -i -X POST http://localhost:8090/webhook -H 'Content-Type: application/json' -d '{"object":"whatsapp_business_account","entry":[{"id":"1","changes":[{"value":{"messaging_product":"whatsapp","metadata":{"display_phone_number":"0","phone_number_id":"0"},"contacts":[{"profile":{"name":"Teste"},"wa_id":"55SEUNUMERO"}],"messages":[{"from":"55SEUNUMERO","id":"wamid.TESTE","timestamp":"1749416383","type":"text","text":{"body":"oi"}}]},"field":"messages"}]}]}'
```

Obs.: se `APP_SECRET` estiver preenchido, o passo 3 dá 403 (o curl não manda assinatura).
Deixe vazio enquanto testa, ou gere o header:
`sha256=$(printf '%s' "$JSON" | openssl dgst -sha256 -hmac "$APP_SECRET" | awk '{print $NF}')`.

## Meta (App Dashboard → WhatsApp → Configuração → Webhook)

- URL de callback: `https://whatsapp-webhook.hugodearaujo.com/webhook`
- Verify token: o mesmo `VERIFY_TOKEN` do `.env`
- Assinar o campo **messages**

## Operação

```bash
docker compose logs -f              # acompanhar
docker compose up -d                # após editar o .env (recria o container; "restart" NÃO relê o .env)
docker compose up -d --build        # após editar o código
docker compose down                 # parar
```
