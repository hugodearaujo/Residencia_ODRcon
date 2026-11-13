---
name: Painel ODRCon
description: Painel de gestão das mediações da SophIA para síndicos e para a equipe ODRCon, no mundo da sinalização predial.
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
  superficie: "#f8f9f8"
  superficie-2: "#e6e9e7"
  fio: "#cdd3d1"
  fio-controle: "#7b8682"
  tinta: "#13202d"
  tinta-2: "#45525f"
  tinta-3: "#66717c"
  veu: "rgb(11 46 87 / 0.45)"
typography:
  headline:
    fontFamily: "'Archivo Variable', 'Archivo', ui-sans-serif, system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif"
    fontSize: "1.875rem"
    fontWeight: 600
    lineHeight: "2.25rem"
    letterSpacing: "-0.01em"
  headline-sm:
    fontFamily: "'Archivo Variable', 'Archivo', ui-sans-serif, system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif"
    fontSize: "1.5rem"
    fontWeight: 600
    lineHeight: "2rem"
    letterSpacing: "-0.01em"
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
    fontSize: "1.625rem"
    fontWeight: 600
    lineHeight: "2rem"
    letterSpacing: "-0.01em"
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
    textColor: "{colors.superficie}"
    typography: "{typography.label-md}"
    rounded: "{rounded.sm}"
    padding: "0 16px"
    height: "44px"
  button-primario-hover:
    backgroundColor: "{colors.marca-forte}"
  button-secundario:
    backgroundColor: "{colors.superficie}"
    textColor: "{colors.tinta}"
    typography: "{typography.label-md}"
    rounded: "{rounded.sm}"
    padding: "0 16px"
    height: "44px"
  button-secundario-hover:
    backgroundColor: "{colors.superficie-2}"
  button-discreto:
    textColor: "{colors.marca}"
    typography: "{typography.label-md}"
    rounded: "{rounded.sm}"
    padding: "0 16px"
    height: "44px"
  button-discreto-hover:
    backgroundColor: "{colors.superficie-2}"
  button-perigo:
    backgroundColor: "{colors.critico}"
    textColor: "{colors.superficie}"
    typography: "{typography.label-md}"
    rounded: "{rounded.sm}"
    padding: "0 16px"
    height: "44px"
  button-placa:
    textColor: "{colors.gravado}"
    typography: "{typography.label-md}"
    rounded: "{rounded.sm}"
    padding: "0 16px"
    height: "44px"
  button-placa-hover:
    backgroundColor: "{colors.placa-2}"
  button-sm:
    typography: "{typography.label}"
    padding: "0 12px"
    height: "32px"
  icon-button:
    textColor: "{colors.tinta-2}"
    rounded: "{rounded.sm}"
    size: "44px"
  input:
    backgroundColor: "{colors.superficie}"
    textColor: "{colors.tinta}"
    typography: "{typography.body}"
    rounded: "{rounded.sm}"
    padding: "8px 12px"
    height: "44px"
  input-desativado:
    backgroundColor: "{colors.superficie-2}"
    textColor: "{colors.tinta-2}"
  badge-neutro:
    backgroundColor: "{colors.superficie-2}"
    textColor: "{colors.tinta-2}"
    typography: "{typography.label}"
    rounded: "{rounded.xs}"
    padding: "1px 6px"
  badge-marca:
    backgroundColor: "{colors.marca-fundo}"
    textColor: "{colors.marca}"
    typography: "{typography.label}"
    rounded: "{rounded.xs}"
    padding: "1px 6px"
  badge-acordo:
    backgroundColor: "{colors.acordo-fundo}"
    textColor: "{colors.acordo}"
    typography: "{typography.label}"
    rounded: "{rounded.xs}"
    padding: "1px 6px"
  badge-pendente:
    backgroundColor: "{colors.pendente-fundo}"
    textColor: "{colors.pendente}"
    typography: "{typography.label}"
    rounded: "{rounded.xs}"
    padding: "1px 6px"
  badge-sem-acordo:
    backgroundColor: "{colors.sem-acordo-fundo}"
    textColor: "{colors.sem-acordo}"
    typography: "{typography.label}"
    rounded: "{rounded.xs}"
    padding: "1px 6px"
  badge-critico:
    backgroundColor: "{colors.critico-fundo}"
    textColor: "{colors.critico}"
    typography: "{typography.label}"
    rounded: "{rounded.xs}"
    padding: "1px 6px"
  badge-info:
    backgroundColor: "{colors.info-fundo}"
    textColor: "{colors.info}"
    typography: "{typography.label}"
    rounded: "{rounded.xs}"
    padding: "1px 6px"
  contador:
    backgroundColor: "{colors.placa}"
    textColor: "{colors.gravado}"
    rounded: "{rounded.xs}"
    padding: "0 6px"
    height: "24px"
  contador-sobre-placa:
    backgroundColor: "{colors.gravado}"
    textColor: "{colors.placa}"
  nav-item:
    textColor: "{colors.gravado-2}"
    typography: "{typography.body}"
    rounded: "{rounded.sm}"
    padding: "0 12px"
    height: "44px"
  nav-item-hover:
    backgroundColor: "{colors.placa-2}"
    textColor: "{colors.gravado}"
  nav-item-ativo:
    backgroundColor: "{colors.gravado}"
    textColor: "{colors.placa}"
  barra-lateral:
    backgroundColor: "{colors.placa}"
    textColor: "{colors.gravado}"
    width: "256px"
  barra-superior:
    backgroundColor: "{colors.placa}"
    textColor: "{colors.gravado}"
    height: "64px"
  barra-superior-celular:
    backgroundColor: "{colors.placa}"
    textColor: "{colors.gravado}"
    height: "56px"
  segmento-ativo:
    backgroundColor: "{colors.placa}"
    textColor: "{colors.gravado}"
    typography: "{typography.label}"
    rounded: "{rounded.xs}"
  segmento-ativo-sobre-placa:
    backgroundColor: "{colors.gravado}"
    textColor: "{colors.placa}"
    typography: "{typography.label}"
    rounded: "{rounded.xs}"
  painel:
    backgroundColor: "{colors.superficie}"
    rounded: "{rounded.md}"
    padding: "16px"
  tabela-cabecalho:
    backgroundColor: "{colors.superficie-2}"
    textColor: "{colors.tinta-2}"
    padding: "0 16px"
    height: "44px"
  placa-unidade:
    backgroundColor: "{colors.superficie}"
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
  predio-rua:
    backgroundColor: "{colors.placa}"
    textColor: "{colors.tinta}"
  callout-info:
    backgroundColor: "{colors.info-fundo}"
    textColor: "{colors.tinta}"
    typography: "{typography.body}"
    rounded: "{rounded.md}"
    padding: "12px 16px"
  tooltip:
    backgroundColor: "{colors.tinta}"
    textColor: "{colors.superficie}"
    typography: "{typography.body-sm}"
    rounded: "{rounded.sm}"
    padding: "6px 10px"
  dialogo:
    backgroundColor: "{colors.superficie}"
    textColor: "{colors.tinta}"
    rounded: "{rounded.md}"
    width: "512px"
