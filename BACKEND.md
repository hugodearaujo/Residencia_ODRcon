# whatsapp-webhook

Bot de WhatsApp da **SophIA** (ODRcom): mediação de conflitos entre condôminos pela
**WhatsApp Cloud API**. Faz pelo WhatsApp o mesmo fluxo do portal da ODRcom e grava no mesmo
banco (Supabase/Postgres), então um caso pode começar no WhatsApp e continuar no portal.

Roda em Docker na porta **8090** do Mac (Spring na 8080 dentro do container), que é onde a rota
`https://whatsapp-webhook.hugodearaujo.com` do Cloudflare Tunnel entrega.

## Fluxo (as "Telas" são as do portal)

1. **Requerente** abre diálogo → intro [1] → escolhe a unidade do vizinho [3] → conta o incômodo [4]
   → IA reescreve → "Posso confirmar?" [5] → grava `requerimentos` (status `aberto`) [6]
2. **Requerido** recebe o convite [7] → aceita → lê a reclamação e responde → IA reescreve → confirma
   → grava em `conversas`
3. **Requerente** avalia a resposta [10]: satisfeito → encerrado com acordo; não → a SophIA propõe um
   meio-termo [13]
4. Requerente concorda → proposta vai para o **requerido** [15] → aceita = acordo (RPC
   `registrar_concordancia_proposta_requerido`), recusa = encerrado sem acordo
5. Com acordo, a IA redige o **termo** (`documento_final`) e ele é enviado às duas partes

Regras: número fora do cadastro (`profiles.phone`) é ignorado em silêncio; número com várias
residências escolhe "com qual unidade está falando"; botões de caso carregam o id do caso, então
funcionam mesmo depois de um reinício; `menu` / `cancelar` recomeçam a qualquer momento.

## Estrutura

```
webhook/   WebhookController (GET verificação, POST HMAC + parse + 200), WebhookPayload
bot/       MessageRouter (dedupe, fila por número em virtual threads, identifica, lida+digitando),
           Contexto, Sessao/SessaoStore (rascunho em memória), Menu, handlers/ (um por etapa)
mediacao/  MediacaoService (cada tela do portal: escrita no banco + aviso à outra parte), Textos
odr/       OdrRepository (JdbcClient nas tabelas da ODRcom, escrevendo "como o usuário"), records
ia/        Mediador + LlmMediador (proposta, termo e resumo com os prompts do portal da ODRcom;
           reclamação, resposta e detector com prompts nossos), ChatLlm (Claude ou OpenAI-compatível)
client/    WhatsappClient: texto(), botoes(), lista(), marcarLidaEDigitando()
```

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
