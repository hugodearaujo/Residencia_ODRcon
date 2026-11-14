---
name: Painel ODRCon
description: Painel de gestão das mediações da SophIA para síndicos e para a equipe ODRCon, no mundo da sinalização predial, com o acabamento do shadcn/ui.
colors:
  placa: "#0b2e57"
  placa-2: "#123b6b"
  placa-fio: "#24507f"
  gravado: "#f1f5f9"
  gravado-2: "#b8c6d6"
  marca: "#0a4a8f"
  marca-forte: "#083c75"
  marca-fundo: "#e1eaf4"
  luz: "#f2b84b"
  luz-suave: "#f8d58c"
  janela-apagada: "#1b416e"
  acordo: "#1e6b45"
  acordo-fundo: "#e3f1e8"
  pendente: "#8a5a00"
  pendente-fundo: "#fbefd5"
  sem-acordo: "#8e3b22"
  sem-acordo-fundo: "#f6e3dc"
  critico: "#a61b1b"
  critico-fundo: "#fbe4e2"
  info: "#1d5c99"
  info-fundo: "#e3edf7"
  chao: "#eef0ee"
  papel: "#ffffff"
  superficie-2: "#e6e9e7"
  muted: "#f1f3f2"
  accent: "#e9eeec"
  trilho: "rgb(19 32 45 / 0.06)"
  realce: "rgb(19 32 45 / 0.05)"
  border: "#d9dedc"
  fio-controle: "#7b8682"
  tinta: "#13202d"
  tinta-2: "#45525f"
  tinta-3: "#66717c"
  veu: "rgb(11 46 87 / 0.3)"
typography:
  headline:
    fontFamily: "'Archivo Variable', 'Archivo', ui-sans-serif, system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif"
    fontSize: "1.875rem"
    fontWeight: 600
    lineHeight: "2.25rem"
    letterSpacing: "-0.015em"
  headline-sm:
    fontFamily: "'Archivo Variable', 'Archivo', ui-sans-serif, system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif"
    fontSize: "1.5rem"
    fontWeight: 600
    lineHeight: "2rem"
    letterSpacing: "-0.015em"
  title:
    fontFamily: "'Archivo Variable', 'Archivo', ui-sans-serif, system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif"
    fontSize: "1.25rem"
    fontWeight: 600
    lineHeight: "1.75rem"
  title-sm:
    fontFamily: "'Archivo Variable', 'Archivo', ui-sans-serif, system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif"
    fontSize: "1.0625rem"
    fontWeight: 600
    lineHeight: "1.5rem"
  indicador:
    fontFamily: "'Archivo Variable', 'Archivo', ui-sans-serif, system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif"
    fontSize: "1.875rem"
    fontWeight: 600
    lineHeight: "2.25rem"
    letterSpacing: "-0.01em"
    fontFeature: "'tnum' 1"
  body:
    fontFamily: "'Archivo Variable', 'Archivo', ui-sans-serif, system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif"
    fontSize: "0.9375rem"
    fontWeight: 400
    lineHeight: "1.5rem"
  body-documento:
    fontFamily: "'Archivo Variable', 'Archivo', ui-sans-serif, system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif"
    fontSize: "0.9375rem"
    fontWeight: 400
    lineHeight: "1.75rem"
  body-sm:
    fontFamily: "'Archivo Variable', 'Archivo', ui-sans-serif, system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif"
    fontSize: "0.875rem"
    fontWeight: 400
    lineHeight: "1.25rem"
  label-md:
    fontFamily: "'Archivo Variable', 'Archivo', ui-sans-serif, system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif"
    fontSize: "0.9375rem"
    fontWeight: 500
    lineHeight: "1.5rem"
  label:
    fontFamily: "'Archivo Variable', 'Archivo', ui-sans-serif, system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif"
    fontSize: "0.875rem"
    fontWeight: 500
    lineHeight: "1.25rem"
  label-sm:
    fontFamily: "'Archivo Variable', 'Archivo', ui-sans-serif, system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif"
    fontSize: "0.8125rem"
    fontWeight: 500
    lineHeight: "1.125rem"
  caption:
    fontFamily: "'Archivo Variable', 'Archivo', ui-sans-serif, system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif"
    fontSize: "0.8125rem"
    fontWeight: 400
    lineHeight: "1.125rem"
  numeral-placa:
    fontFamily: "'Archivo Variable', 'Archivo', ui-sans-serif, system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif"
    fontSize: "0.9375rem"
    fontWeight: 600
    lineHeight: "1.5rem"
    letterSpacing: "0.01em"
    fontFeature: "'tnum' 1"
    fontVariation: "'wdth' 75"
  sinalizacao:
    fontFamily: "'Archivo Variable', 'Archivo', ui-sans-serif, system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif"
    fontSize: "0.75rem"
    fontWeight: 600
    lineHeight: "1rem"
    letterSpacing: "0.08em"
    fontVariation: "'wdth' 75"
rounded:
  xs: "2px"
  sm: "4px"
  md: "6px"
  lg: "8px"
  xl: "12px"
  etiqueta: "0.6875rem"
  full: "9999px"
spacing:
  "1": "4px"
  "2": "8px"
  "3": "12px"
  "4": "16px"
  "5": "20px"
  "6": "24px"
  "8": "32px"
  "10": "40px"
  "12": "48px"