---

# Design System: Painel ODRCon

## Overview

**Creative North Star: "Sinalização Predial"**

O condomínio é um prédio, não uma planilha. O painel se veste com a sinalização de um edifício residencial: a placa de acrílico azul-marinho da ODRCon (`placa`) forma a barra lateral, a barra superior, o corpo da fachada e os prédios da rua, sempre com o texto gravado em branco (`gravado`); os números de unidade são Archivo em largura condensada, como a placa da porta; o chão é concreto claro e frio (`chao`); as regiões se separam por fios de 1px, sem sombra decorativa. Só uma cor acende, a luz âmbar de janela (`luz`), e ela é dado, não enfeite: unidade com morador cadastrado.

É um painel de operação para síndicos de idade variada e para a equipe da ODRCon, no computador e no celular: denso o bastante para ler o prédio inteiro de uma vez, calmo o bastante para ser óbvio na primeira visita. Há dois layouts, escolhidos no seletor "Visual" da barra superior. "Prédio" (o padrão inicial) faz da fachada do próprio prédio a primeira tela do síndico, unidade por unidade, com o que exige ação marcado nela, e mostra a carteira da ODRCon como uma rua de prédios. "Padrão" é o painel administrativo clássico, com faixa de indicadores e gráficos, mantido por pedido explícito do Hugo. A troca muda só a visão geral das duas áreas e o topo do detalhe do condomínio na ODRCon; listas, detalhes e formulários são os mesmos nos dois.

Os estados são sóbrios e nunca dependem só da cor: verde-conta para acordo, âmbar-terra para pendente, ferrugem para sem acordo, azul de aviso para a proposta da SophIA e vermelho só para crítico e erro, cada um com palavra e ícone. O movimento autoral é um só: a janela acende em 200 ms quando os dados chegam ou a seleção muda. A privacidade da conversa entre vizinhos também é uma regra visual: a tela mostra situação, datas, aceites e o termo de acordo, nunca o que foi dito.

**Key Characteristics:**
- Placa azul-marinho com texto gravado como material da moldura: barras, fachada, rua de prédios, painel do login.
- Uma única cor acesa, a luz âmbar de janela, reservada a dados.
- Archivo variável para tudo; numerais de unidade condensados a 75% de largura e tabulares, como placa de porta.
- Chão de concreto claro, superfícies em duas camadas e fios de 1px; sombra só em sobreposição real.
- Fachada e rua de prédios como visualizações de dados, com marcas por forma (anel, aro com canto recortado, bandeira, tijolo, hachura).
- Estados com o rótulo do contrato, fundo claro do tom e ícone.
- Dois layouts, "Prédio" (padrão) e "Padrão", trocados por um seletor segmentado na barra superior.
- Alvos de 44 px com ponteiro de toque (32 a 40 px com mouse) e andares da fachada de 44 px no toque.

## Colors

Uma placa azul-marinho, um chão de concreto frio e uma única luz âmbar; os estados vêm em tons de mata, terra e ferrugem, cada um com seu fundo claro. Só tema claro, de propósito: `color-scheme: light` no `html` e na meta, para campos e barras de rolagem do sistema não inverterem.

### Primary

A placa de acrílico: a cor institucional da ODRCon trabalhada como material de sinalização, não como ênfase.

