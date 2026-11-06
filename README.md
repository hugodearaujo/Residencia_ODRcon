# Painel ODRCon

Painel web dos dois lados da mediação de conflitos da ODRCon:

- **Síndico:** o que foi delegado a ele (diálogos direcionados ao síndico e os levados a ele quando os vizinhos não chegaram a acordo), a visão geral das mediações que a SophIA conduz no condomínio, o cadastro de moradores e unidades, as regras do condomínio e o suporte da ODRCon.
- **Equipe ODRCon:** uso, adesão e taxa de acordo de cada condomínio da carteira, os que precisam de atenção, cadastro de condomínios e síndicos e os chamados de suporte.

No ar em **https://odrcon-painel.hugodearaujo.com** (Cloudflare Tunnel → Mac mini, porta 8091).

## Como funciona

```
navegador ──HTTPS──▶ Cloudflare Tunnel ──▶ Mac mini :8091 ──▶ container odrcon-painel
                                                               ├─ telas (React + Vite, build estático)
                                                               └─ API (Spring Boot 4.1, Java 25)
                                                                     │ JDBC
                                                                     ▼
                                     réplica local do Supabase da ODRCon (:54322)
                                     o mesmo banco onde o bot do WhatsApp grava os diálogos
```

- A API é a única que fala com o banco. Login, permissões e privacidade são decididos no servidor; o navegador nunca recebe o que não pode mostrar.
- O login usa as **mesmas contas do portal da ODRCon** (`auth.users` do Supabase, senha em bcrypt). Síndico precisa do papel `sindico` e de um condomínio; a equipe, do papel `gerente_plataforma`.
- A situação de cada diálogo é calculada com as mesmas regras do bot (`docs/contrato-api.md`).

### Privacidade

Nos diálogos entre vizinhos, o síndico vê as unidades, as datas, a situação e o termo de aceite de cada parte. Quando há acordo, vê também o termo de acordo. **Nunca vê a reclamação nem a conversa.** Nos diálogos em que ele é parte (direcionados a ele ou levados a ele), vê o que foi dito a ele. A equipe da ODRCon vê só números e metadados.

## Pastas

| Pasta | O que tem |
|---|---|
| `api/` | API em Spring Boot (pacotes por assunto: `auth`, `dialogos`, `predio`, `moradores`, `regras`, `condominios`, `metricas`, `sindicos`, `suporte`) e testes de integração |
| `web/` | Telas em React 19 + TypeScript + Tailwind 4; `src/areas/sindico` e `src/areas/odrcon` são as duas áreas |
| `db/` | `01_painel_schema.sql` (tabelas nossas, esquema `painel`), `02_demo_seed.sql` e `90_demo_remover.sql` |
| `tools/gerar_demo.py` | Gera o `02_demo_seed.sql` |
| `docs/contrato-api.md` | Contrato entre API e telas: rotas, formatos e regras de privacidade |
| `scripts/subir.sh` | Deploy no Mac mini |
| `PRODUCT.md`, `.impeccable/` | Contexto de produto e direção visual usados pelo skill de design `impeccable` |

## Desenvolvimento

Pré-requisitos: a réplica do Supabase no ar (`cd ~/Codigos/odrcom-local && supabase start`), Java 25, Maven e Node 22.

```bash
# 1. Tabelas do painel e dados de demonstração (uma vez; o seed pode ser reaplicado)
docker exec -i supabase_db_odrcom-local psql -U postgres -d postgres -v ON_ERROR_STOP=1 < db/01_painel_schema.sql
docker exec -i supabase_db_odrcom-local psql -U postgres -d postgres -v ON_ERROR_STOP=1 < db/02_demo_seed.sql

# 2. API na 8092 (a 8080 do Mac fica livre para os outros projetos)
cd api && mvn -B -q -DskipTests package && java -jar target/painel-api.jar

# 3. Telas na 5173, repassando /api para a 8092
cd web && npm install && npm run dev
```

Testes: `cd api && mvn test` (precisam da réplica no ar; criam e apagam os próprios dados) e `cd web && npm run typecheck && npm run build`.

Para remover os dados de demonstração: `db/90_demo_remover.sql`. Para gerar de novo: `python3 tools/gerar_demo.py`.

## Deploy

```bash
./scripts/subir.sh
```

O script monta a imagem a partir do **commit atual** (`git archive HEAD`, nunca arquivos pela metade), grava o commit e a hora no build, que aparecem no menu da conta e no rodapé do login, e recria só o container `odrcon-painel`. O bot, o `cloudflared` e o Home Assistant não são tocados. O `.env` (copiado de `.env.example`) aponta o banco e o WhatsApp de suporte.

Rota no Cloudflare: `odrcon-painel.hugodearaujo.com` → `http://192.168.10.172:8091`.

## Contas de demonstração

Senha de todas: `Teste@12345`. **São contas de teste com senha conhecida.** Antes de divulgar o link, proteja o endereço com o Cloudflare Access (Zero Trust → Access → Applications, com PIN por e-mail), só nesta rota.

| Conta | Acesso |
|---|---|
| `equipe@odrcon.local` | Equipe ODRCon |
| `sindico@teste.local` | Síndico do condomínio de teste real (Recanto das Mangueiras, o do bot) |
| `sindico.mirante@demo.odrcon.local` | Mirante do Atlântico (grande, uso alto) |
| `sindico.coqueiral@demo.odrcon.local` | Porto Coqueiral (muito uso, pouco acordo) |
| `sindico.profissional@demo.odrcon.local` | Síndica profissional de dois condomínios |
| `sindico.{cajueiros,solar,ipes,enseada,imbui,morada}@demo.odrcon.local` | Os demais condomínios de demonstração |

Os condomínios de demonstração aparecem com a etiqueta "demonstração" e usam ids com prefixo `dddddddd-`.

## Design

A direção visual foi escolhida no skill `impeccable`: **"O prédio"**. O condomínio aparece como a fachada do próprio prédio, com uma janela acesa para cada unidade que tem morador cadastrado, e a carteira da ODRCon como uma rua de prédios. O layout **"Padrão"** (cartões de indicadores e gráficos) pode ser escolhido no topo da tela, em "Visual". As cores e a tipografia ficam em `web/src/styles/tokens.css`.