components:
  button-primario:
    backgroundColor: "{colors.marca}"
    textColor: "{colors.papel}"
    typography: "{typography.label-md}"
    rounded: "{rounded.md}"
    padding: "4px 12px"
    height: "36px"
  button-primario-hover:
    backgroundColor: "{colors.marca-forte}"
  button-secundario:
    backgroundColor: "{colors.papel}"
    textColor: "{colors.tinta}"
    typography: "{typography.label-md}"
    rounded: "{rounded.md}"
    padding: "4px 12px"
    height: "36px"
  button-secundario-hover:
    backgroundColor: "{colors.muted}"
  button-discreto:
    textColor: "{colors.marca}"
    typography: "{typography.label-md}"
    rounded: "{rounded.md}"
    padding: "4px 12px"
    height: "36px"
  button-discreto-hover:
    backgroundColor: "{colors.realce}"
  button-perigo:
    backgroundColor: "{colors.critico}"
    textColor: "{colors.papel}"
    typography: "{typography.label-md}"
    rounded: "{rounded.md}"
    padding: "4px 12px"
    height: "36px"
  button-placa:
    textColor: "{colors.gravado}"
    typography: "{typography.label-md}"
    rounded: "{rounded.md}"
    padding: "4px 12px"
    height: "36px"
  button-placa-hover:
    backgroundColor: "{colors.placa-2}"
  button-sm:
    typography: "{typography.label}"
    padding: "4px 10px"
    height: "32px"
  icon-button:
    textColor: "{colors.tinta-2}"
    rounded: "{rounded.md}"
    size: "36px"
  input:
    backgroundColor: "{colors.papel}"
    textColor: "{colors.tinta}"
    typography: "{typography.body}"
    rounded: "{rounded.md}"
    padding: "4px 10px"
    height: "36px"
  input-somente-leitura:
    backgroundColor: "{colors.muted}"
    textColor: "{colors.tinta-2}"
  badge-estado:
    backgroundColor: "{colors.papel}"
    textColor: "{colors.tinta}"
    typography: "{typography.label-sm}"
    rounded: "{rounded.etiqueta}"
    padding: "1px 8px"
  badge-critico:
    backgroundColor: "{colors.critico-fundo}"
    textColor: "{colors.critico}"
    typography: "{typography.label-sm}"
    rounded: "{rounded.etiqueta}"
    padding: "1px 8px"
  badge-neutro:
    backgroundColor: "{colors.superficie-2}"
    textColor: "{colors.tinta}"
    typography: "{typography.label-sm}"
    rounded: "{rounded.etiqueta}"
    padding: "1px 8px"
  badge-novo:
    backgroundColor: "{colors.marca}"
    textColor: "{colors.papel}"
    typography: "{typography.label-sm}"
    rounded: "{rounded.etiqueta}"
    padding: "1px 8px"
  contador:
    backgroundColor: "{colors.placa}"
    textColor: "{colors.gravado}"
    rounded: "{rounded.full}"
    padding: "0 6px"
    height: "20px"
  contador-sobre-placa:
    backgroundColor: "{colors.gravado}"
    textColor: "{colors.placa}"
  barra-lateral:
    backgroundColor: "{colors.placa}"
    textColor: "{colors.gravado-2}"
    width: "256px"
  nav-item:
    textColor: "{colors.gravado-2}"
    typography: "{typography.body}"
    rounded: "{rounded.md}"
    padding: "0 12px"
    height: "40px"
  nav-item-hover:
    backgroundColor: "{colors.placa-2}"
    textColor: "{colors.gravado}"
  nav-item-ativo:
    backgroundColor: "{colors.gravado}"
    textColor: "{colors.placa}"
  painel-inset:
    backgroundColor: "{colors.chao}"
    textColor: "{colors.tinta}"
    rounded: "{rounded.xl}"
  cabecalho-painel:
    backgroundColor: "{colors.chao}"
    textColor: "{colors.tinta}"
    height: "56px"
  cartao:
    backgroundColor: "{colors.papel}"
    textColor: "{colors.tinta}"
    rounded: "{rounded.xl}"
    padding: "24px"
  tabela-cabecalho:
    backgroundColor: "{colors.muted}"
    textColor: "{colors.tinta-2}"
    typography: "{typography.label}"
    padding: "0 16px"
    height: "44px"
  segmento-trilho:
    backgroundColor: "{colors.trilho}"
    rounded: "{rounded.lg}"
    padding: "2px"
  segmento-ativo:
    backgroundColor: "{colors.papel}"
    textColor: "{colors.tinta}"
    typography: "{typography.label}"
    rounded: "{rounded.md}"
  placa-unidade:
    textColor: "{colors.tinta}"
    typography: "{typography.numeral-placa}"
    rounded: "{rounded.xs}"
    padding: "0 6px"
  placa-sindico:
    backgroundColor: "{colors.placa}"
    textColor: "{colors.gravado}"
    rounded: "{rounded.xs}"
    padding: "0 6px"
  janela-acesa:
    backgroundColor: "{colors.luz}"
    rounded: "{rounded.xs}"
  janela-apagada:
    backgroundColor: "{colors.janela-apagada}"
    rounded: "{rounded.xs}"
  janela-desativada:
    backgroundColor: "{colors.placa-2}"
    rounded: "{rounded.xs}"
  ficha-com-voce:
    backgroundColor: "{colors.gravado}"
    textColor: "{colors.placa}"
    rounded: "{rounded.xs}"
  predio-rua:
    backgroundColor: "{colors.placa}"
    textColor: "{colors.tinta}"
  callout-info:
    backgroundColor: "{colors.info-fundo}"
    textColor: "{colors.tinta}"
    typography: "{typography.body-sm}"
    rounded: "{rounded.lg}"
    padding: "12px 16px"
  tooltip:
    backgroundColor: "{colors.tinta}"
    textColor: "{colors.chao}"
    typography: "{typography.body-sm}"
    rounded: "{rounded.md}"
    padding: "6px 12px"
  dica-dados:
    backgroundColor: "{colors.papel}"
    textColor: "{colors.tinta}"
    typography: "{typography.caption}"
    rounded: "{rounded.lg}"
    padding: "7px 10px 8px"
  menu:
    backgroundColor: "{colors.papel}"
    textColor: "{colors.tinta}"
    rounded: "{rounded.md}"
    padding: "4px"
  menu-item-destaque:
    backgroundColor: "{colors.accent}"
    textColor: "{colors.tinta}"
  dialogo:
    backgroundColor: "{colors.papel}"
    textColor: "{colors.tinta}"
    rounded: "{rounded.xl}"
    width: "512px"
  toast:
    backgroundColor: "{colors.papel}"
    textColor: "{colors.tinta}"
    typography: "{typography.body}"
    rounded: "{rounded.lg}"
    padding: "14px 10px 14px 16px"
---

# Design System: Painel ODRCon

## Overview

**Creative North Star: "Sinalização Predial"**

O condomínio é um prédio, não uma planilha. O painel se veste com a sinalização de um edifício residencial: a placa de acrílico azul-marinho da ODRCon (`placa`) é a moldura (a barra lateral, o painel de navegação do celular, a metade do cartão do login), o corpo da fachada e os prédios da rua, sempre com o texto gravado em branco (`gravado`); os números de unidade são Archivo em largura condensada, como a placa da porta; o chão é concreto claro e frio (`chao`). Só uma cor acende, a luz âmbar de janela (`luz`), e ela é dado, não enfeite: unidade com morador cadastrado. O acabamento é o do shadcn/ui no estilo Vega, ligado aos tokens do painel ("Sinalização Predial com acabamento shadcn"): o conteúdo mora num painel claro arredondado dentro da moldura azul, cada região da página é um cartão de papel branco sobre o chão, os cantos são suaves e as sombras, baixas e tingidas de nanquim.

É um painel de operação para síndicos de idade variada e para a equipe da ODRCon, no computador e no celular: denso o bastante para ler o prédio inteiro de uma vez, calmo o bastante para ser óbvio na primeira visita. Há dois layouts, escolhidos no seletor "Visual" do cabeçalho das páginas que ele muda. "Prédio" (o padrão inicial) faz da fachada do próprio prédio a primeira tela do síndico, unidade por unidade, com o que exige ação marcado nela, e mostra a carteira da ODRCon como uma rua de prédios. "Padrão" é o painel administrativo clássico, com indicadores em cartões e gráficos, mantido por pedido explícito do Hugo. A troca muda só a visão geral das duas áreas e o topo do detalhe do condomínio na ODRCon; listas, detalhes e formulários são os mesmos nos dois.

Os estados são sóbrios e nunca dependem só da cor: verde-conta para acordo, âmbar-terra para o que espera, ferrugem para sem acordo, azul de aviso para a proposta da SophIA e vermelho só para crítico e erro, cada um com palavra e ícone. O movimento autoral é um só: a janela acende em 200 ms quando os dados chegam ou a seleção muda, e logo depois acende a ficha do que está com o síndico. A privacidade da conversa entre vizinhos também é uma regra visual: a tela mostra situação, datas, aceites e o termo de acordo, nunca o que foi dito.

**Key Characteristics:**
- Placa azul-marinho com texto gravado como material da moldura: barra lateral inset (e o painel do celular), fachada, rua de prédios, metade do cartão do login.
- Uma única cor acesa, a luz âmbar de janela, reservada a dados.
- Archivo variável para tudo; numerais de unidade condensados a 75% de largura e tabulares, como placa de porta.
- Acabamento shadcn (Vega) ligado aos tokens: cartões de papel branco sobre o chão de concreto, fio claro de 1px, cantos de 6px a 12px e sombras suaves tingidas de nanquim.
- Fachada e rua de prédios como visualizações de dados, com marcas por forma (anel, ficha de canto dobrado, bandeira, tijolo, hachura).
- Etiquetas de estado em pílula outline: o rótulo do contrato em nanquim e o ícone no tom; só o crítico guarda o fundo do tom.
- Dois layouts, "Prédio" (padrão) e "Padrão", trocados por um seletor segmentado no cabeçalho da página.
- Alvos de 44 px com ponteiro de toque (36 px nos controles com mouse) e andares da fachada com passo de 44 px no toque.

## Colors

Uma placa azul-marinho, um chão de concreto frio com cartões de papel branco e uma única luz âmbar; os estados vêm em tons de mata, terra e ferrugem, cada um com seu fundo claro. Os nomes semânticos do shadcn (`background`, `card`, `popover`, `primary`, `secondary`, `muted`, `accent`, `border`, `input`, `ring`, `destructive`, `sidebar-*`) só apontam para estes tokens (`styles/shadcn.css`); nenhuma cor nasce fora do `styles/tokens.css`. Só tema claro, de propósito: `color-scheme: light` no `html`, e a variante `dark` só valeria dentro de `.dark`, que o painel nunca usa.

### Primary

A placa de acrílico: a cor institucional da ODRCon trabalhada como material de sinalização, não como ênfase.