- **Azul-Placa** (`placa`, #0b2e57): barra lateral, barra superior (computador e celular), metade esquerda do login, corpo dos blocos da fachada, planta de lotes e prédios da rua. Também a placa "Síndico" nas listas, o contador sobre fundo claro e a opção escolhida de um seletor segmentado sobre fundo claro.
- **Placa Realçada** (`placa-2`, #123b6b): hover e item pressionado sobre a placa, cornija dos blocos, plaqueta com o nome do bloco e corpo da unidade desativada.
- **Fio de Placa** (`placa-fio`, #24507f): fios de 1px sobre a placa (sob a marca, sob a barra superior, rodapé da barra lateral, base dos finais, juntas dos lotes) e a borda dos controles sobre a placa.
- **Branco Gravado** (`gravado`, #f1f5f9): texto sobre a placa. O item ativo da navegação vira uma placa branca com texto azul; na fachada, é o aro do caso "com você" e as cantoneiras da unidade selecionada.
- **Gravado Fosco** (`gravado-2`, #b8c6d6): texto secundário sobre a placa: subtítulo da área, itens inativos, cidade, rótulo "Visual", números de andar e finais.

### Secondary

- **Azul ODR de Ação** (`marca`, #0a4a8f): botão primário, links (sublinhado a 40% que fecha no hover), aba ativa, caixa marcada, borda do campo em foco, cursor de texto, anel de foco sobre fundo claro e a última barra do histórico de um indicador.
- **Azul ODR Pressionado** (`marca-forte`, #083c75): hover e pressão do botão primário e da caixa marcada.
- **Azul Seleção** (`marca-fundo`, #e1eaf4): seleção suave: unidade escolhida na lista de "outras unidades", linha nova de tabela (a 45%) e fundo da etiqueta "Novo".

### Tertiary

A luz. É a única cor acesa do sistema e só existe como dado.

- **Luz de Janela** (`luz`, #f2b84b): janela, lote ou casa acesa (unidade com morador cadastrado); janelas acesas do prédio da rua na fração da adesão; plaquinhas do andar e do final da unidade selecionada; anel de foco sobre a placa; janelas do símbolo da marca e da arte do login.
- **Luz Coada** (`luz-suave`, #f8d58c): seleção de texto sobre fundo claro e a bandeirola da arte do login.
- **Janela Apagada** (`janela-apagada`, #1b416e): unidade sem morador cadastrado, com moldura interna de 1px; janelas apagadas da rua e porta dos prédios.

### Estados

Texto do tom sobre o fundo claro do tom, todos acima de 5:1, sempre com rótulo e ícone.

- **Verde-Conta / Verde-Conta Claro** (`acordo` #1e6b45 / `acordo-fundo` #e3f1e8, 5,6:1): Acordo, Aceitou, chamado Resolvido, aviso de sucesso, variação boa de um indicador e a série "Acordos" dos gráficos.
- **Âmbar-Terra / Âmbar-Terra Claro** (`pendente` #8a5a00 / `pendente-fundo` #fbefd5, 5,2:1): Aguardando resposta, Resposta em avaliação, chamado Aberto, Ainda não respondeu, Levado ao síndico; idade de espera a partir de 5 dias (em negrito); a bandeira e os motivos de atenção da ODRCon; aviso de cuidado.
- **Ferrugem / Ferrugem Clara** (`sem-acordo` #8e3b22 / `sem-acordo-fundo` #f6e3dc, 6,1:1): Sem acordo, Recusou, Convite recusado, variação ruim de um indicador.
- **Vermelho Crítico / Vermelho Crítico Claro** (`critico` #a61b1b / `critico-fundo` #fbe4e2, 6,2:1): Encerrado pela SophIA (caso crítico), erro de campo, aviso de erro, toast de erro, botão e item de menu destrutivos.
- **Azul Aviso / Azul Aviso Claro** (`info` #1d5c99 / `info-fundo` #e3edf7, 5,8:1): Proposta da SophIA, chamado Em atendimento, avisos informativos (inclusive o de privacidade).

### Neutral

- **Concreto Claro** (`chao`, #eef0ee): fundo de toda página, hover de linha de tabela, metade do formulário no login.
- **Concreto Polido** (`superficie`, #f8f9f8): painéis, campos, contêiner de tabela, documentos, diálogos, menus, toasts, placas de unidade; texto dos botões primário e de perigo.
- **Cimento Liso** (`superficie-2`, #e6e9e7): segunda camada: cabeçalho de tabela, hover de botões secundário e discreto, campo somente leitura ou desativado, etiqueta neutra.
- **Fio de Junta** (`fio`, #cdd3d1): o fio de 1px que separa regiões (cabeçalho de página, título de seção, linhas de tabela, topo e rodapé de diálogo, separadores de menu, linha do tempo, grade dos gráficos). Com 1,3:1, nunca é o único limite de um controle.
- **Cinza Esquadria** (`fio-controle`, #7b8682): borda de campos e controles (3,3:1 sobre o chão), linha de 2px da rua, linha de base dos gráficos, fio pontilhado entre rótulo e valor.
- **Nanquim** (`tinta`, #13202d): texto principal e fundo da dica de botão.
- **Grafite** (`tinta-2`, #45525f): texto secundário, descrições, cabeçalhos de tabela, placeholder.
- **Grafite Claro** (`tinta-3`, #66717c): só texto grande ou em negrito e ícones sem texto (seta entre placas, ícone de estado vazio, borda da etiqueta de demonstração).
- **Véu de Placa** (`veu`, rgb(11 46 87 / 0.45)): a placa a 45% sob diálogos e painéis laterais.

### Contraste

Pares conferidos com a fórmula do WCAG 2 sobre os valores dos tokens:

- `tinta` sobre `chao` 14,4:1, sobre `superficie` 15,6:1, sobre `superficie-2` 13,5:1.
- `tinta-2` sobre `chao` 7,0:1, sobre `superficie-2` 6,5:1.
- `tinta-3` sobre `chao` 4,35:1: abaixo de 4,5:1, por isso só texto grande, negrito ou ícone.
- `fio-controle` sobre `chao` 3,3:1 (limite de controle, não texto).
- `gravado` sobre `placa` 12,4:1; `gravado-2` sobre `placa` 7,8:1 e sobre `placa-2` 6,5:1.
- `luz` contra `placa` 7,6:1 (janela acesa, foco sobre a placa e o texto `placa` na plaquinha acesa).
- `superficie` sobre `marca` 8,3:1 (botão primário) e sobre `critico` 7,1:1 (botão de perigo).
- `marca` sobre `chao` 7,7:1 e sobre `marca-fundo` 7,2:1.
- Moldura da janela apagada (`gravado-2` a 60% misturado na placa) contra `placa` 3,6:1.

### Named Rules

**A Regra da Luz Única.** `luz` é a única cor acesa e só aparece como luz: janela, lote ou prédio aceso, plaquinha do andar e do final selecionados, foco sobre a placa, seleção de texto (`luz-suave`), o símbolo da marca e a arte do login. Nunca em botão, link, etiqueta de estado ou destaque decorativo.

**A Regra da Placa.** O azul-placa é material, não ênfase: barras, fachada, rua, painel do login, placa do síndico e contador. O que fica sobre ele é gravado (`gravado`, `gravado-2`) e o foco ali é âmbar (`.sobre-placa` troca `--anel` para `luz`).

**A Regra do Vermelho Raro.** `critico` só para caso crítico, erro e ação destrutiva; o que espera é âmbar-terra (`pendente`) e o que terminou mal é ferrugem (`sem-acordo`).

**A Regra da Paleta Fechada.** A paleta padrão do Tailwind foi removida (`--color-*: initial`): só os tokens existem, e os gráficos derivam suas marcas dos tokens com `oklch(from …)` e `color-mix`.

## Typography

**Display Font:** Archivo Variable, hospedada no próprio app (`@fontsource-variable/archivo`, eixos de peso 100 a 900 e de largura 62% a 125%), com ui-sans-serif, system-ui, -apple-system, Segoe UI e Roboto como reserva.
**Body Font:** a mesma Archivo Variable.
**Label/Mono Font:** não há fonte mono; numerais de unidade e sinalização usam a própria Archivo a 75% de largura (`placa-numero`).

**Character:** Uma grotesca de placa de edifício, firme e sem afetação. O eixo de largura faz o papel que uma segunda família faria: largura normal para ler, largura condensada para os números de porta e as plaquetas de bloco.

### Hierarchy

- **Headline** (600, 1.5rem/2rem no celular e 1.875rem/2.25rem a partir de 1024 px, −0,01em): título da página (h1 do cabeçalho de página) e título do login.
- **Title** (600, 1.25rem/1.75rem): título de seção (h2), título de diálogo e de documento.
- **Title-sm** (600, 1.0625rem/1.5rem): subseções (h3), nome do condomínio na barra superior, título de estado vazio.
- **Indicador** (600, 1.625rem/2rem, −0,01em): o número de um indicador no layout "Padrão"; na variante em linha cai para 1.0625rem.
- **Body** (400, 0.9375rem/1.5rem): texto corrido, tabelas, navegação, itens de menu. Descrições de cabeçalho ficam em até 58ch (60 a 70 caracteres na Archivo a 15px, em que 1ch mede 8,58px). Data e hora ("06/11/2026 às 14:03") nunca quebram entre as partes.
- **Body-documento** (400, 0.9375rem/1.75rem, até 58ch na coluna de texto com a folga por fora, hifenização automática): termo de acordo, termo de aceite, regimento.
- **Body-sm** (400, 0.875rem/1.25rem): ajuda de campo, descrição sob título de seção, dica de botão.
- **Label-md** (500, 0.9375rem/1.5rem): botões, rótulos de campo, abas.
- **Label** (500, 0.875rem/1.25rem): etiquetas de estado, botões pequenos, opções do seletor segmentado; o cabeçalho de tabela usa o mesmo tamanho em 600.
- **Caption** (400, 0.8125rem/1.125rem): legendas da fachada e dos gráficos, notas de gráfico, texto da dica de dados, etiqueta de demonstração.
- **Numeral-placa** (600, largura 75%, algarismos tabulares, +0,01em): número de unidade nas placas de porta (0.875rem, 0.9375rem ou 1.5rem), números de andar (0.75rem) e finais (0.6875rem) na fachada, título da dica de uma unidade.
- **Sinalização** (600, 0.75rem/1rem, largura 75%, +0,08em, caixa alta): a plaqueta "BLOCO A" no topo de cada torre.

O corpo é 15px sobre a raiz de 100%. Abaixo de 1024 px, campos de texto sobem para 17px para o iOS não dar zoom. Títulos usam `text-wrap: balance`, parágrafos `pretty`; tabelas, datas e valores usam algarismos tabulares.

### Named Rules

**A Regra da Placa de Porta.** Todo número de unidade, andar e final é Archivo a 75% de largura, peso 600, algarismos tabulares, numa plaquinha clara com fio de 1px ou gravado na placa; a largura condensada é exclusiva de numerais e sinalização, nunca de frase, título ou botão.

**A Regra da Família Única.** Archivo para tudo: a hierarquia vem de tamanho, peso e largura, nunca de uma segunda família.

## Layout

**Moldura.** A partir de 1024 px: barra lateral de 16rem na placa, fixa e da altura da tela, e barra superior de 64px na placa, com fio de 1px que continua o fio sob a marca. Na barra superior ficam o nome do condomínio gravado em branco (e a troca de condomínio quando há mais de um), o seletor "Visual", um fio vertical e o menu da conta. O conteúdo tem no máximo 90rem, com margens de 16px no celular, 24px a partir de 640 px e 32px a partir de 1024 px. Abaixo de 1024 px a moldura vira uma barra azul de 56px (botão de menu, nome curto do condomínio, iniciais) e a navegação abre num painel lateral na placa, com o seletor "Visual" e a versão.

**Página.** Cabeçalho de página (título, descrição até 68ch, ações à direita, fio de 1px embaixo, 24px a 32px até o conteúdo), depois seções com título e fio, conteúdo 16px abaixo do fio, 40px entre seções e 48px entre colunas. O ritmo segue os passos de 4px do Tailwind: grupos apertados de 2px a 8px, separação generosa; meios passos (2px, 6px, 10px) só dentro de componentes.

**Layout "Prédio" (padrão).** Síndico: grade de duas colunas a partir de 1024 px, a fachada "O prédio" à esquerda com 60% da largura (3fr) e, à direita (mínimo 19rem), "Com você agora" (placa da unidade, morador, origem e há quanto tempo espera) e "o mês em números" (seletor de mês e pares rótulo · · · valor ligados por fio pontilhado); abaixo da dobra, "Diálogos recentes". Uma unidade escolhida na fachada abre o painel da unidade no alto da coluna direita. No celular, "Com você agora" vem primeiro, depois a fachada na largura toda. ODRCon: seletor de período (7, 30 ou 90 dias) no cabeçalho, a rua de prédios na largura toda com a legenda, depois "Precisam de atenção" (lista com bandeira) e "Em números" lado a lado, e a tabela de condomínios com busca, filtro de atenção e ordenação. No detalhe de um condomínio, a ODRCon vê a fachada compacta e "Em números" no topo.

**Layout "Padrão".** Síndico: faixa de quatro indicadores numa grade de células separadas por 1px de fio (1, 2 ou 4 colunas), depois "Diálogos por mês" e "Adesão", a tabela "Com você" e "Diálogos recentes". ODRCon: faixa de seis indicadores direto no chão com fio embaixo, "Diálogos por mês" e "Etapas dos diálogos", três colunas (atenção, com o síndico, suporte) e "Casos críticos".

**Responsivo.** Pontos de quebra do Tailwind: 640 px (margens), 1024 px (moldura, tabelas, alturas de controle), 1280 px (grades do "Padrão", detalhe do diálogo em duas colunas, nome na conta). Abaixo de 1024 px cada linha de tabela vira um bloco com o título da linha e pares "rótulo … valor". A fachada responde à própria moldura (container query): com 520px ou menos, ou com ponteiro de toque, cada andar tem pelo menos 32px de altura (44px de passo no toque) e a torre pode passar da altura da tela. Nada passa da largura da tela a 320 px nem com a letra do navegador em 32px: rótulos de botão, etiquetas, pares de valor e seletores quebram linha. Carregando, cada seção da visão geral só aparece quando a de cima já tem a altura final, e a fachada reserva a altura lembrada da última visita: a página não pula.

### Named Rules

**A Regra do Prédio Primeiro.** No layout "Prédio", a fachada (síndico) e a rua (ODRCon) são a estrutura da página; a grade de cartões com número grande existe só na visão geral do layout "Padrão", que o Hugo pediu como alternativa.

## Elevation & Depth

O sistema é plano. A profundidade vem de camadas de tom (`chao`, `superficie`, `superficie-2`) e de fios de 1px. Sombra só aparece no que de fato flutua sobre a página: menus, popovers, diálogos, painéis laterais, toasts, dicas de botão e a dica dos dados. Diálogos e painéis laterais sentam sobre o véu da placa (`veu`). Na fachada, `box-shadow` é ferramenta de desenho (a moldura interna da janela apagada, o aro duplo do caso "com você"), não elevação.

### Shadow Vocabulary

- **Sobreposição** (`box-shadow: 0 12px 32px -8px rgb(11 32 52 / 0.22), 0 2px 6px rgb(11 32 52 / 0.1)`): menus, popovers, diálogos, painéis laterais, toasts e dica de botão.
- **Dica de dados** (`box-shadow: 0 12px 28px -10px color-mix(in srgb, var(--tinta) 30%, transparent), 0 2px 6px color-mix(in srgb, var(--tinta) 10%, transparent)`): a dica que acompanha a fachada, a rua e os gráficos.

### Named Rules

**A Regra do Fio.** Regiões se separam por um fio de 1px (`fio`, ou `placa-fio` sobre a placa), nunca por sombra; o painel claro (`superficie`, fio e raio de 6px) tem um nível só, nunca painel dentro de painel.

## Shapes

Cantos pequenos e retos, como placa, esquadria e fio. Raio de 2px para etiquetas, placas de unidade, contadores, janelas, opções do seletor segmentado e caixa de seleção; 4px para botões, campos, itens de navegação e de menu e dica de botão; 6px para painéis, contêiner de tabela, avisos, diálogos, menus, toasts, documentos e estado vazio. O círculo fica para o avatar de iniciais (32px), os nós da linha do tempo (32px) e as marcas desenhadas da fachada (anel de diálogo, parafusos da plaqueta do bloco). Bordas sempre de 1px: contínua por padrão, tracejada na etiqueta de demonstração e no estado vazio, pontilhada no fio que liga rótulo e valor. A geometria do mundo é a do edifício: torres com cornija que passa 3px da fachada, janelas em grade ortogonal, em geral mais largas que altas; planta de lotes com juntas de 1px e rua interna tracejada; prédios da rua com porta, mastro e bandeira, todos apoiados numa linha de chão de 2px.

### Named Rules

**A Regra do Canto Pequeno.** Contêineres e controles não passam de 6px de raio; o círculo é do avatar, da linha do tempo e das marcas da fachada.

## Components

### Buttons

Firmes e de leitura imediata, sempre com o verbo da ação.

- **Shape:** cantos levemente arredondados (4px); 44px de altura abaixo de 1024 px e 40px acima; o pequeno tem 32px com mouse e 44px com ponteiro de toque (`pointer: coarse`); ícone de 18px (16px no pequeno) a 8px do rótulo, peso 500. Abaixo de 1024 px o rótulo quebra linha quando não cabe (texto grande, tela estreita); no computador fica numa linha.
- **Primary:** `marca` com texto `superficie`; hover e pressão em `marca-forte`.
- **Hover / Focus:** transição de cor em 150 ms; foco com anel de 2px `marca` a 2px de distância. Carregando, o ícone vira um indicador giratório e o rótulo continua legível na mesma cor; desativado, 55% de opacidade.
- **Secundário (variante padrão):** `superficie` com fio de 1px `fio-controle` e texto `tinta`; hover `superficie-2`, pressão `fio`.
- **Discreto:** só texto `marca`; hover `superficie-2`.
- **Perigo:** `critico` com texto `superficie`, só em confirmação de ação destrutiva, com o foco começando em "Cancelar".
- **Placa:** sobre a placa, fio de 1px `placa-fio` e texto `gravado`; hover `placa-2`.
- **Botão de ícone:** quadrado de 44px (40px no computador), o rótulo vira nome acessível e dica.

### Chips

- **Etiqueta de estado:** fundo claro do tom, texto do tom, ícone de 14px com traço 2,25, raio de 2px, 1px por 6px de folga, 0.875rem em 500. Situação do diálogo (`Estado`): "Aguardando resposta" (relógio, `pendente`), "Resposta em avaliação" (balão de resposta, `pendente`), "Proposta da SophIA" (balança, `info`), "Acordo" (círculo com visto, `acordo`), "Sem acordo" (círculo com x, `sem-acordo`). Aceite do convite: "Aceitou" (`acordo`), "Recusou" (`sem-acordo`), "Ainda não respondeu" (ampulheta, `pendente`), "Encerrado pela SophIA" (escudo, `critico`). Chamado: "Aberto" (`pendente`), "Em atendimento" (fone, `info`), "Resolvido" (`acordo`). Origem do caso com o síndico em etiqueta neutra; "Novo" em `marca` com faísca; motivo de atenção em `pendente` com bandeira.
- **Contador:** 24px de largura mínima, raio de 2px, 0.875rem em 600 com algarismos tabulares, até "99+": placa com texto gravado sobre fundo claro e no item ativo; branco gravado com texto azul sobre a placa. Leitores de tela ouvem a frase inteira ("3 casos esperando você").
- **Demonstração:** fio tracejado de 1px (`tinta-3`, ou `gravado-2` sobre a placa), frasco de 12px e "demonstração" em 0.8125rem. Abaixo de 1024 px, na barra do celular e em tabelas e listas, só o ícone (a palavra continua para leitores de tela, e a dica diz "Condomínio de demonstração: dados fictícios"); a partir de 1024 px, a etiqueta inteira, menos em coluna estreita (os condomínios de cada síndico na lista de síndicos, a lateral do chamado, a lista de atenção do "Padrão"), onde fica só o ícone para não empurrar o nome para várias linhas. Fica colada à última palavra do nome do condomínio. Na rua de prédios, o frasco (só o ícone) vai colado à última palavra do nome curto e a legenda explica "Frasco: condomínio de demonstração"; todo total que soma condomínios de demonstração diz quantos são.

### Cards / Containers

- **Corner Style:** 6px.
- **Background:** seção plana (padrão) direto no `chao`; seção em painel na `superficie`.
- **Shadow Strategy:** nenhuma (ver Elevation & Depth).
- **Border:** fio de 1px `fio`.
- **Internal Padding:** 16px no celular e 20px no computador; células de tabela 16px por 12px.
- **Tabela:** no computador, contêiner `superficie` com fio e raio de 6px; cabeçalho de 44px em `superficie-2` com rótulos de 0.875rem em 600 `tinta-2` e setas de ordenação; linhas separadas por fio, a linha inteira é o link (hover `chao`), linha nova em `marca-fundo` a 45%. Abaixo de 1024 px, blocos empilhados: o rótulo de cada valor é texto visível escondido de leitores de tela (o cabeçalho da tabela continua exposto), o valor desce para a linha de baixo quando não cabe ao lado do rótulo, e não há botões de ordenar (a ordenação, quando existe, fica num seletor "Ordenar por").
- **Aviso em linha:** fundo claro do tom, fio de 1px no tom a 35%, ícone de 20px no tom, texto `tinta`, raio de 6px, 12px por 16px; erro é anunciado como alerta.
- **Documento:** `superficie`, fio e raio de 6px, texto em até 58ch com a folga por fora, título com botão "Imprimir"; na impressão só o documento vai para o papel.
- **Estado vazio:** fio tracejado `fio-controle` a 70%, ícone de 32px `tinta-3`, título que diz o que está vazio com as palavras do produto, descrição que ensina o próximo passo e a ação que resolve.
- **Pares rótulo e valor:** em grade (dados cadastrais, com fios), pontilhados (rótulo `tinta-2` · · · valor em 1.0625rem 600 alinhado à direita, linhas de 36px; o rótulo ocupa até 60% da linha e só quebra quando é longo, o valor encolhe e quebra, e o número nunca se parte) ou empilhados (metadados).

### Inputs / Fields

- **Style:** fio de 1px `fio-controle`, fundo `superficie`, raio de 4px, 44px de altura (40px no computador), 12px de folga lateral; hover com fio `tinta-2`; placeholder `tinta-2`.
- **Focus:** fio em `marca` e anel de 2px `marca` colado ao campo.
- **Error / Disabled:** erro com fio `critico` e mensagem em `critico` 500 com ícone de alerta, ligada ao campo por `aria-describedby`; somente leitura e desativado em `superficie-2` com texto `tinta-2`. Rótulo em 0.9375rem 500 e ajuda em `tinta-2` entre rótulo e campo; campo sem "(opcional)" é obrigatório e, dentro de um formulário, é exposto como obrigatório a leitores de tela (filtros não). Quando o envio falha na validação, o foco vai para o primeiro campo com erro.
- **Seleção e caixa:** select nativo com chevron `tinta-2`; caixa de 20px com raio de 2px, marcada em `marca` com visto branco, e o rótulo inteiro como alvo de 44px.

### Navigation

- **Barra lateral na placa:** a navegação "Principal" da página (`nav`, não um `aside`). Marca (símbolo de prédio com janelas acesas e apagadas, "ODRCon" em 1.0625rem 700 e o nome da área em `gravado-2`) num topo de 64px com fio; itens de 44px (40px no computador), raio de 4px, ícone de 18px e rótulo de 0.9375rem. Inativo em `gravado-2`, hover `placa-2` com texto `gravado`; o item atual vira uma placa branca com texto azul em 600, como andar aceso no painel do elevador. "Minha conta" e "Sair" no pé, separados por fio.
- **Barra superior na placa:** nome do condomínio em 1.0625rem 600 `gravado`, cidade em `gravado-2` quando cabe, etiqueta de demonstração; troca de condomínio num menu quando há mais de um; seletor "Visual"; menu da conta com avatar de iniciais (32px, branco com texto azul) e o nome a partir de 1280 px.
- **Celular:** barra de 56px na placa; a navegação abre num painel lateral na placa, vindo da esquerda, com "Fechar menu" no topo (recebe o foco ao abrir). Tocar na página atual também fecha o painel.
- **Abas:** sublinhado de 2px `marca` na aba ativa, 44px de altura, texto `tinta-2` que vira `tinta`.
- **Atalhos:** link "Pular para o conteúdo" no primeiro foco e o nome da página nova anunciado a leitores de tela quando a página define o título (nas páginas de detalhe, depois que os dados chegam); o título genérico do painel nunca é anunciado.
- **Alto contraste:** com `forced-colors: active`, o item atual da navegação e a opção escolhida de um seletor segmentado usam `Highlight`/`HighlightText` (`forced-color-adjust: none`), para o estado não depender da cor do fundo.

### Seletor de visual

Grupo de rádio segmentado "Visual: Prédio | Padrão" (ícones de prédio e de grade): fio de 1px e 2px de folga em volta; as setas do teclado mudam a opção. Sobre a placa: contorno `placa-fio`, opções em `gravado-2`, escolhida em branco gravado com texto azul. Sobre fundo claro: contorno `fio-controle`, escolhida na placa com texto gravado. A escolha fica guardada no navegador por área, e "Prédio" é o padrão.

### Escolha de quantidade e caixas de nome

Para contar blocos e casas no cadastro de unidades, sem digitar: um seletor segmentado de atalhos ("0 · 1 · 2 · 3 · 4 · Personalizado" para blocos; "10 · 20 · 30 · 50 · Personalizado" para casas), com opções de um algarismo quadradas (32px no mouse, 44px no toque) e o nome inteiro para leitores de tela ("3 blocos"). Casas começam sem opção escolhida: a primeira recebe o Tab, e salvar sem escolher marca o grupo com fio `critico` e leva o foco a ele. "Personalizado" abre ao lado um campo curto com a palavra da unidade e o limite ("[ 12 ] blocos até 26"), já preenchido com o atalho que estava escolhido; até 26 blocos e 300 casas. Escolhida a quantidade, aparece uma caixa por bloco ou casa, lida como a placa final: prefixo "Bloco" ou "Casa" em `tinta-2` 0.875rem e o nome em `placa-numero`, com o padrão da posição como placeholder em peso normal (A, B, C… e 1, 2, 3…); em branco vale o padrão. Grade de colunas de pelo menos 6.75rem, 8px de vão; acima de 30 caixas a lista rola dentro de um fio `fio` de raio 6px com 24rem de altura, que corta a linha seguinte no meio para mostrar que continua. Nome repetido ou fora do formato marca a caixa com fio `critico` e uma mensagem só, embaixo, que diz qual caixa e quantas mais conferir. A prévia do prédio troca o estado vazio por "Falta acertar as unidades" enquanto houver erro.

### Fachada

A assinatura do síndico: o prédio dele, unidade por unidade.

- **Estrutura:** cada torre é um bloco na placa com cornija de 4px (`placa-2`) que passa 3px para cada lado, plaqueta "BLOCO A" com dois parafusos, coluna fixa de 28px com os números de andar e a linha dos finais embaixo de um fio `placa-fio`; a rua é uma linha de 2px `fio-controle` sob os blocos. As janelas enchem a moldura de 24px a 64px de largura (48px na versão compacta), e no computador nunca ficam mais de 2,2 vezes mais largas que altas (a torre mais estreita fica centralizada); abaixo do mínimo a moldura rola na horizontal e a coluna dos andares cobre as janelas que passam por baixo. Com mouse, de um andar ao outro há pelo menos 24px, também na versão compacta. Condomínio de casas vira planta de lotes; unidades fora da grade viram uma lista de placas com uma janela de amostra.
- **Dados no preenchimento:** acesa (`luz`) é unidade com morador cadastrado; apagada (`janela-apagada` com moldura interna de 1px) é unidade sem morador cadastrado; desativada é `placa-2` com padrão de tijolos; hachura diagonal marca onde não existe unidade.
- **Marcas por forma:** anel central de 2px (7px a 13px), em azul sobre a janela acesa e em branco sobre a apagada, é unidade em diálogo; aro duplo (2px de placa e 2px de branco gravado) com o canto superior direito recortado é caso com o síndico ("Com você"; para a ODRCon, "Aguardando o síndico"); na casa, o mesmo caso é aro com uma flâmula branca no mastro. Unidade selecionada ganha cantoneiras brancas por fora do aro, as outras luzes baixam e o número do andar e o final dela acendem como plaquinhas âmbar.
- **Legenda:** embaixo, com contagem e uma amostra desenhada de cada marca sobre um pedaço de placa.
- **Interação:** grade navegável pelas setas, Enter ou Espaço escolhe; cada unidade tem rótulo acessível completo e a dica de dados no hover ou foco; hover clareia a janela (brilho 1,18); foco com anel `luz` de 2px a 4px de distância. Quando a página escolhe unidades (síndico), cada unidade é um botão dentro da célula da grade, com `aria-selected` na célula e `aria-expanded`/`aria-controls` apontando o painel da unidade; a escolha é anunciada ("Unidade 2004 aberta ao lado: 1 diálogo em andamento.") e, no celular, o foco vai para o título do painel. Quando é só para olhar (ODRCon), a célula recebe o foco, sem botão.
- **Toque:** com ponteiro de toque, janela de pelo menos 32 × 32px e passo de 44px entre andares (vão de 12px; o alvo cobre metade do vão em volta); a moldura rola de lado em vez de apertar. Com moldura de 520px ou menos, cada andar tem pelo menos 32px de altura.
- **Movimento:** as janelas nascem apagadas e acendem dois quadros depois que os dados chegam, com transição de 200 ms em `cubic-bezier(0.16, 1, 0.3, 1)`; as plaquinhas acendem no mesmo tempo. Com movimento reduzido, sem transição.

### Rua de prédios

A assinatura da ODRCon: a carteira como uma rua. Cada condomínio é um prédio na placa sobre a mesma linha de chão de 2px. A altura segue a raiz quadrada do número de unidades (de 46px a 188px; 148px abaixo de 640 px), a largura fica entre 46px e 76px, as janelas acesas são a fração da adesão (pelo menos uma acesa e uma apagada fora de 0% e 100%), e há uma porta na base. Motivo de atenção levanta uma bandeira âmbar-terra (`pendente`) num mastro `tinta-2`. Embaixo, o nome curto em até duas linhas equilibradas (0.8125rem) e "NN% de adesão" (0.75rem, `tinta-2`). Hover clareia o prédio (brilho 1,35) e sublinha o nome; cada prédio é um link para o condomínio (abre em outra aba), com o nome acessível começando pelo texto visível ("Costa Serena, 58% de adesão. Condomínio Edifício Costa Serena (demonstração): …"). Legenda: "Altura: número de unidades", "Janelas acesas: adesão", "Bandeira: precisa de atenção" e, quando há, "Frasco: condomínio de demonstração". As janelas acendem em 200 ms, como na fachada.

### Gráficos e indicadores

- **Série mensal:** por mês, uma coluna de abertos (azul derivado de `marca`) ao lado de uma coluna empilhada de acordos (verde) e sem acordo (ferrugem); eixo em 0.75rem `tinta-2` (a segunda linha, com o ano ou "em curso", em 0.6875rem `tinta-2`, nunca `tinta-3`), grade de 1px `fio`, base `fio-controle`, mês corrente em negrito com "em curso". O texto dos gráficos é em rem e acompanha o tamanho de letra do navegador.
- **Funil e barras:** etapas numa rampa ordinal de `marca` com valor e percentual; barras de categoria e de situação sempre com rótulo e valor visíveis.
- **Indicador:** rótulo `tinta-2`, valor em Indicador, variação com seta colorida pelo sentido (bom em `acordo`, ruim em `sem-acordo`) seguida de "· melhora" ou "· piora" em 600, visível e falado, para a cor não ser o único sinal; detalhe em Caption e histórico em barrinhas `fio-controle` com a última em `marca`. Na variante em linha, rótulo · · · valor com fio pontilhado.
- **Dica de dados:** `superficie`, fio de 1px, raio de 6px, sombra de dica de dados, 0.8125rem, até 19rem de largura.

### Detalhe do diálogo

A apresentação com privacidade.

- **Cabeçalho:** "Diálogo" com o par de placas de porta em tamanho grande ("B-902 → B-1002", ou a placa azul "Síndico"), a linha "Entre vizinhos · aberto em … · encerrado em …" e a etiqueta de estado (mais origem e "Novo").
- **Aviso:** quando o síndico não é parte, um aviso informativo com cadeado, até 72ch: "A conversa é privada entre os moradores e a SophIA. Você acompanha o andamento, o termo de aceite e, quando há acordo, o termo de acordo."
- **Coluna principal (até 72ch):** o termo de acordo como documento imprimível quando há acordo; sem ele, um estado vazio que explica quando o termo aparece. Nunca a reclamação original nem a conversa.
- **Coluna lateral "Andamento do diálogo":** termo de aceite (as duas partes com placa, papel, etiqueta de aceite e data, e "Ler os N itens do termo"), linha do tempo descrita como "Só os passos e os horários, sem o que foi dito." (nós redondos de 32px com ícone no tom, ligados por fio) e os diálogos ligados.
- **Quando o síndico é parte:** "O que foi dito a você" vem primeiro no celular, e um aviso de cuidado com o celular ("É a sua vez de responder") manda responder pela SophIA no WhatsApp; o painel só acompanha.
- **Na ODRCon:** casos críticos mostram só a categoria e a contagem; o relato não aparece.

### Diálogos, menus e avisos

Diálogo modal só quando a tarefa precisa interromper ou proteger o foco (confirmar uma remoção, mostrar a senha temporária uma vez): `superficie`, fio, raio de 6px, sombra de sobreposição, cabeçalho e rodapé separados por fio, ação principal por último. Ao fechar, o foco volta a quem abriu o diálogo ou, se esse elemento sumiu, ao título da região que ficou; confirmação destrutiva é `alertdialog`, com o foco começando em "Cancelar". Formulário que abre no lugar de um botão (sem diálogo) recebe o foco no primeiro campo e o devolve ao botão ao cancelar ou salvar. Menus e popovers seguem a mesma superfície, com itens de 44px (40px no computador) e hover `superficie-2`; pelo teclado, o item destacado ganha o anel por dentro. Toasts confirmam o que já aconteceu, no canto inferior direito, por 5 segundos, na região "Avisos (F8)"; erro que pede ação fica na tela. Entradas em 160 ms (opacidade e 4px de subida), saídas em 120 ms, véu em 180 ms, painel lateral desliza em 240 ms.

### Login

A partir de 1024 px, duas metades: na placa (6fr), a marca, o título em branco gravado, a frase em `gravado-2` (até 46ch) e a arte de prédios com janelas acesas e apagadas sobre uma linha de rua; no chão (5fr), o formulário em até 24rem, o botão primário "Entrar" na largura toda, os links de ajuda em `marca` e a versão em 0.75rem. No celular, a placa vira um cabeçalho sem a arte. A placa é o banner da página. Quem provavelmente já entrou (o navegador lembra a área, nunca a sessão) vê o esqueleto do painel, com a barra na placa, enquanto a sessão é conferida, em vez do formulário que piscaria antes do redirecionamento. Uma página para o síndico, outra para a equipe.

### Foco e teclado

Anel de 2px a 2px de distância em todo elemento focável: `marca` sobre fundo claro e `luz` sobre a placa; a cor do anel fica no lugar antes do foco para não animar a partir da cor do texto. Campos usam anel colado e fio `marca`; abas e linhas de tabela desenham o anel por dentro; janelas da fachada, a 4px. O foco e as âncoras param 8px abaixo da barra superior fixa (`scroll-padding-top` de 64px, e 72px a partir de 1024 px), para nada focado ficar escondido sob ela. Filtros, busca, ordenação e abas gravados na URL não levam a página de volta ao topo. A seleção de texto, o cursor, as barras de rolagem e o sublinhado (1px, a 0,2em) também levam a paleta.

## Do's and Don'ts

### Do:
- **Faça** cada número de unidade, andar e final em `placa-numero` (Archivo a 75% de largura, 600, algarismos tabulares), numa plaquinha clara com fio de 1px ou gravado na placa.
- **Faça** cada estado com o rótulo do contrato, o texto do tom sobre o fundo claro do tom e o ícone: relógio e balão de resposta em `pendente`, balança em `info`, visto em `acordo`, x em `sem-acordo`.
- **Faça** a separação de regiões com título de seção e fio de 1px (`fio`), conteúdo direto no `chao`; use o painel claro (`superficie`, fio, 6px) com um nível só.
- **Faça** as marcas de dado por forma, além da cor: anel para unidade em diálogo, aro com canto recortado para caso com o síndico, tijolos para unidade desativada, hachura onde não há unidade, bandeira para motivo de atenção.
- **Faça** alvos de 44px com ponteiro de toque (40px nos controles do computador) e andares da fachada com passo de 44px no toque e pelo menos 32px em moldura estreita.
- **Faça** o foco visível com anel de 2px: `marca` sobre fundo claro, `luz` sobre a placa.
- **Faça** a luz acender com transição de 200 ms em `cubic-bezier(0.16, 1, 0.3, 1)` depois que os dados chegam, e desligue a transição com movimento reduzido.
- **Faça** o dado de demonstração identificável com a etiqueta tracejada "demonstração" colada ao nome do condomínio.
- **Faça** o aviso de privacidade com cadeado no topo do detalhe de um diálogo em que o síndico não é parte, e mostre a linha do tempo só com passos e horários.

### Don't:
- **Não** use `luz` ou `luz-suave` em botão, link, etiqueta de estado ou destaque: a luz âmbar é só janela acesa, seleção na fachada, foco sobre a placa, seleção de texto, símbolo da marca e arte do login.
- **Não** confunda a luz (`luz`) com o âmbar-terra (`pendente`): a primeira é adesão, o segundo é espera e atenção.
- **Não** use `critico` fora de caso crítico, erro e ação destrutiva.
- **Não** use sombra para separar regiões ou levantar cartões: `shadow-sobreposicao` só em menu, popover, diálogo, painel lateral, toast e dica de botão.
- **Não** ponha painel dentro de painel, nem monte a página como grade de cartões com número grande fora da visão geral do layout "Padrão".
- **Não** use cor fora dos tokens: a paleta padrão do Tailwind foi removida.
- **Não** use a largura condensada em texto corrido, títulos ou botões.
- **Não** use `tinta-3` em texto pequeno de peso normal: 4,35:1 sobre o chão só serve a texto grande, negrito ou ícone.
- **Não** mostre ao síndico a conversa, a reclamação original ou trechos dela num diálogo entre vizinhos, nem o relato dos casos críticos à ODRCon.
- **Não** arredonde contêineres e controles além de 6px.
