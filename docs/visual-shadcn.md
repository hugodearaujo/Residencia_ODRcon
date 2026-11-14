# Visual com shadcn/ui (branch `visual-shadcn`)

Pedido do Hugo em 13/11/2026: usar o shadcn/ui (e blocos prontos de sites do mesmo tipo) onde couber, mantendo a harmonia do painel, e revisar tudo com o impeccable no fim. O site no ar não muda: o trabalho acontece neste clone (`~/Codigos/odrcon-painel-shadcn`).

Direção: **"Sinalização Predial com acabamento shadcn"**. A identidade continua a mesma (placa azul, luz âmbar, a fachada e a rua de prédios); o acabamento passa a ser o do shadcn, no estilo Vega: cartões brancos sobre o chão, cantos um pouco mais arredondados, sombras suaves, controles e menus do shadcn.

## O que fica

- **Identidade:** placa azul-marinho (`placa`) como moldura; a luz âmbar (`luz`) só como dado (janela acesa, lote, prédio aceso, foco sobre a placa); Archivo para tudo; numerais de unidade condensados (`placa-numero`).
- **Visualizações:** a fachada (síndico) e a rua de prédios (ODRCon) continuam sendo a estrutura do layout "Prédio". O layout "Padrão" continua existindo, com a troca no seletor "Visual".
- **Conteúdo e comportamento:** todo texto, rota, regra de negócio e a privacidade da conversa (`docs/contrato-api.md`). Nada de texto inventado.
- **Acessibilidade conquistada nas auditorias:**
  - contraste AA (texto 4,5:1, limite de controle 3:1, anel de foco com pelo menos 3:1);
  - alvos de 44 px com ponteiro de toque;
  - nada vaza da tela a 320 px nem com a letra do navegador em 32 px;
  - campos com 17 px abaixo de 1024 px, para o iOS não dar zoom;
  - `forced-colors`;
  - leitores de tela: nomes acessíveis, regiões ao vivo e foco devolvido ao fechar;
  - sem pulo de layout ao carregar.
- **API dos nossos componentes:** as páginas continuam importando de `@/components/ui`, com props em português. Por dentro, esses componentes passam a usar o shadcn (`@/components/shadcn/*`).

## O que muda

- **Componentes base** do shadcn em `src/components/shadcn/`. Foram gerados pelo CLI e podem ser ajustados.
  - O `cn` vem do pacote oficial `cn` (`import { cn } from 'cn'`), que junta e resolve conflitos de classes do Tailwind.
  - O `cx` continua para quem só junta classes.
- **Cores semânticas** do shadcn ligadas à paleta, em `src/styles/shadcn.css`:

  | Cor do shadcn | Cor do painel |
  |---|---|
  | `background` | chão |
  | `card`, `popover` | papel (branco) |
  | `primary` | marca |
  | `muted`, `accent` | cinzas suaves |
  | `border` | fio claro |
  | `input` | `fio-controle` (3:1) |
  | `ring` | marca, sempre `ring-ring/70` (nunca `/50`, que fica abaixo de 3:1) |
  | `destructive` | crítico |
  | `sidebar*` | placa |

  - A paleta padrão do Tailwind não existe aqui.
  - Para estados, use os tokens de tom: `acordo`, `pendente`, `sem-acordo`, `critico`, `info` e as versões `-fundo`.
- **Cantos:** `--radius` de 8 px.
  - `rounded-sm` (4 px) e `rounded-md` (6 px) nos controles, como antes.
  - `rounded-lg` (8 px).
  - `rounded-xl` (12 px) nos cartões.
  - Etiquetas em pílula.
- **Elevação:** sombras suaves tingidas de nanquim.
  - `shadow-xs` em controles.
  - `shadow-xs` ou `shadow-sm` em cartões.
  - `shadow-md` ou `shadow-lg` em menus e diálogos.
  - Isso substitui a regra antiga "sem sombra decorativa".
