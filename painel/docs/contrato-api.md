# Contrato da API do painel

Fonte única de verdade entre o servidor (`api/`, Spring Boot) e as telas (`web/`, React). Mudou aqui, muda dos dois lados.

## Convenções

- Base: `/api`. JSON em UTF-8. Nomes de campos em camelCase, em português, exatamente como abaixo.
- Datas: ISO-8601 com fuso (`2026-11-06T14:03:00-03:00`). Mês: `"AAAA-MM"`. Agregações por mês e "hoje" usam o fuso `America/Maceio` (Sergipe).
- Frações (taxas, adesão) vão de 0 a 1, com `null` quando não há base (divisão por zero). A tela formata em %.
- Erros: `{ "erro": "mensagem para a pessoa", "campos": { "telefone": "Informe DDD e número" } }`, com 400 (validação), 401 (sem sessão), 403 (sem permissão), 404, 409 (conflito), 429 (muitas tentativas de login).
- Listas paginadas: `{ "itens": [...], "total": 0, "pagina": 1, "tamanho": 20 }`.
- Autenticação por sessão (cookie `JSESSIONID`, HttpOnly, SameSite=Lax). CSRF: o servidor manda o cookie `XSRF-TOKEN` (legível por JS) e todo POST/PUT/PATCH/DELETE envia o header `X-XSRF-TOKEN` com esse valor. `GET /api/auth/csrf` garante o cookie antes do login.
- Condomínio de demonstração: `demo: true` quando o id começa com `dddddddd-`. A tela mostra a etiqueta "demonstração".

## Tipos comuns

```ts
type Area = 'sindico' | 'odrcon'
type Estado =
  | 'AGUARDANDO_REQUERIDO_ACEITAR'   // vizinho (ou síndico) ainda não aceitou/respondeu
  | 'AGUARDANDO_REQUERENTE_AVALIAR'  // respondeu; quem reclamou está avaliando
  | 'AGUARDANDO_REQUERIDO_PROPOSTA'  // a SophIA propôs um meio-termo; falta o requerido
  | 'ENCERRADO_COM_ACORDO'
  | 'ENCERRADO_SEM_ACORDO'
type TipoDialogo = 'VIZINHO' | 'SINDICO'
type OrigemSindico = 'DIRECIONADO' | 'LEVADO'   // LEVADO = aberto até 3 dias depois de um diálogo sem acordo do mesmo morador
type StatusChamado = 'aberto' | 'em_atendimento' | 'resolvido'
type CategoriaChamado = 'duvida' | 'problema' | 'regras' | 'cadastro' | 'outro'

interface CondominioResumo { id: string; nome: string; cidade: string | null; uf: string | null; demo: boolean }
interface Pagina<T> { itens: T[]; total: number; pagina: number; tamanho: number }
interface PontoSerie {                     // um mês das séries mensais
  mes: string                              // "AAAA-MM"
  abertos: number; acordos: number; semAcordo: number   // abertos no mês; encerrados no mês, com e sem acordo
  parcial: boolean                         // true no mês em curso (America/Maceio): contado só até agora
}
```

Mês em curso nas séries: o último ponto costuma ser o mês atual, ainda pela metade. A tela o rotula como em curso ("nov (em curso)") para a coluna mais baixa não ser lida como queda.

Rótulos das situações na tela: Aguardando resposta · Resposta em avaliação · Proposta da SophIA · Acordo · Sem acordo.

### Regra do estado (igual ao bot, `MediacaoService.estado`)

```sql
case
  when r.status = 'encerrado' and (r.documento_final is not null or r.requerente_concordou_em is not null
                                   or r.resumo_conversa is not null) then 'ENCERRADO_COM_ACORDO'
  when r.status = 'encerrado' then 'ENCERRADO_SEM_ACORDO'
  when not exists (select 1 from public.conversas c where c.requerimento_id = r.id
                    and c.tipo = 'usuario' and c.user_id <> r.requerente_id) then 'AGUARDANDO_REQUERIDO_ACEITAR'
  when r.resumo_conversa is not null then 'AGUARDANDO_REQUERIDO_PROPOSTA'
  else 'AGUARDANDO_REQUERENTE_AVALIAR'
end
```