- **Azul-Placa** (`placa`): a barra lateral (o `sidebar` do shadcn) e o painel de navegação do celular, a metade do cartão do login, o corpo dos blocos da fachada, a planta de lotes e os prédios da rua. Também a placa "Síndico" nas listas, o contador e o avatar de iniciais sobre fundo claro, e o véu sob diálogos e painéis.
- **Placa Realçada** (`placa-2`): hover e item pressionado sobre a placa (`sidebar-accent`), o quadradinho da troca de condomínio, a cornija dos blocos, a plaqueta com o nome do bloco e o corpo da unidade desativada.
- **Fio de Placa** (`placa-fio`): fios de 1px sobre a placa (`sidebar-border`: sob a marca, na borda do painel do celular, sobre a linha dos finais, nas juntas dos lotes, em volta da plaqueta) e a borda dos botões sobre a placa.
- **Branco Gravado** (`gravado`): texto forte sobre a placa (`sidebar-primary`). O item atual da navegação vira uma placa branca com texto azul; o contador e o avatar sobre a placa também. Na fachada, é a ficha "com você", as cantoneiras da unidade selecionada e o anel sobre a janela apagada.
- **Gravado Fosco** (`gravado-2`): texto secundário sobre a placa (`sidebar-foreground`): itens inativos, e-mail e cidade na barra, a frase do login, números de andar e finais, a aba dobrada da ficha.

### Secondary

- **Azul ODR de Ação** (`marca`): o `primary` e o `ring` do shadcn: botão primário, etiqueta "Novo", links (sublinhado a 60% que fecha no hover), indicador da aba ativa, caixa marcada, fio e anel de foco dos controles, o degradê dos cartões de indicador (5% subindo do pé), a série "Abertos" e as etapas dos gráficos, a última barra do histórico de um indicador.
- **Azul ODR Pressionado** (`marca-forte`): hover e pressão do botão primário.
- **Azul Seleção** (`marca-fundo`): seleção suave: linha nova de tabela (a 45%, 60% no hover), unidade escolhida entre as "outras unidades" (com fio `marca`), superfície do tom marca na linha do tempo.

### Tertiary

A luz. É a única cor acesa do sistema e só existe como dado.

- **Luz de Janela** (`luz`): janela, lote ou casa acesa (unidade com morador cadastrado); janelas acesas do prédio da rua na fração da adesão; plaquinhas do andar e do final da unidade selecionada; anel de foco sobre a placa; seleção de texto sobre a placa; janelas do símbolo da marca e da arte do login.
- **Luz Coada** (`luz-suave`): seleção de texto sobre fundo claro e a bandeirola da arte do login.
- **Janela Apagada** (`janela-apagada`): unidade sem morador cadastrado, com moldura interna de 1px; janelas apagadas e porta dos prédios da rua; o fundo de onde as janelas e as fichas acendem.

### Estados

Na etiqueta, o tom fica no ícone (ou num ponto) sobre o papel, com o rótulo em nanquim; no aviso em linha e nos nós da linha do tempo, o fundo claro do tom com o fio no tom a 30%. Todos os tons passam de 5:1 sobre o papel e sobre o próprio fundo, e todos vêm com rótulo e ícone.

- **Verde-Conta / Verde-Conta Claro** (`acordo` / `acordo-fundo`): Acordo, Aceitou, chamado Resolvido, toast e aviso de sucesso, variação boa de um indicador e a série "Acordos" dos gráficos.
- **Âmbar-Terra / Âmbar-Terra Claro** (`pendente` / `pendente-fundo`): Aguardando resposta, Resposta em avaliação, chamado Aberto, Ainda não respondeu, Levado ao síndico; "esperando há N dias" a partir de 5 dias (em negrito); chamado sem resposta (ampulheta e, com 48 h ou mais, o octógono); a bandeira e os motivos de atenção da ODRCon; aviso de cuidado.
- **Ferrugem / Ferrugem Clara** (`sem-acordo` / `sem-acordo-fundo`): Sem acordo, Recusou, Convite recusado, variação ruim de um indicador e a série "Sem acordo".
- **Vermelho Crítico / Vermelho Crítico Claro** (`critico` / `critico-fundo`): o `destructive` do shadcn: Encerrado pela SophIA (caso crítico, com escudo), o escudo dos casos críticos, erro de campo, aviso e toast de erro, botão e item de menu destrutivos.
- **Azul Aviso / Azul Aviso Claro** (`info` / `info-fundo`): Proposta da SophIA, chamado Em atendimento, avisos e toasts informativos (inclusive o de privacidade).

### Neutral

- **Concreto Claro** (`chao`): o chão de toda página (`background`), o painel inset e o cabeçalho preso dele, o fundo do login; o texto da dica de botão.
- **Papel** (`papel`): cartões, menus, popovers, diálogos, toasts e a dica de dados (`card`, `popover`); fundo dos campos, do botão secundário, da etiqueta outline e da opção escolhida de um seletor segmentado; texto dos botões primário e de perigo (`primary-foreground`).
- **Cimento Liso** (`superficie-2`): o `secondary` do shadcn: a etiqueta neutra (origem do caso, categoria).
- **Camada Suave** (`muted`): camada suave sobre o papel: cabeçalho de tabela, hover de linha (a 50%) e do botão secundário, campo somente leitura, faixa do gráfico sob a dica, fundo da placa de unidade (a 50%).
- **Destaque de Item** (`accent`): o item de menu destacado (mouse e teclado) e o hover do botão de ordenar no cabeçalho da tabela.
- **Fio Claro** (`border`): a borda padrão de todo elemento: o anel de 1px dos cartões, menus e diálogos, o contêiner de tabela, as linhas de tabela, separadores, o fio do cabeçalho de página e do cabeçalho do painel, o aviso, o estado vazio (tracejado), a linha do tempo e a grade dos gráficos. Com 1,4:1 no papel, nunca é o único limite de um controle.
- **Cinza Esquadria** (`fio-controle`): o `input` do shadcn: borda de campos, caixas e botões secundários (3,8:1 no papel, 3,3:1 no chão); o fio da placa de unidade (a 60%), a linha de 2px da rua, a base dos gráficos (misturado ao fio claro), o fio pontilhado entre rótulo e valor, as barrinhas passadas do histórico.
- **Trilho** (`trilho`, nanquim a 6%): trilho das abas em pílula e do seletor segmentado, fundo do ícone do estado vazio, esqueleto de carregamento. Translúcido para valer igual no chão e no papel.
- **Realce** (`realce`, nanquim a 5%): hover do botão discreto e do botão de ícone, no chão ou no papel.
- **Nanquim** (`tinta`): texto principal (`foreground`) e fundo da dica de botão.
- **Grafite** (`tinta-2`): texto secundário (`muted-foreground`): descrições, rótulos, cabeçalhos de tabela, eixos, placeholder.
- **Grafite Claro** (`tinta-3`): só texto grande ou em negrito e marcas sem texto: o fio da opção escolhida do segmentado e da aba em pílula ativa, o contorno tracejado da etiqueta de demonstração e do frasco na rua de prédios.
- **Véu de Placa** (`veu`, a placa a 30% com desfoque leve): sob diálogos, confirmações e painéis laterais.

### Contraste

Pares conferidos com a fórmula do WCAG 2 sobre os valores dos tokens:

- `tinta` sobre `papel` 16,5:1 e sobre `chao` 14,4:1; `tinta-2` sobre `papel` 8,0:1, sobre `muted` 7,2:1, sobre `accent` 6,8:1 e sobre `chao` 7,0:1.
- `tinta-3` sobre `papel` 5,0:1 e sobre `chao` 4,35:1 (abaixo de 4,5:1: só texto grande, negrito ou marca); contra o trilho, 3,9:1 no chão e 4,4:1 no papel.
- `fio-controle` sobre `papel` 3,8:1 e sobre `chao` 3,3:1 (limite de controle); `border` sobre `papel` 1,4:1 (só separa regiões).
- `papel` sobre `marca` 8,8:1 (botão primário) e sobre `critico` 7,5:1 (botão de perigo); `marca` sobre `papel` 8,8:1.
- Tons sobre `papel`: `acordo` 6,5:1, `pendente` 5,9:1, `sem-acordo` 7,5:1, `info` 6,9:1; `critico` sobre `critico-fundo` 6,2:1.
- `gravado` sobre `placa` 12,4:1; `gravado-2` sobre `placa` 7,8:1; `luz` contra `placa` 7,6:1 (janela acesa e foco sobre a placa).
- O anel de foco do shadcn fica sempre a 70% (`ring-ring/70`): a 50% ele cai abaixo de 3:1.

### Named Rules