- **Seções viram `Card`** sobre o chão: `CardHeader` com `CardTitle`, `CardDescription` e `CardAction`, depois `CardContent` e `CardFooter`. Cartão dentro de cartão continua proibido.
- **Moldura:**
  - `Sidebar` do shadcn na placa azul, com `variant="inset"`. No computador, `collapsible="icon"` (encolhe para os ícones). No celular, abre num painel lateral.
  - O conteúdo fica em `SidebarInset`, um painel claro arredondado dentro da moldura azul.
  - Cabeçalho do inset: `SidebarTrigger`, título ou condomínio e o seletor "Visual".
  - A conta fica no rodapé da barra, como o `NavUser` do `dashboard-01`.
  - A troca de condomínio fica no topo da barra, como o `TeamSwitcher` do `sidebar-07`.
- **Login:** como o bloco `login-04`.
  - Cartão centrado no chão, com o formulário de um lado e a placa azul com a arte do prédio do outro.
  - No celular, só o formulário, com a marca acima.
- **Indicadores do layout "Padrão":** como os `SectionCards` do `dashboard-01`.
  - Rótulo em `CardDescription` e número grande tabular em `CardTitle`.
  - `Badge` outline com a variação e um ícone em `CardAction`.
  - Rodapé com o contexto.
- **Tabelas:** `Table` do shadcn dentro de cartão ou de um contêiner `rounded-lg` com borda.
  - Cabeçalho em `bg-muted` com texto `muted-foreground`.
  - Linha com hover `bg-muted/50`.
  - Números alinhados à direita e tabulares.
  - No celular, as linhas continuam virando blocos.
- **Etiquetas de estado:** `Badge` outline (fundo papel, borda, texto `foreground`) com o ícone na cor do tom, como o status do `dashboard-01`.
  - Crítico e erro podem manter o fundo do tom.
  - "Novo" usa o `Badge` default (primary).
  - "Demonstração" continua com o frasco e o fio tracejado.
- **Abas e escolhas:**
  - `Tabs` do shadcn: pílula para escolhas curtas, `line` para navegar entre seções.
  - Escolhas segmentadas (Visual, Período, atalhos do gerador) ganham a cara do `TabsList` ou do `ToggleGroup`, mas continuam como radiogroup com setas.
- **Estados da tela:**
  - Vazio: `Empty` do shadcn (`EmptyMedia variant="icon"`).
  - Avisos: `Alert` do shadcn com os tons.
  - Carregando: `Skeleton` do shadcn.
- **Sobreposições:** `Dialog`, `Sheet`, `DropdownMenu`, `Popover` e `Tooltip` do shadcn, com véu `placa/30` e blur leve.

## Regras do clone

- Trabalhe só em `~/Codigos/odrcon-painel-shadcn` (branch `visual-shadcn`). `~/Codigos/odrcon-painel` é o que está no ar: não toque.
- Nunca rode `scripts/subir.sh` (ele recusa fora da `main`), `docker compose`, `docker build` ou `docker run`, e não mexa em containers.
- Servidores do clone, já rodando:
  - front em http://127.0.0.1:5181, com recarga automática;
  - API na 8093, ligada ao banco `painel_clone`, uma cópia. Pode entrar e salvar à vontade: nada chega ao banco do site no ar.
  - Nunca use a 5173 (outro projeto do Hugo), a 8091 (o site no ar) nem a 8080.
- Contas (senha `Teste@12345`):
  - `equipe@odrcon.local` (ODRCon);
  - `sindico.coqueiral@demo.odrcon.local`;
  - `sindico.mirante@demo.odrcon.local`;
  - `sindico.profissional@demo.odrcon.local` (dois condomínios).
  - Nunca use `sindico@teste.local`.
- **Commits:** não faça (quem orquestra faz).
- **Dependências e componentes novos:**
  - Não acrescente dependência sem necessidade.
  - Se faltar um componente do shadcn, rode `npx shadcn@latest add <nome> -y` dentro de `web/` e confira com `git status` que nada fora de `components/shadcn` mudou.
  - O macOS não diferencia maiúsculas: o CLI nunca pode escrever em `components/ui`.

## Impeccable

