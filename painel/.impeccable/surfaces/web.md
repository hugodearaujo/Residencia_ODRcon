---
version: 1
slug: "web"
primary_target: "web"
related_targets: []
---

# Painel ODRCon (síndico e equipe ODRCon)

Escopo: o aplicativo web inteiro em `web/` (área do síndico e área da ODRCon). Modo: Operate.
Público e tarefa: ver PRODUCT.md. Telas de consulta e de cadastro; a mediação acontece no WhatsApp.
Restrições: privacidade da conversa (docs/contrato-api.md), português do Brasil, celular e computador.
Pedido do Hugo: dois layouts selecionáveis no próprio site, "Prédio" (padrão inicial) e "Padrão" (o painel administrativo clássico); a troca muda a visão geral das duas áreas e o topo do detalhe do condomínio da ODRCon. Listas, detalhes e formulários são os mesmos nos dois.

## Direction contract

THESIS: O condomínio é um prédio, não uma planilha. A primeira tela do síndico é a fachada do próprio prédio, unidade por unidade, com o que exige ação marcado nela; a ODRCon vê a carteira como uma rua de prédios. Recusa a grade de cartões com número grande como estrutura de página, que só existe no layout "Padrão" porque o Hugo pediu.

OWN-WORLD: Sinalização predial. Azul-marinho de placa de acrílico (a cor da ODRCon) na barra lateral e no topo, com texto branco gravado; numerais de unidade em Archivo de largura condensada, como placa de porta; chão de concreto claro e frio; divisões por fios de 1px, sem sombras decorativas; a única cor "acesa" é a luz âmbar-quente de janela (unidade com morador cadastrado); estados sóbrios: verde-conta para acordo, âmbar-terra para pendente, ferrugem para sem acordo, vermelho só para crítico.

STORY: O síndico entra, vê o prédio aceso onde a SophIA já chegou, enxerga de relance o que está com ele (marcado na fachada e listado ao lado) e só desce para a lista quando quer detalhe. A ODRCon vê quais prédios da rua estão acesos, quais estão apagados e quais levantaram a bandeira de atenção, e entra no condomínio para agir.

FIRST VIEWPORT: Síndico, layout Prédio: barra superior com o nome do condomínio (e troca de condomínio quando houver mais de um), seletor de visual e menu da conta; à esquerda a fachada (andares x finais, cerca de 60% da largura; casas como planta de lotes); à direita "Com você agora" com idade e origem de cada caso e, abaixo, o mês em números com fios pontilhados ligando rótulo e valor; abaixo da dobra, os diálogos recentes. ODRCon, layout Prédio: a rua de prédios na largura toda (altura = unidades, janelas acesas = adesão, bandeira = motivo de atenção), filtros acima, tabela de condomínios abaixo.

FORM: "O prédio", candidato 1 da minha lista ordenada, escolhido pelo Hugo na carta IMPECCABLE'S PICK; o padrão da categoria entra como layout alternativo selecionável, por pedido explícito dele. seed:f40ff3f33e6b6fcf

FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance

EMENDA (13/11/2026, pedido do Hugo: "usar o shadcn ui ... mantendo a harmonia do site"): o mundo continua o mesmo (placa, luz âmbar só como dado, Archivo e numerais de placa, fachada e rua como estrutura do Prédio), com o acabamento do shadcn/ui no lugar do anterior. A moldura passa a ser a barra lateral na placa em modo inset (o conteúdo num painel claro arredondado; sem a barra superior azul), as regiões viram cartões brancos sobre o chão com sombras suaves e cantos de até 12 px, o login é um cartão com a placa de um lado, e o seletor "Visual" fica no cabeçalho das páginas em que age. Detalhes em docs/visual-shadcn.md e no DESIGN.md; onde o OWN-WORLD acima diz "no topo" ou "sem sombras decorativas", vale esta emenda.

Assinatura: a fachada (síndico) e a rua de prédios (ODRCon); acender uma janela é o único movimento autoral (transição de 200 ms na luz quando os dados chegam ou o filtro muda).
Pendências: ícones de lucide; o texto do termo de aceite é rascunho e pode mudar com a ODRCon.