**A Regra da Luz Única.** `luz` é a única cor acesa e só aparece como luz: janela, lote ou prédio aceso, plaquinha do andar e do final selecionados, foco sobre a placa, seleção de texto (`luz-suave` no claro), o símbolo da marca e a arte do login. Nunca em botão, link, etiqueta de estado ou destaque decorativo.

**A Regra da Placa.** O azul-placa é material, não ênfase: a barra lateral e o painel do celular, a fachada, a rua, a metade do login, a placa do síndico, o contador e o véu. O que fica sobre ele é gravado (`gravado`, `gravado-2`) e o foco ali é âmbar (`.sobre-placa` troca `--anel` para `luz`; o botão de placa usa o anel `luz` a 70%).

**A Regra do Vermelho Raro.** `critico` só para caso crítico, erro e ação destrutiva. O que espera, mesmo urgente, é âmbar-terra (`pendente`): o chamado sem resposta há 48 h ou mais ganha o octógono, a forma de "pare", no âmbar-terra, nunca o vermelho. O que terminou mal é ferrugem (`sem-acordo`).

**A Regra da Paleta Fechada.** A paleta padrão do Tailwind foi removida (`--color-*: initial`): só existem os tokens e os nomes semânticos do shadcn que apontam para eles; os gráficos derivam suas marcas dos tokens com `oklch(from …)` e `color-mix`.

## Typography

**Display Font:** Archivo Variable, hospedada no próprio app (`@fontsource-variable/archivo`, com o eixo de largura), com ui-sans-serif, system-ui, -apple-system, Segoe UI e Roboto como reserva.
**Body Font:** a mesma Archivo Variable.
**Label/Mono Font:** não há fonte mono; numerais de unidade e sinalização usam a própria Archivo a 75% de largura (`placa-numero`).

**Character:** Uma grotesca de placa de edifício, firme e sem afetação. O eixo de largura faz o papel que uma segunda família faria: largura normal para ler, largura condensada para os números de porta e as plaquetas de bloco.

### Hierarchy

- **Headline** (600, 1.5rem/2rem no celular e 1.875rem/2.25rem a partir de 1024 px, −0,015em): o título da página (h1 do cabeçalho de página). No login, o "Entrar" fica em 1.5rem e o nome da área na placa segue a mesma escala, os dois a −0,01em.
- **Title** (600, 1.25rem/1.75rem): título de diálogo, de painel lateral e de documento.
- **Title-sm** (600, 1.0625rem/1.5rem): título de cartão (h2 de uma seção; h3 cai para 0.9375rem), nome do condomínio no cabeçalho do painel a partir de 1024 px, título de estado vazio, valor dos pares pontilhados.
- **Indicador** (600, 1.875rem/2.25rem, −0,01em, algarismos tabulares): o número grande do cartão de indicador do layout "Padrão"; com o cartão abaixo de 15.5rem cai para 1.5rem/2rem; sem cartão (dentro de outro cartão) é 1.625rem/2rem; na variante em linha, 1.0625rem.
- **Body** (400, 0.9375rem/1.5rem): texto corrido, tabelas, navegação, itens de menu, conteúdo dos cartões. Descrições de cabeçalho de página ficam em até 58ch. Data e hora ("06/11/2026 às 14:03") nunca quebram entre as partes.
- **Body-documento** (400, 0.9375rem/1.75rem, até 58ch, hifenização automática): termo de acordo, termo de aceite, regimento.
- **Body-sm** (400, 0.875rem/1.25rem): descrição sob o título do cartão, ajuda de campo, mensagem de erro, aviso em linha, dica de botão, descrição de toast.
- **Label-md** (500, 0.9375rem/1.5rem): botões, rótulos de campo, abas em linha, título de toast.
- **Label** (500, 0.875rem/1.25rem): botões pequenos, opções do seletor segmentado, abas em pílula, cabeçalho de tabela.
- **Label-sm** (500, 0.8125rem/1.125rem): etiquetas de estado, de demonstração e a pílula de variação do indicador; o contador usa o mesmo tamanho em 600.
- **Caption** (400, 0.8125rem/1.125rem): legendas da fachada, da rua e dos gráficos, notas de gráfico, texto da dica de dados.
- **Numeral-placa** (600, largura 75%, algarismos tabulares, +0,01em): número de unidade nas placas de porta (0.875rem, 0.9375rem ou 1.5rem), números de andar (0.75rem) e finais (0.6875rem) na fachada, título da dica de uma unidade.
- **Sinalização** (600, 0.75rem/1rem, largura 75%, +0,08em, caixa alta): a plaqueta "BLOCO A" no topo de cada torre.

O corpo é 15px sobre a raiz de 100%. Abaixo de 1024 px, campos de texto sobem para 17px para o iOS não dar zoom. Títulos usam `text-wrap: balance`, parágrafos `pretty`; tabelas, datas e valores usam algarismos tabulares. O texto dos gráficos é em rem e acompanha o tamanho de letra do navegador.

### Named Rules

**A Regra da Placa de Porta.** Todo número de unidade, andar e final é Archivo a 75% de largura, peso 600, algarismos tabulares, numa plaquinha clara com fio de 1px ou gravado na placa; a largura condensada é exclusiva de numerais e sinalização, nunca de frase, título ou botão.

**A Regra da Família Única.** Archivo para tudo: a hierarquia vem de tamanho, peso e largura, nunca de uma segunda família.

## Layout

**Moldura.** A `Sidebar` do shadcn na variante inset, na placa. A partir de 1024 px, a barra lateral tem 16rem, fica fixa na altura da tela e recolhe aos ícones (3.5rem com mouse, 3.75rem no toque) pelo botão do cabeçalho, pelo atalho Ctrl+B ou ⌘B ou por um clique na borda; a escolha fica guardada no navegador, e uma cortina na cor da placa encolhe em 200 ms para dar o movimento sem animar a largura. O conteúdo mora num painel claro (o chão) com cantos de 12px e sombra sm, a 8px da moldura azul. No topo da barra ficam a marca e o nome da área (56px, com o fio `placa-fio` continuando o fio do cabeçalho do painel) e, para o síndico, a troca de condomínio, como o `TeamSwitcher` do `sidebar-07`; no pé, a conta, como o `NavUser` do `dashboard-01`.

**Cabeçalho do painel.** 56px, preso no topo, no chão com fio claro embaixo: o botão da barra, um fio vertical e o condomínio (nome, cidade e etiqueta de demonstração quando cabem) ou o nome da área, com a frase dela a partir de 1280 px. No computador ele leva junto a faixa de 8px da placa acima dele, com os cantos de cima arredondados, para o painel continuar com cara de painel ao rolar. O seletor "Visual" não mora aqui: fica no cabeçalho das páginas que ele muda.

**Conteúdo.** No máximo 90rem, com margens de 16px no celular, 24px a partir de 640 px e 32px a partir de 1024 px, e 24px em cima e embaixo (32px a partir de 1024 px). Abaixo de 1024 px o mesmo cabeçalho ocupa a largura toda e a navegação abre num painel lateral na placa.

**Página.** Cabeçalho de página (o "voltar" discreto acima do título nos detalhes, título, descrição até 58ch, ações à direita e, no celular, abaixo; fio embaixo com 20px de folga e 24px a 32px até o conteúdo), depois cartões no chão: 16px entre eles no celular e 24px a partir de 768 px; indicadores lado a lado com 16px. Dentro do cartão, a folga é de 16px no celular e 24px a partir de 640 px. O ritmo segue os passos de 4px do Tailwind; meios passos (2px, 6px, 10px) só dentro de componentes.

**Layout "Prédio" (padrão).** Síndico: a partir de 1024 px, duas colunas (`minmax(0, 3fr)` e `minmax(19rem, 2fr)`), o cartão "O prédio" com a fachada à esquerda e, à direita, "Com você agora" (placa da unidade, morador, origem e há quanto tempo espera, com seta) e o mês em números (seletor de mês e pares rótulo · · · valor); abaixo, "Diálogos recentes" na largura toda. Uma unidade escolhida na fachada abre o painel da unidade no alto da coluna direita. No celular, "Com você agora" vem primeiro, depois a fachada na largura toda. ODRCon: seletor de período (7, 30 ou 90 dias) no cabeçalho de página, a rua de prédios num cartão na largura toda com a legenda, depois "Precisam de atenção" e "Em números" lado a lado e o cartão de condomínios com busca, filtro e tabela. No detalhe de um condomínio, a ODRCon vê a fachada compacta e "Em números" no topo.