- Antes de editar a interface, leia `.claude/skills/impeccable/reference/craft-floor.md`.
- O `DESIGN.md` é a referência da identidade. Onde este documento diverge dele (sombras, cantos, cartões, etiquetas, moldura, login), vale este documento.
- Verifique olhando, não supondo:
  - capturas a 1440 e a 390 px (`node scripts/capturar.mjs --base http://127.0.0.1:5181 ...`, de dentro de `web/`);
  - teclado e foco;
  - 320 px e letra grande sempre que mexer em layout.

## Pendente de aprovação do Hugo

A revisão do impeccable (crítica, auditorias e revisor final) trouxe mudanças que vão além do acabamento visual. Elas estão no clone, mas dependem da sua aprovação antes de irem para o ar. Qualquer uma pode ser revertida sem afetar o resto.

**Atenção da ODRCon** (visão geral, nos dois layouts, e tabela de condomínios):

- **Níveis em "Precisam de atenção":** a lista agrupa por urgência.
  - "Agir agora": o que a ODRCon precisa fazer, como chamado sem resposta há mais de 48 h e os casos críticos.
  - "Acompanhar": o que depende do síndico, como casos parados há mais de 5 dias e acordo abaixo de 50%.
  - "Crescimento": adesão abaixo de 40% e sem diálogos há 30 dias.
  - Cada grupo tem um subtítulo novo ("O que a ODRCon precisa fazer.", "O que depende do síndico." e "Adesão e uso da SophIA no condomínio."), e o cartão ganhou uma frase-resumo nova ("1 caso crítico e 3 condomínios para agir agora; …").
  - A regra das bandeiras continua a de antes: todo motivo levanta a bandeira, na rua e na lista. Os níveis só ordenam e agrupam.
- **Casos críticos em destaque:**
  - no topo de "Agir agora", com link para o cartão "Casos críticos" (escudo vermelho);
  - no Padrão, esse cartão sobe para o topo da coluna quando há caso;
  - no Prédio, ele fica embaixo de "Em números".
- **Filtros da lista de condomínios:**
  - a caixa "Só os que precisam de atenção", o "Ordenar por" e o "Maior primeiro" viraram a escolha "Atenção" (Todos, Agir agora, Acompanhar, Crescimento), guardada na URL;
  - o "Ordenar por" só aparece quando a tabela vira blocos;
  - a ordem padrão é "Nível de atenção".

**Números com poucos casos** (as duas áreas):

- Abaixo de 5 diálogos encerrados, a taxa de acordo deixa de mostrar a variação contra o período anterior e mostra a contagem.
  - Exemplo: "2 de 2 encerrados com acordo · poucos casos para comparar", no lugar de "+13 p.p. · melhora".
  - Na tabela da ODRCon, "— · poucos casos".
- O `Indicador` ganhou `amostra` e `amostraMinima`.

**Textos novos ou trocados:**

- Notas novas:
  - "A taxa de acordo conta os diálogos encerrados no mês."
  - "“Parados” conta do último movimento do caso."
  - "Acordos na primeira rodada não passam pela proposta…"
  - "Percentuais sobre os N diálogos abertos no período."
- Na área do síndico, "p.p." virou "pontos" e "(mediana)" virou "Metade dos acordos saiu em até…".
- Quem é síndico de mais de um condomínio vê nos vazios de "Com você" a linha "Em <condomínio>: N casos, o mais antigo há D dias. Abrir lá".

**Decisões de produto em aberto:**

- **Papel da luz na fachada.** Hoje o âmbar marca "unidade com morador cadastrado" (adesão). O que pede o síndico ganhou uma ficha branca de canto dobrado. A crítica sugere inverter: a luz passaria a marcar o que pede ação, e a adesão viraria um tom discreto da placa.
- **Taxa de acordo por condomínio.** A API não devolve quantos diálogos cada condomínio encerrou em 90 dias, então uma taxa como 100% com 2 a 5 casos não é detectada. Proposta: acrescentar `encerrados90d` e `acordos90d` à `CondominioLinha`, que o `CarteiraService` já calcula.