Só entram casos `tipo = 'mediacao'`. Diálogo com o síndico: `unidade_requerida is null` (o síndico é o `requerido_id`). "Vez de": nos estados AGUARDANDO_REQUERIDO_* a vez é do requerido; em AGUARDANDO_REQUERENTE_AVALIAR, de quem reclamou.

### Termo de aceite (o bot ainda não grava; deduzido)

- Quem reclamou: `ACEITO`, em `created_at` do caso (o bot só cria o caso depois do aceite).
- Quem recebeu: `ACEITO` na primeira resposta dele em `conversas`; `ENCERRADO_PELA_SOPHIA` se o caso foi encerrado sem resposta e existe `security_events` `SOPHIA_CASO_CRITICO` cuja descrição contém o id do caso; `RECUSADO` se foi encerrado sem resposta; `PENDENTE` se segue aberto sem resposta.
- Texto do termo (versão 1, o mesmo que o bot mostra):

> Para continuar, preciso que você concorde com o seguinte:
> 1. A SophIA é uma inteligência artificial que facilita o diálogo entre vizinhos. Ela não julga, não decide quem está certo e não substitui o síndico, a administração ou as autoridades.
> 2. Suas mensagens serão reescritas pela IA de forma respeitosa antes de chegarem à outra parte, e você sempre confirma o texto antes do envio.
> 3. O diálogo fica registrado na plataforma ODRCon. Se não houver acordo, você pode escolher levá-lo ao síndico.
> 4. Seu nome, unidade e telefone são usados apenas para esta mediação, conforme a LGPD.
> 5. Situações graves, como crimes, violência ou risco à vida e à segurança, não são tratadas por aqui.
> 6. Você pode encerrar o diálogo a qualquer momento.

### Privacidade (o servidor garante, nunca a tela)

- Síndico, em diálogo do qual **não** é parte: recebe unidades, datas, estado, aceites, linha do tempo (só tipos e horários) e, **somente** com `ENCERRADO_COM_ACORDO`, o `documento_final` (termo de acordo). Nunca recebe `descricao`, mensagens de `conversas` nem `resumo_conversa`. Nomes de moradores não aparecem nas listas (só unidades).
- Síndico, em diálogo do qual é parte (direcionado ou levado a ele): recebe também a descrição, a proposta e as mensagens.
- Equipe ODRCon: só números e metadados. Nenhum texto de diálogo, proposta ou termo.
- Casos críticos: síndico vê só contagens; ODRCon vê contagens por categoria (`crime`, `violencia`, `sexual`, `risco`, `discriminacao`, `recusado`, extraídas do `[...]` da descrição). Nunca o motivo.

### Unidades na fachada

O nome da unidade é lido assim (servidor):
- `^(?:(?:apto?|apartamento)\s*)?(?:(BLOCO)\s*[-/ ]\s*)?(ANDAR)(FINAL)$`, com BLOCO = 1–3 letras/dígitos, ANDAR = 1–2 dígitos, FINAL = 2 dígitos. Ex.: `101` → andar 1, final 01; `1203` → andar 12, final 03; `B-304` → bloco B, andar 3, final 04.
- `^(casa|lote)\s*(\d+)` → casa.
- Qualquer outro nome vai para `outras`.

## Autenticação e conta

```
GET  /api/auth/csrf                      → 204 (cookie XSRF-TOKEN)
POST /api/auth/login   { email, senha, area }        → 200 Sessao | 401 | 403 (sem acesso à área) | 429
POST /api/auth/logout                    → 204
GET  /api/auth/sessao                    → 200 Sessao | 401
POST /api/auth/senha   { senhaAtual, novaSenha }     → 204 | 400 | 401   (mín. 8 caracteres)
POST /api/auth/esqueci-senha             { email, area }       → 202 sempre | 429 (IP pediu demais)
POST /api/auth/redefinir-senha/conferir  { token }             → 200 { email, area } | 410
POST /api/auth/redefinir-senha           { token, novaSenha }  → 200 Sessao (já entra) | 204 | 400 | 410
GET  /api/conta                          → Conta
PUT  /api/conta        { nome, telefone }            → Conta
GET  /api/publico/config                 → { suporteWhatsapp: "5579998150492", suporteWhatsappExibicao: "(79) 99815-0492" }
```