**Layout "Padrão".** Indicadores em cartões, como os `SectionCards` do `dashboard-01` (síndico: 1, 2 ou 4 colunas pela largura da grade), depois cartões com tabelas e gráficos ("Diálogos por mês", "Adesão", "Etapas dos diálogos") e listas.

**Responsivo.** Pontos de quebra do Tailwind: 640 px (margens e folga dos cartões), 768 px (vão entre cartões, login em duas colunas), 1024 px (moldura fixa, letra dos campos, botões e etiquetas em uma linha), 1280 px (grades do "Padrão", frase da área). O resto responde ao espaço real, por container query: tabelas, fachada, indicadores, pares pontilhados, o cabeçalho do painel e o cartão do login. Nada passa da largura da tela a 320 px nem com a letra do navegador em 32px: rótulos de botão, etiquetas, pares de valor e seletores quebram linha. Carregando, esqueletos com as medidas finais ocupam o lugar: a página não pula.

### Named Rules

**A Regra do Prédio Primeiro.** No layout "Prédio", a fachada (síndico) e a rua (ODRCon) são a estrutura da página; a grade de cartões com número grande existe só na visão geral do layout "Padrão", que o Hugo pediu como alternativa.

**A Regra do Contêiner.** Componente decide a forma pelo espaço que tem, nunca pela largura da janela: a tabela vira blocos quando o espaço dela é menor que a largura mínima dela (a barra lateral aberta e a letra grande também contam), a fachada aperta os andares com a moldura em 520px ou menos, o indicador desce a pílula abaixo de 14rem, e os pares pontilhados empilham abaixo de 18rem.

## Elevation & Depth

Cartões e painéis levantam um degrau do chão; o resto da profundidade vem da camada de tom (chão, papel, camada suave) e do fio claro de 1px. As sombras são suaves, com deslocamento e desfoque, e tingidas do nanquim (`rgb(19 32 45 / …)`), nunca preto puro. Cartões, menus e diálogos levam também um anel de 1px no fio claro; no alto contraste, que apaga sombras, ele vira uma borda de verdade. Diálogos e painéis laterais sentam sobre o véu da placa com um desfoque leve. Na fachada, `box-shadow` é ferramenta de desenho (a moldura interna da janela apagada e da desativada), não elevação.

### Shadow Vocabulary

- **xs** (`box-shadow: 0 1px 2px 0 rgb(19 32 45 / 0.06)`): o que está na página: cartões, campos, caixas, botão secundário, pílulas das outras unidades.
- **sm** (`box-shadow: 0 1px 3px 0 rgb(19 32 45 / 0.08), 0 1px 2px -1px rgb(19 32 45 / 0.06)`): o painel inset dentro da moldura e a opção escolhida de um seletor segmentado ou de abas em pílula.
- **md** (`box-shadow: 0 4px 8px -2px rgb(19 32 45 / 0.1), 0 2px 4px -2px rgb(19 32 45 / 0.06)`): menus e popovers.
- **lg** (`box-shadow: 0 12px 24px -6px rgb(19 32 45 / 0.14), 0 4px 8px -4px rgb(19 32 45 / 0.08)`): diálogos, confirmações, painéis laterais, toasts e a dica de dados da fachada, da rua e dos gráficos.

### Named Rules

**A Regra da Sombra de Nanquim.** Só os quatro degraus, cada um na sua altura: xs no que está na página, sm no painel e na escolha de um segmento, md no que abre de um botão, lg no que interrompe. Nada de sombra preta, dura ou sem desfoque, e nada de sombra para destacar o que não flutua.

**A Regra do Cartão Único.** Um nível de cartão: dentro de um cartão, seção, tabela, documento e indicador ficam planos (a seção perde o cartão, a tabela vai de ponta a ponta sem borda, o indicador vira bloco). Cartão dentro de cartão é proibido.

## Shapes

Dois vocabulários de canto. A moldura e os controles têm o arredondado suave do shadcn, numa escala que sai do `--radius` de 8px: 6px nos botões, campos, opções do segmentado, abas, menus, popovers, dica de botão, itens da barra lateral, pílulas das outras unidades e esqueletos; 4px nos itens de menu, nas caixas de nome do gerador e na caixa de seleção; 8px nos contêineres internos (tabela fora de cartão, aviso, estado vazio, trilho do segmentado e das abas em pílula, toast, dica de dados); 12px nos cartões, diálogos, no painel inset e no cartão do login. As etiquetas são pílulas (raio de 11px, que vira canto suave quando o rótulo quebra); contador, demonstração e avatar são redondos. O mundo predial continua de canto pequeno e reto, como placa, esquadria e fio: 2px nas placas de unidade e na do síndico, nas janelas, na plaqueta do bloco, na ficha e nas plaquinhas do andar e do final; 3px na planta de lotes; 4px na amostra da legenda. O círculo fica para o avatar (32px), os nós da linha do tempo (32px), os pontos e as marcas desenhadas da fachada (anel de diálogo, parafusos da plaqueta). Bordas sempre de 1px: contínua por padrão, tracejada na etiqueta de demonstração e no estado vazio, pontilhada no fio que liga rótulo e valor. A geometria do mundo é a do edifício: torres com cornija de 4px que passa 3px da fachada, janelas em grade ortogonal, em geral mais largas que altas; planta de lotes com juntas de 1px; prédios da rua com porta, mastro e bandeira, todos apoiados numa linha de chão de 2px; a ficha do caso com o canto dobrado.

### Named Rules

**A Regra do Canto Pequeno.** O canto pequeno é do mundo predial: placas de porta, janelas, plaquetas, fichas e lotes ficam entre 2px e 4px. O arredondado do shadcn (6px nos controles, 8px nos contêineres, 12px nos cartões) é da moldura e dos controles, nunca da fachada, da rua ou das placas.

## Components

### Buttons

Firmes e de leitura imediata, sempre com o verbo da ação; por dentro, o `Button` do shadcn.

- **Shape:** cantos suaves (6px); 36px de altura com mouse (32px no pequeno) e 44px de altura e largura com ponteiro de toque; 12px de folga lateral (10px do lado do ícone), ícone de 16px a 6px do rótulo, 0.9375rem em 500 (o pequeno, 0.875rem). Abaixo de 1024 px o rótulo quebra linha quando não cabe; no computador fica numa linha.
- **Primary:** `marca` com texto `papel`; hover e pressão em `marca-forte`.
- **Hover / Focus:** transição de cor e sombra; pressionado desce 1px. Foco com fio `ring` e anel de 3px `marca` a 70%. Carregando, o ícone vira um indicador giratório e o rótulo continua legível na mesma cor; desativado, 50% de opacidade.
- **Secundário (variante padrão):** `papel` com fio `fio-controle`, sombra xs e texto `tinta`; hover `muted`.
- **Discreto:** só texto `marca`; hover no realce.
- **Perigo:** sólido, `critico` com texto `papel` (hover a 90%), só na confirmação de ação destrutiva, com o foco começando em "Cancelar".
- **Placa:** sobre a placa, fio `placa-fio` e texto `gravado`; hover `placa-2`; foco com anel `luz` a 70%.
- **Botão de ícone:** quadrado de 36px (32px no pequeno; 44px no toque), ícone de 18px (16px); discreto em `tinta-2` que escurece com o realce, secundário como o botão secundário, ou de placa. O rótulo vira nome acessível e dica.

### Chips

- **Etiqueta de estado:** pílula outline do `Badge` do shadcn: `papel`, fio claro, rótulo em `tinta` 0.8125rem 500, ícone de 14px com traço 2,25 na cor do tom (sem ícone, um ponto de 6px no tom), 20px de altura mínima e 8px de folga. Abaixo de 1024 px o rótulo quebra em vez de ser cortado. Situação do diálogo: "Aguardando resposta" (relógio, `pendente`), "Resposta em avaliação" (balão de resposta, `pendente`), "Proposta da SophIA" (balança, `info`), "Acordo" (círculo com visto, `acordo`), "Sem acordo" (círculo com x, `sem-acordo`). Aceite do convite: "Aceitou" (`acordo`), "Recusou" (`sem-acordo`), "Ainda não respondeu" (ampulheta, `pendente`), "Encerrado pela SophIA" (escudo, `critico`). Chamado: "Aberto" (`pendente`), "Em atendimento" (fone, `info`), "Resolvido" (`acordo`). O crítico guarda o fundo claro do tom com fio no tom a 25%, para o vermelho raro continuar saltando aos olhos; a origem do caso e a categoria vão na etiqueta neutra (`secondary`); "Novo" vai no `primary`; motivo de atenção em `pendente` com bandeira.
- **Contador:** pílula de 20px, 0.8125rem em 600 com algarismos tabulares, até "99+": placa com texto gravado sobre fundo claro; branco gravado com texto azul sobre a placa. Na barra lateral, 24px em 0.875rem, invertido no item atual. Leitores de tela ouvem a frase inteira ("3 casos esperando você").
- **Demonstração:** pílula de fio tracejado (`tinta-3`, ou `gravado-2` sobre a placa), sem fundo, frasco de 12px e "demonstração" em 0.8125rem 500. Abaixo de 1024 px, na barra e em tabelas e listas, só o ícone (a palavra continua para leitores de tela, e a dica diz "Condomínio de demonstração: dados fictícios"). Fica colada à última palavra do nome do condomínio; na rua de prédios, o frasco vai junto do nome curto e a legenda explica "Frasco: condomínio de demonstração".

### Cards / Containers

- **Corner Style:** 12px.
- **Background:** `papel` sobre o `chao`.
- **Shadow Strategy:** sombra xs e anel de 1px no fio claro (ver Elevation & Depth).
- **Border:** o anel de fio claro; no alto contraste, uma borda.
- **Internal Padding:** 16px no celular e 24px a partir de 640 px (o pequeno, 16px sempre); o mesmo valor separa cabeçalho e conteúdo.
- **Cartão de seção:** cada região da página é uma `Section` no `Card` do shadcn: `CardTitle` (h2 em Title-sm), `CardDescription` (Body-sm `tinta-2`) e `CardAction` à direita, que desce para baixo do título quando não cabe; depois o conteúdo. Seção dentro de seção é plana, com o título em h3.
- **Cartão de indicador:** como os `SectionCards` do `dashboard-01`: o degradê da marca a 5% subindo do pé, folga de 16px (20px a partir de 640 px), rótulo em `CardDescription`, número grande tabular em `CardTitle`, a pílula outline com a seta e a variação em `CardAction` (com o histórico em barrinhas embaixo) e, no rodapé, a variação por extenso com "· melhora" ou "· piora" em 600 no tom, mais o contexto em `tinta-2`. Os cartões de uma linha têm a mesma altura; sem rodapé, o número desce para o pé.
- **Tabela:** o `Table` do shadcn. Fora de cartão, contêiner `papel` com fio claro e cantos de 8px; dentro de um cartão, de ponta a ponta, sem borda, com a primeira e a última coluna alinhadas à folga do cartão. Cabeçalho de 44px na camada suave, rótulos em 0.875rem 500 `tinta-2`, setas de ordenação; linhas separadas por fio claro, células de 16px por 12px em algarismos tabulares, números à direita; a linha inteira é o link (hover na camada suave a 50%), linha nova em `marca-fundo` a 45%. Com menos espaço que a largura mínima da tabela (40rem por padrão), cada linha vira um bloco: a coluna principal é o título (1.0625rem 600), e os pares "rótulo … valor" vão em colunas de pelo menos 15rem, quantas couberem; o rótulo visível é escondido de leitores de tela (o cabeçalho continua exposto), o valor desce para a linha de baixo quando não cabe ao lado, e não há botões de ordenar. Se a tabela ainda passar do espaço, ela rola de lado, com as bordas esmaecendo e a região focável pelo nome da legenda.
- **Aviso em linha:** o `Alert` do shadcn no tom: fundo claro do tom, fio no tom a 30%, ícone de 16px no tom, texto `tinta` em 0.875rem, título em 600, cantos de 8px, 12px por 16px; a ação vai à direita a partir de 640 px. Erro é anunciado como alerta; falha de carga traz "Tentar de novo".
- **Documento:** um cartão com o título (Title) e o botão "Imprimir" no cabeçalho separado por fio, texto em até 58ch com a folga por fora; na impressão só o documento vai para o papel.
- **Estado vazio:** o `Empty` do shadcn: fio tracejado claro, cantos de 8px, ícone de 24px em `tinta-2` num quadrado de 44px no trilho, título que diz o que está vazio com as palavras do produto, descrição que ensina o próximo passo e a ação que resolve; versão compacta dentro de cartões.
- **Pares rótulo e valor:** em grade (dados cadastrais, com fios entre as linhas), pontilhados (rótulo `tinta-2` · · · valor em 1.0625rem 600 alinhado à direita, linhas de 36px; o rótulo ocupa até 60% da linha, o valor encolhe e quebra, e o número nunca se parte) ou empilhados (metadados, colunas de pelo menos 11rem).
- **Linha do tempo:** nós redondos de 32px no fundo claro do tom com o ícone no tom, ligados por fio claro; título em 500, data em `tinta-2`.
- **Esqueleto:** blocos no trilho com cantos de 6px, pulsando, nas medidas do conteúdo final; no alto contraste, um contorno.

### Inputs / Fields

- **Style:** a cara do `Input` do shadcn: fio `fio-controle`, fundo `papel`, sombra xs, cantos de 6px, 36px de altura com mouse e 44px no toque, 10px de folga lateral; placeholder `tinta-2`. A letra é 17px abaixo de 1024 px e 15px a partir daí.
- **Focus:** fio `ring` e anel de 3px `marca` a 70%.
- **Error / Disabled:** com erro, fio e anel `critico` (20% em repouso, 70% em foco), o rótulo também em `critico` e a mensagem embaixo em 0.875rem 500 `critico` com ícone de alerta, ligada ao campo por `aria-describedby`; somente leitura na camada suave com texto `tinta-2`; desativado a 50%. Rótulo em 0.9375rem 500, ajuda em `tinta-2` entre rótulo e campo; campo sem "(opcional)" é obrigatório e, dentro de um formulário, é exposto como obrigatório a leitores de tela (filtros não). Quando o envio falha na validação, o foco vai para o primeiro campo com erro.
- **Seleção e caixa:** select nativo com a cara do `NativeSelect` do shadcn (chevron `tinta-2`); caixa de 16px com cantos de 4px, marcada em `marca` com visto branco, e o rótulo inteiro como alvo (36px com mouse, 44px no toque).

### Navigation

- **Barra lateral na placa:** a navegação "Principal" (`nav`). Itens de 40px no computador com mouse e 44px no toque, cantos de 6px, ícone de 18px a 12px do rótulo em 0.9375rem. Inativo em `gravado-2`, hover `placa-2` com texto `gravado`; o item atual vira uma placa branca com texto azul em 600, como andar aceso no painel do elevador. Recolhida, só os ícones num quadrado, com o rótulo na dica.
- **Troca de condomínio e conta:** no topo da barra, o condomínio aberto (quadradinho de 32px em `placa-2` com o prédio, nome curto em `gravado`, cidade em `gravado-2` e um ponto gravado quando outro condomínio tem caso esperando) abre um menu com os condomínios; no pé, a conta (avatar de iniciais de 32px, branco com texto azul, nome e e-mail) abre "Minha conta", "Sair" e a versão.
- **Celular:** a navegação abre num painel lateral na placa, vindo da esquerda, com "Fechar menu" de 44px no topo; tocar num item, mesmo o da página atual, fecha o painel.
- **Abas:** o `Tabs` do shadcn. Em linha (para navegar entre seções): fio claro embaixo, abas de 36px (44px no toque), texto `tinta-2` que vira `tinta`, indicador de 2px `marca` e anel por dentro. Em pílula (para escolhas curtas): o trilho com cantos de 8px e a aba ativa em papel com fio `tinta-3` e sombra sm.
- **Atalhos:** link "Pular para o conteúdo" no primeiro foco e o nome da página nova anunciado a leitores de tela quando a página define o título (nas páginas de detalhe, depois que os dados chegam); o título genérico do painel nunca é anunciado.
- **Alto contraste:** com `forced-colors: active`, o item atual da navegação, a aba ativa e a opção escolhida de um seletor segmentado usam `Highlight`/`HighlightText`, para o estado não depender da cor do fundo.

### Seletor segmentado