```ts
interface Sessao {
  usuario: { id: string; nome: string; email: string; telefone: string | null }
  area: Area
  condominios: CondominioResumo[]          // só na área do síndico; vazio na ODRCon
  ultimoAcessoAnterior: string | null      // painel.visitas.anterior_em, para marcar o que é novo
}
interface Conta { id: string; nome: string; email: string; telefone: string | null }
```

- Senhas: as mesmas do portal da ODRCon (`auth.users.encrypted_password`, bcrypt). Troca de senha grava com `extensions.crypt(nova, extensions.gen_salt('bf'))`.
- Esqueci a senha (`painel.redefinicoes_senha`, `RedefinicaoDeSenha`):
  - O pedido responde 202 exista a conta ou não. A busca da conta e o envio acontecem depois da resposta, para nem o texto nem o tempo revelarem quem tem login.
  - O link vai para contas ativas com acesso à área pedida. Se a pessoa só tem acesso à outra área, vai o link dessa outra.
  - Limites: o mesmo e-mail recebe 1 link por minuto e até 3 por hora (fora disso, nada é enviado, sem aviso; a tela espera o mesmo minuto para liberar "Enviar de novo"), o mesmo IP faz até 10 pedidos por hora (depois, 429) e até 20 links inválidos em 15 minutos (depois, 429).
  - O link: `<PAINEL_URL_PUBLICA>/<area>/redefinir-senha#<token>`.
    - O endereço vem da configuração, nunca do Host do pedido.
    - O token tem 256 bits aleatórios e vai no fragmento (#): não chega ao servidor nem aos logs do túnel ao abrir a página, e a tela o tira da barra de endereço.
    - O banco guarda só o SHA-256 do token.
  - O link vale 1 hora e funciona uma vez só. Criar a senha invalida todos os links da pessoa, zera o bloqueio de login daquele e-mail no IP e abre a sessão. A resposta é 204, sem entrar, se a conta perdeu o acesso à área nesse meio-tempo. 410 quer dizer link expirado, usado ou inexistente.
  - O e-mail sai pela API de Email Sending da Cloudflare (`CorreioCloudflare`). Sem `CLOUDFLARE_CONTA_ID`, `CLOUDFLARE_EMAIL_TOKEN` e `EMAIL_REMETENTE`, o texto do e-mail, com o link, vai só para o log (`CorreioNoLog`).
- Área `sindico`: papel `sindico` em `user_roles` e pelo menos um condomínio (`condominios.sindico_id` ou `condominio_sindicos`). Área `odrcon`: papel `gerente_plataforma`.
- Login registra a visita em `painel.visitas` (anterior_em = ultima_em antiga, ultima_em = agora).
- 5 falhas por e-mail+IP em 15 min → 429.

## Área do síndico

Todas sob `/api/sindico/condominios/{cid}`. 403 se o usuário não for síndico de `cid`.

### Resumo e novidades — `GET .../resumo?mes=AAAA-MM` (mês padrão: o atual)

```ts
interface Contagens {
  abertos: number; acordos: number; semAcordo: number
  direcionadosAoSindico: number; levadosAoSindico: number
  taxaAcordo: number | null              // acordos / encerrados no mês
  tempoMedianoAcordoHoras: number | null
}
interface ResumoSindico {
  mes: string
  mesAtual: Contagens                    // o mês `mes` (no mês em curso, até agora)
  mesAnterior: Contagens                 // o trecho do mês anterior descrito em `comparacao`
  comparacao: {
    parcial: boolean                     // `mes` é o mês em curso: o anterior vai só até o mesmo dia e hora
    rotulo: string                       // pronto para "vs. …": "1 a 6 de outubro" | "1º de outubro" | "outubro"
  }
  emAndamento: number                    // abertos agora, de qualquer mês
  comVoce: { total: number; maisAntigoDesde: string | null }   // vez do síndico
  serie: PontoSerie[]                    // 6 meses até `mes`; o mês em curso vem com parcial: true
  adesao: { unidades: number; unidadesComMorador: number; moradores: number; moradoresComWhatsapp: number; moradoresQueUsaram: number }
  criticos: { mes: number; ultimos90Dias: number }
  chamados: { abertos: number; naoLidos: number }
  novidades: { desde: string | null; dialogosNovos: number; encerradosDesde: number; respostasSuporte: number }
}
```

Comparação com o mês anterior (`mesAnterior`), sempre o mesmo tempo dos dois lados:
- Mês já fechado: o mês anterior inteiro. `comparacao = { parcial: false, rotulo: "outubro" }`.
- Mês em curso (o atual em America/Maceio): o mês anterior do dia 1, 00:00, até o mesmo dia e hora de agora. Em 6 de novembro às 14:03, de 1º de outubro 00:00 até 6 de outubro 14:03: `{ parcial: true, rotulo: "1 a 6 de outubro" }` (no dia 1: "1º de outubro"). Se o mês anterior acaba antes, entra ele inteiro: em 31 de março, "1 a 28 de fevereiro" (29 em ano bissexto).
- Contagens, taxa de acordo e mediana do anterior saem desse mesmo trecho.

### O que está com o síndico — `GET .../com-voce`

```ts
interface ItemComVoce {
  id: string; origem: OrigemSindico; estado: Estado
  vezDe: 'SINDICO' | 'MORADOR' | null    // null quando encerrado
  abertoEm: string; atualizadoEm: string
  unidadeRequerente: string | null; nomeRequerente: string
  descricao: string                      // o síndico é parte: pode ler
  casoOrigemId: string | null            // LEVADO: o diálogo sem acordo que originou
}
```
Ordem: vez do síndico primeiro (mais antigo primeiro), depois aguardando morador, depois os encerrados dos últimos 30 dias.

### Diálogos — `GET .../dialogos?estado=&tipo=&mes=&unidade=&pagina=1&tamanho=20`

```ts
interface AceiteResumo {
  requerente: 'ACEITO'; requerenteEm: string
  requerido: 'ACEITO' | 'RECUSADO' | 'PENDENTE' | 'ENCERRADO_PELA_SOPHIA'; requeridoEm: string | null
}
interface DialogoLinha {
  id: string; tipo: TipoDialogo; origem: OrigemSindico | null; estado: Estado
  abertoEm: string; encerradoEm: string | null; atualizadoEm: string
  unidadeRequerente: string | null
  unidadeRequerida: string | null        // null quando é com o síndico
  sindicoEParte: boolean
  aceite: AceiteResumo
  temTermoAcordo: boolean
  novo: boolean                          // aberto ou encerrado depois de ultimoAcessoAnterior
}
```
Mais recentes primeiro. `unidade` filtra por qualquer uma das duas unidades. `estado` aceita vários separados por vírgula.

### Detalhe — `GET .../dialogos/{id}`

```ts
interface DialogoDetalhe extends DialogoLinha {
  termoAceite: { versao: string; texto: string[] }      // os 6 itens
  linhaDoTempo: { tipo: 'ABERTO' | 'ACEITE' | 'RESPOSTA' | 'PROPOSTA' | 'ACORDO' | 'SEM_ACORDO'
                        | 'RECUSADO' | 'ENCERRADO_PELA_SOPHIA' | 'LEVADO_AO_SINDICO'; em: string; texto: string }[]
  termoAcordo: string | null             // documento_final, só com ENCERRADO_COM_ACORDO
  conteudo: null | {                     // só quando sindicoEParte
    descricao: string; proposta: string | null
    mensagens: { autor: 'VOCE' | 'MORADOR'; unidade: string | null; texto: string; em: string }[]
  }
  casoOrigemId: string | null
  levadoAoSindicoId: string | null       // diálogo sem acordo que depois foi levado ao síndico
}
```
`texto` da linha do tempo é descritivo e sem conteúdo ("O Apto 204 aceitou o termo e respondeu").

### Prédio — `GET .../predio`

```ts
interface UnidadePredio {
  nome: string; bloco: string | null; andar: number | null; final: string | null
  ativa: boolean; moradores: number; comWhatsapp: number
  dialogosAtivos: number                 // diálogos em andamento em que a unidade é parte
  comVoce: boolean                       // a unidade tem caso aguardando o síndico
}
interface Predio {
  tipo: 'TORRES' | 'CASAS' | 'MISTO'
  blocos: { nome: string | null; finais: string[]; andares: { numero: number; unidades: (UnidadePredio | null)[] }[] }[]
                                         // andares do mais alto ao mais baixo; unidades alinhadas a `finais` (null = não existe)
  casas: UnidadePredio[]; outras: UnidadePredio[]
  totais: { unidades: number; comMorador: number; comDialogoAtivo: number; comVoce: number }
}
```

### Moradores e unidades

```
GET    .../moradores?busca=&unidade=                     → MoradorLinha[]
POST   .../moradores            { nome, unidade, telefone }   → 201 MoradorLinha | 400 | 409
PUT    .../moradores/{userId}   { nome, telefone }            → MoradorLinha
POST   .../moradores/{userId}/unidades  { unidade }           → MoradorLinha
DELETE .../moradores/{userId}/unidades/{unidade}              → 204   (tira a residência; não apaga o perfil)
GET    .../unidades                                           → { nome: string; tipo: string; ativa: boolean; moradores: number }[]
POST   .../unidades             { nomes: string[], tipo: 'Apartamento' | 'Casa' | 'Outro' } → 201
PATCH  .../unidades/{nome}      { ativa }                     → 204
```
```ts
interface MoradorLinha {
  userId: string; nome: string; telefone: string | null; unidades: string[]
  usouSophia: boolean; ultimoDialogoEm: string | null
  temLogin: boolean                      // existe em auth.users (entra no portal)
}
```
- Morador novo = `profiles` (user_id novo) + `condomino_residencias` + papel `condomino`. Sem conta de login: ele usa a SophIA pelo WhatsApp.
- Telefone: aceitar com ou sem máscara, com ou sem 55; exigir DDD + número (10 ou 11 dígitos); gravar na máscara do portal `(79) 98836-1716`. O bot compara pela forma canônica (`odr/Telefones.java` do bot).
- 409 quando a unidade já tem esse mesmo telefone.
- A unidade tem de existir em `unidades` do condomínio e estar ativa.

### Regras do condomínio

```
GET  .../regras                  → Documento[]        (versões ativas)
GET  .../regras/versoes?tipo=    → Documento[]        (histórico do tipo, mais nova primeiro)
POST .../regras  { tipo, titulo, conteudo, dataVigencia } → 201 Documento
```
```ts
interface Documento { id: string; tipo: 'regimento' | 'estatuto'; titulo: string; versao: number; ativo: boolean
                      dataVigencia: string | null; conteudo: string; atualizadoEm: string }
```
Publicar cria uma versão nova (versao + 1, ativo) e desativa a anterior do mesmo tipo, na mesma transação. É o texto que a SophIA usa como contexto.

### Dados do condomínio

```
GET .../dados → CondominioDados
PUT .../dados { endereco, rua, numero, bairro, cidade, estado, cep, telefone, email, responsavel } → CondominioDados
```
```ts
interface CondominioDados { id: string; nome: string; cnpj: string | null; endereco: string; rua: string | null
  numero: string | null; bairro: string | null; cidade: string | null; estado: string | null; cep: string | null
  telefone: string; email: string | null; responsavel: string; criadoEm: string; demo: boolean }
```
Nome e CNPJ só a ODRCon altera.

### Suporte (síndico)

```
GET  .../chamados                                    → ChamadoLinha[]
POST .../chamados  { assunto, categoria, mensagem }  → 201 ChamadoDetalhe
GET  .../chamados/{id}                               → ChamadoDetalhe   (marca lido_sindico_em)
POST .../chamados/{id}/mensagens  { mensagem }       → 201 ChamadoDetalhe   (resolvido volta para aberto)
```
```ts
interface ChamadoLinha {
  id: string; condominio: CondominioResumo; assunto: string; categoria: CategoriaChamado; status: StatusChamado
  abertoEm: string; atualizadoEm: string; ultimaMensagemDe: 'sindico' | 'odrcon'
  naoLido: boolean                        // para quem pergunta (síndico ou ODRCon)
  semRespostaHaHoras: number | null       // última mensagem é do síndico e não resolvido: horas desde ela
}
interface ChamadoDetalhe extends ChamadoLinha {
  abertoPor: { nome: string; email: string }
  resolvidoEm: string | null
  mensagens: { id: string; autorPapel: 'sindico' | 'odrcon'; autorNome: string; mensagem: string; em: string }[]
}
```

## Área da ODRCon

Todas sob `/api/odrcon`, papel `gerente_plataforma`.

### Visão geral — `GET /api/odrcon/visao-geral?dias=30` (7, 30 ou 90)

```ts
interface VisaoGeral {
  periodoDias: number
  carteira: { condominios: number; unidades: number; moradores: number; moradoresComWhatsapp: number; adesao: number | null }
  uso: { dialogos: number; dialogosPeriodoAnterior: number; por100Unidades: number | null; moradoresAtivos: number }
  resultado: {
    encerrados: number; acordos: number
    taxaAcordo: number | null; taxaAcordoPeriodoAnterior: number | null
    acordoNaPrimeiraRodada: number | null      // fração dos acordos sem proposta da SophIA
    taxaAceiteConvite: number | null           // requerido respondeu / requerido decidiu
    tempoMedianoAcordoHoras: number | null
  }
  sindico: { direcionados: number; levados: number; aguardandoSindico: number; aguardandoMaisDe5Dias: number }
  criticos: { total: number; porCategoria: { categoria: string; total: number }[] }
  suporte: { abertos: number; naoLidos: number; semRespostaMaisDe48h: number }
  serie: PontoSerie[]                          // 8 meses até o atual (parcial: true)
  funil: { abertos: number; responderam: number; chegaramAProposta: number; acordos: number }  // no período
  atencao: { condominioId: string; nome: string; demo: boolean; motivos: string[] }[]
}
```
Período: de 00:00 de (hoje − N + 1) até agora. Período anterior (`dialogosPeriodoAnterior`, `taxaAcordoPeriodoAnterior`): o mesmo trecho N dias antes, de 00:00 de (hoje − 2N + 1) até agora − N dias, para os dois lados terem o mesmo tempo.
Motivos de atenção (texto pronto para a tela): "Sem diálogos há 30 dias" (condomínio com mais de 30 dias de casa), "Adesão abaixo de 40%", "Acordo abaixo de 50% em 90 dias" (com pelo menos 5 encerrados), "Casos esperando o síndico há mais de 5 dias", "Chamado sem resposta há mais de 48 h".

### Condomínios

```
GET  /api/odrcon/condominios                       → CondominioLinha[]
GET  /api/odrcon/condominios/{id}                  → CondominioPainel
GET  /api/odrcon/condominios/{id}/dados            → CondominioDados
PUT  /api/odrcon/condominios/{id}/dados   { nome, cnpj, endereco, rua, numero, bairro, cidade, estado, cep, telefone, email, responsavel } → CondominioDados
POST /api/odrcon/condominios   { dados: {...mesmos campos}, unidades: GeradorUnidades } → 201 CondominioDados
GET  /api/odrcon/condominios/{id}/predio           → Predio            (mesmo formato do síndico)
GET  /api/odrcon/condominios/{id}/regras           → Documento[]
POST /api/odrcon/condominios/{id}/regras  { tipo, titulo, conteudo, dataVigencia } → 201 Documento
GET  /api/odrcon/condominios/{id}/unidades         → (mesmo formato do síndico)
POST /api/odrcon/condominios/{id}/unidades { nomes, tipo } → 201
```
```ts
interface CondominioLinha {
  id: string; nome: string; cidade: string | null; uf: string | null; demo: boolean; desde: string
  unidades: number; moradores: number; adesao: number | null
  dialogos30d: number; por100Unidades30d: number | null; taxaAcordo90d: number | null
  aguardandoSindico: number; chamadosAbertos: number
  sindicos: { userId: string; nome: string }[]; ultimoAcessoSindico: string | null
  motivosAtencao: string[]
}
interface CondominioPainel {
  linha: CondominioLinha
  serie: PontoSerie[]                                   // 8 meses até o atual (parcial: true)
  estados: Record<Estado, number>                       // casos por situação, todos os tempos
  adesao: { unidades: number; unidadesComMorador: number; moradores: number; moradoresComWhatsapp: number; moradoresQueUsaram: number }
  criticos: { total: number; porCategoria: { categoria: string; total: number }[] }
}
type GeradorUnidades =
  | { modo: 'TORRES'; blocos: string[]; andares: number; unidadesPorAndar: number }   // blocos [] = sem bloco → "101"; com bloco → "A-101"
  | { modo: 'CASAS'; quantidade: number; numeros?: string[] }                          // "Casa 1".."Casa N"; com numeros, "Casa {numeros[i]}"
  // Limites: até 26 blocos, sem nome repetido (até 3 letras ou números cada); de 1 a 300 casas;
  // numeros tem um item por casa (vazio = a posição, 1..N), cada um com até 4 algarismos e uma letra opcional ("12", "12A"), sem repetir.
  | { modo: 'LISTA'; nomes: string[] }
```

### Síndicos

```
GET    /api/odrcon/sindicos?condominioId=                       → SindicoLinha[]
POST   /api/odrcon/sindicos   { nome, email, telefone, condominioId } → 201 { sindico: SindicoLinha; senhaTemporaria: string | null }
PUT    /api/odrcon/sindicos/{userId}   { nome, telefone }        → SindicoLinha
POST   /api/odrcon/sindicos/{userId}/senha                      → { senhaTemporaria: string }
PUT    /api/odrcon/condominios/{id}/sindicos/{userId}           → 204   (vincula; também vira condominios.sindico_id)
DELETE /api/odrcon/condominios/{id}/sindicos/{userId}           → 204
```
```ts
interface SindicoLinha {
  userId: string; nome: string; email: string; telefone: string | null
  condominios: CondominioResumo[]
  ultimoAcesso: string | null            // painel.visitas, área sindico
  pendentes: number; pendenteMaisAntigoDesde: string | null
  chamadosAbertos: number; criadoEm: string
}
```
- Criar síndico: e-mail novo → `auth.users` + `auth.identities` (como o seed de demonstração faz), perfil, papel `sindico`, vínculo; devolve a senha temporária uma única vez (12 caracteres, sem ambíguos). E-mail que já existe → só acrescenta o papel e o vínculo, `senhaTemporaria: null`.

### Suporte (ODRCon)

```
GET   /api/odrcon/chamados?status=&condominioId=        → ChamadoLinha[]     (não lidos primeiro, depois atualizadoEm desc)
GET   /api/odrcon/chamados/{id}                         → ChamadoDetalhe     (marca lido_odrcon_em)
POST  /api/odrcon/chamados/{id}/mensagens  { mensagem } → 201 ChamadoDetalhe (aberto → em_atendimento)
PATCH /api/odrcon/chamados/{id}  { status }             → ChamadoDetalhe     (resolvido grava resolvido_em)
```

## Quem implementa o quê no servidor

- **api-a**: segurança e login, conta, público, diálogos (lista, detalhe, com-você), prédio, moradores, unidades, regras, dados e cadastro de condomínio (inclusive as rotas da ODRCon de dados, prédio, regras e unidades).
- **api-b**: resumo do síndico, visão geral da ODRCon, linhas e painel de condomínio, síndicos, suporte dos dois lados.