Escolha única entre poucas opções curtas, sempre visíveis, com a cara do `TabsList` do shadcn: o trilho com cantos de 8px e 2px de folga, opções de 6px de canto em 0.875rem 500 `tinta-2` (30px com mouse, quadradas quando têm um algarismo, 44px no toque) e a escolhida em papel com fio `tinta-3` e sombra sm. Por dentro continua um grupo de rádio: as setas do teclado mudam a opção. Serve ao "Visual: Prédio | Padrão" (ícones de prédio e de grade, no cabeçalho das visões gerais e do detalhe do condomínio na ODRCon; a escolha fica guardada no navegador por área, e "Prédio" é o padrão), ao período da ODRCon e aos atalhos do cadastro de unidades.

### Escolha de quantidade e caixas de nome

Para contar blocos e casas no cadastro de unidades, sem digitar: um seletor segmentado de atalhos ("0 · 1 · 2 · 3 · 4 · Personalizado" para blocos; "10 · 20 · 30 · 50 · Personalizado" para casas), com o nome inteiro para leitores de tela ("3 blocos"). Casas começam sem opção escolhida: a primeira recebe o Tab, e salvar sem escolher marca o grupo com fio `critico` e leva o foco a ele. "Personalizado" abre ao lado um campo curto com a palavra da unidade e o limite. Escolhida a quantidade, aparece uma caixa por bloco ou casa, lida como a placa final: prefixo "Bloco" ou "Casa" em `tinta-2` e o nome em `placa-numero`, com o padrão da posição como placeholder; em branco vale o padrão. Caixas em papel com fio `fio-controle` e cantos de 4px (44px no toque, 40px no computador), numa grade de colunas de pelo menos 6.75rem com 8px de vão; acima de 30 caixas a lista rola dentro de um fio claro com cantos de 6px e 24rem de altura. Nome repetido ou fora do formato marca a caixa com fio `critico` e uma mensagem só, embaixo.

### Fachada

A assinatura do síndico: o prédio dele, unidade por unidade, num cartão.

- **Estrutura:** cada torre é um bloco na placa com cornija de 4px (`placa-2`) que passa 3px para cada lado, plaqueta "BLOCO A" com dois parafusos, coluna fixa de 28px com os números de andar e a linha dos finais embaixo de um fio `placa-fio`; a rua é uma linha de 2px `fio-controle` sob os blocos. Quando há casos com o síndico, o topo de cada bloco mostra "N com você" numa ficha clara de canto dobrado (`gravado` com texto `placa`). As janelas enchem a moldura de 24px a 64px de largura (48px na versão compacta) e, no computador, nunca ficam mais de 2,2 vezes mais largas que altas (a torre mais estreita fica centralizada); abaixo do mínimo a moldura rola na horizontal e a coluna dos andares cobre as janelas que passam por baixo. De um andar ao outro há pelo menos 24px. Condomínio de casas vira planta de lotes; unidades fora da grade viram pílulas com a cara do botão secundário e uma janela de amostra.
- **Dados no preenchimento:** acesa (`luz`) é unidade com morador cadastrado; apagada (`janela-apagada` com moldura interna de 1px) é unidade sem morador cadastrado; desativada é `placa-2` com padrão de tijolos; hachura diagonal marca onde não existe unidade.
- **Marcas por forma:** o anel central de 2px (7px a 13px), azul sobre a janela acesa e branco sobre a apagada, é unidade em diálogo. O caso com o síndico ("Com você"; para a ODRCon, "Aguardando o síndico") é a ficha do caso pregada na janela: a janela vira uma placa clara (`gravado`) com o canto de cima dobrado (a aba em `gravado-2` e o recorte na cor da placa), 12,4:1 sobre a placa; ela cobre a luz da unidade, e a dica e o rótulo dizem se há morador. Na casa, o mesmo caso é o corpo claro com uma flâmula branca no mastro. Unidade selecionada ganha cantoneiras brancas por fora, as outras luzes e fichas baixam e o número do andar e o final dela acendem como plaquinhas âmbar.
- **Legenda:** embaixo, com contagem e uma amostra desenhada de cada marca sobre um pedaço de placa.
- **Interação:** grade navegável pelas setas, Enter ou Espaço escolhe; cada unidade tem rótulo acessível completo e a dica de dados no hover ou foco; hover clareia a janela (brilho 1,18); foco com anel `luz` de 2px a 4px de distância. Quando a página escolhe unidades (síndico), cada unidade é um botão dentro da célula da grade, com `aria-selected` na célula e `aria-expanded`/`aria-controls` apontando o painel da unidade; a escolha é anunciada e, no celular, o foco vai para o título do painel. Quando é só para olhar (ODRCon), a célula recebe o foco, sem botão.
- **Toque:** com ponteiro de toque, janela de pelo menos 32 × 32px e passo de 44px entre andares (o alvo cobre metade do vão em volta); a moldura rola de lado em vez de apertar. Com moldura de 520px ou menos, cada andar tem pelo menos 32px de altura.
- **Movimento:** as janelas nascem apagadas e acendem depois que os dados chegam, com transição de 200 ms em `cubic-bezier(0.16, 1, 0.3, 1)`; as fichas acendem logo em seguida (mais 200 ms, com a aba se abrindo); as plaquinhas acendem no mesmo tempo. Com movimento reduzido, sem transição.

### Rua de prédios

A assinatura da ODRCon: a carteira como uma rua, num cartão. Cada condomínio é um prédio na placa sobre a mesma linha de chão de 2px. A altura segue a raiz quadrada do número de unidades (de 46px a 188px; 148px abaixo de 640 px), a largura fica entre 46px e 76px, as janelas acesas são a fração da adesão, e há uma porta na base. Motivo de atenção levanta uma bandeira âmbar-terra (`pendente`) num mastro `tinta-2`. Embaixo, o nome curto em até duas linhas equilibradas (0.8125rem) e "NN% de adesão" (0.75rem, `tinta-2`). Hover clareia o prédio (brilho 1,35) e sublinha o nome; cada prédio é um link para o condomínio. Legenda: "Altura: número de unidades", "Janelas acesas: adesão", "Bandeira: precisa de atenção" e, quando há, "Frasco: condomínio de demonstração". As janelas acendem em 200 ms, como na fachada. Todo motivo de atenção levanta a bandeira, na rua e na lista "Precisam de atenção".

### Gráficos e indicadores

Os gráficos não desenham cartão: as páginas os põem num cartão (só o indicador é um cartão).

- **Série mensal:** por mês, uma coluna de abertos (azul derivado de `marca`) ao lado de uma coluna empilhada de acordos (verde) e sem acordo (ferrugem), barras com cantos de 4px; legenda com quadradinhos de 10px; eixo em 0.75rem `tinta-2` (a segunda linha, com o ano ou "em curso", também em `tinta-2`, nunca `tinta-3`), grade no fio claro, base mais firme, mês corrente em negrito com "em curso"; a faixa do mês com a dica aberta fica na camada suave.
- **Etapas dos diálogos:** não é funil. Cada etapa é um medidor independente sobre a mesma base (os abertos), num tom só, que corre num trilho claro do mesmo tom (16% sobre o papel), com o número e a parte dos abertos ao lado; nada de conversão de uma etapa para a outra.
- **Barras de categoria e de situação:** sempre com rótulo `tinta-2` e valor forte visíveis.
- **Indicador:** rótulo `tinta-2`, valor em Indicador, variação com seta colorida pelo sentido (bom em `acordo`, ruim em `sem-acordo`, neutro em `tinta-2`) seguida de "· melhora" ou "· piora" em 600, visível e falado, para a cor não ser o único sinal; histórico em barrinhas `fio-controle` com a última em `marca`. Três variantes: cartão (ver Cards), bloco (dentro de outro cartão) e linha (rótulo · · · valor com fio pontilhado).
- **Dica de dados:** a cara do `ChartTooltip` do shadcn: `papel`, fio claro, cantos de 8px, sombra lg, 0.8125rem, até 19rem de largura; título em 600, linhas com o traço da série, rótulo apagado e valor forte.

### Detalhe do diálogo

A apresentação com privacidade.

- **Cabeçalho:** "Diálogo" com o par de placas de porta em tamanho grande ("B-902 → B-1002", ou a placa azul "Síndico"), a linha de datas e a etiqueta de estado (mais origem e "Novo").
- **Aviso:** quando o síndico não é parte, um aviso informativo com cadeado: a conversa é privada entre os moradores e a SophIA; o síndico acompanha o andamento, o termo de aceite e, quando há acordo, o termo de acordo.
- **Conteúdo:** o termo de acordo como documento imprimível quando há acordo; sem ele, um estado vazio que explica quando o termo aparece. Nunca a reclamação original nem a conversa. Ao lado, o andamento: termo de aceite (as duas partes com placa, papel, etiqueta de aceite e data), linha do tempo só com os passos e os horários, e os diálogos ligados.
- **Quando o síndico é parte:** "O que foi dito a você" vem primeiro no celular, e um aviso de cuidado manda responder pela SophIA no WhatsApp; o painel só acompanha.
- **Na ODRCon:** casos críticos mostram só a categoria e a contagem; o relato não aparece.

### Diálogos, menus e avisos

- **Diálogo:** diálogo modal só quando a tarefa precisa interromper ou proteger o foco (confirmar uma remoção, mostrar a senha temporária uma vez): o `Dialog` do shadcn, `papel`, anel de fio claro, cantos de 12px e sombra lg sobre o véu, até 32rem (42rem no grande); título em Title, descrição em `tinta-2`, ação principal por último (no celular, os botões empilham na largura toda, com ela em cima). Quando não cabe na tela, o diálogo inteiro rola. Confirmação destrutiva é `alertdialog`, com o foco começando em "Cancelar". Ao fechar, o foco volta a quem abriu ou, se esse elemento sumiu, ao título da região que ficou.
- **Painel lateral:** o `Sheet` do shadcn, até 21rem (88% da tela), em papel ou na placa.
- **Menus e popovers:** o `DropdownMenu` e o `Popover` do shadcn: `papel`, anel de fio claro, cantos de 6px e sombra md, pelo menos 13rem; itens de 40px (36px a partir de 1024 px, 44px no toque) com cantos de 4px, ícone `tinta-2` de 16px, destaque no `accent` e, pelo teclado, um anel `marca` de 2px por dentro; item destrutivo em `critico`.
- **Dica de botão:** nanquim com texto claro, 0.875rem, cantos de 6px e setinha; espera 300 ms. Nunca guarda informação essencial.
- **Toasts:** como o Sonner do shadcn: cartão `papel` com fio claro, cantos de 8px e sombra lg, ícone de 18px no tom, título em 0.9375rem 500 e descrição em `tinta-2`; confirmam o que já aconteceu, no canto inferior direito, por 5 segundos, na região "Avisos (F8)", e se dispensam arrastando para a direita. Erro que pede ação fica na tela.
- **Movimento:** menus, popovers e diálogos entram em 160 ms (`cubic-bezier(0.16, 1, 0.3, 1)`) e saem em 120 ms; toasts sobem em 200 ms e saem em 150 ms; o painel lateral desliza em 240 ms.

### Login

Como o bloco `login-04` do shadcn: um cartão centrado no chão, até 56rem. A partir de 768 px, duas colunas iguais: na placa, a marca, o nome da área em branco gravado (1.5rem, 1.875rem a partir de 1024 px), a frase em `gravado-2` (até 46ch) e a arte do prédio (síndico) ou da rua (ODRCon) apoiada no pé do cartão, com janelas acesas e apagadas; no papel, "Entrar" centrado, a descrição, os campos, o botão primário "Entrar" na largura toda e, depois de um fio, os links de ajuda em `marca`. No celular, só o cartão do formulário, com a marca acima dele. A versão fica embaixo do cartão. O cartão fica parado quando aparecem os erros. Quem provavelmente já entrou (o navegador lembra a área, nunca a sessão) vê o esqueleto do painel enquanto a sessão é conferida, em vez do formulário que piscaria antes do redirecionamento. Uma página para o síndico, outra para a equipe.

### Foco e teclado

Dois desenhos de foco, os dois com a cor no lugar antes do foco. Os controles do shadcn (botões, campos, abas, opções do segmentado) usam o fio `ring` e o anel de 3px a 70%: `marca` no claro, `luz` sobre a placa; no alto contraste, onde o anel some, aparece um contorno. Todo o resto (links, linhas de tabela, itens da barra lateral, regiões que rolam) usa o contorno de 2px a 2px de distância (`--anel`: `marca` no claro, `luz` sobre a placa); linhas de tabela, abas em linha e itens de menu desenham o foco por dentro; janelas da fachada, a 4px. O foco e as âncoras param 8px abaixo do cabeçalho preso (`scroll-padding-top` de 64px, e 72px a partir de 1024 px). Filtros, busca, ordenação e abas gravados na URL não levam a página de volta ao topo. A seleção de texto, o cursor, as barras de rolagem e o sublinhado também levam a paleta.

## Do's and Don'ts

### Do:
- **Faça** cada número de unidade, andar e final em `placa-numero` (Archivo a 75% de largura, 600, algarismos tabulares), numa plaquinha clara com fio de 1px ou gravado na placa.
- **Faça** cada estado com o rótulo do contrato numa etiqueta outline: `papel`, fio claro, rótulo em `tinta` e o ícone no tom (relógio e balão de resposta em `pendente`, balança em `info`, visto em `acordo`, x em `sem-acordo`); só o crítico leva o fundo claro do tom.
- **Faça** cada região da página um cartão (`papel` sobre o `chao`, cantos de 12px, anel de fio claro e sombra xs) com título, descrição e ações no cabeçalho; dentro dele, seção, tabela, documento e indicador ficam planos.
- **Faça** as marcas de dado por forma, além da cor: anel para unidade em diálogo, ficha clara de canto dobrado para caso com o síndico, tijolos para unidade desativada, hachura onde não há unidade, bandeira para motivo de atenção.
- **Faça** alvos de 44px com ponteiro de toque (36px nos controles com mouse) e andares da fachada com passo de 44px no toque e pelo menos 32px em moldura estreita.
- **Faça** o foco visível: o anel de 3px a 70% nos controles e o contorno de 2px nos demais, `marca` no claro e `luz` sobre a placa.
- **Faça** a luz acender com transição de 200 ms em `cubic-bezier(0.16, 1, 0.3, 1)` depois que os dados chegam, a ficha logo depois, e desligue a transição com movimento reduzido.
- **Faça** cada componente decidir a forma pelo espaço que tem (container query): a tabela vira blocos pela própria largura mínima, nunca pela largura da janela.
- **Faça** o dado de demonstração identificável com a pílula tracejada do frasco, colada à última palavra do nome do condomínio.
- **Faça** o aviso de privacidade com cadeado no topo do detalhe de um diálogo em que o síndico não é parte, e mostre a linha do tempo só com passos e horários.

### Don't:
- **Não** use `luz` ou `luz-suave` em botão, link, etiqueta de estado ou destaque: a luz âmbar é só janela acesa, seleção na fachada, foco sobre a placa, seleção de texto, símbolo da marca e arte do login.
- **Não** confunda a luz (`luz`) com o âmbar-terra (`pendente`): a primeira é adesão, o segundo é espera e atenção.
- **Não** use `critico` fora de caso crítico, erro e ação destrutiva: a urgência que não é crítica (o chamado sem resposta há 48 h) fica no âmbar-terra, com o octógono.
- **Não** ponha cartão dentro de cartão, nem monte a página como grade de cartões com número grande fora da visão geral do layout "Padrão".
- **Não** use sombra preta, dura ou sem desfoque: só os quatro degraus tingidos de nanquim (xs, sm, md, lg), cada um na sua altura.
- **Não** leve o arredondado do shadcn para a fachada, a rua de prédios ou as placas de porta: o mundo predial fica entre 2px e 4px.
- **Não** use cor fora dos tokens: a paleta padrão do Tailwind foi removida, e os nomes do shadcn só apontam para tokens.
- **Não** use o anel do shadcn a 50% (`ring-ring/50`), que fica abaixo de 3:1, nem o fio claro (`border`, 1,4:1) como único limite de um controle.
- **Não** use `muted` como trilho sobre o chão, onde ele some: use `trilho`, que vale no chão e no papel.
- **Não** use a largura condensada em texto corrido, títulos ou botões.
- **Não** use `tinta-3` em texto pequeno de peso normal: 4,35:1 sobre o chão só serve a texto grande, negrito ou marca sem texto.
- **Não** mostre ao síndico a conversa, a reclamação original ou trechos dela num diálogo entre vizinhos, nem o relato dos casos críticos à ODRCon.
