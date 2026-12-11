# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Stack

Pendente de confirmação do Hugo. Proposta: Spring Boot 4.1 + Thymeleaf + Spring Security + JDBC (Java 25), o mesmo stack do bot do WhatsApp, servido em Docker na porta 8091 do Mac mini.

## Users

- **Síndico** de um condomínio atendido pela ODRCon (morador ou síndico profissional, idade variada), abrindo o painel no computador ou no celular entre outras tarefas. Quer saber o que foi delegado a ele (diálogos direcionados ao síndico e os levados a ele quando os vizinhos não chegaram a acordo), ter uma visão geral das mediações que a SophIA está conduzindo no prédio, consultar as regras do condomínio e falar com a ODRCon quando precisar.
- **Equipe da ODRCon** (papel `gerente_plataforma` no banco), que administra a carteira de condomínios atendidos. Quer acompanhar uso e adoção, taxa de sucesso das mediações, achar os condomínios que precisam de atenção e atender os chamados de suporte dos síndicos.

## Product Purpose

A ODRCon media conflitos entre condôminos com uma IA, a SophIA, pelo WhatsApp e pelo portal, para que nem todo atrito chegue ao síndico. Este painel é a janela de gestão dos dois lados: o síndico enxerga o resultado das mediações do seu condomínio sem ler as conversas privadas, e a ODRCon enxerga a operação inteira. Sucesso: o síndico confia no que a SophIA faz sem precisar acompanhar cada caso, e a ODRCon sabe onde agir.

## Positioning

A mediação acontece entre os próprios vizinhos e a SophIA; o síndico só entra quando é chamado. O painel mostra resultados, prazos e compromissos assumidos, nunca a conversa: é isso que permite ao morador falar com franqueza e ao síndico confiar no processo.

## Operating Context

- Os dados vêm da réplica local do Supabase da ODRCon (`~/Codigos/odrcom-local`), o mesmo banco onde o bot do WhatsApp grava os casos (`requerimentos`, `conversas`, `documentos`, `condominios`).
- Roda no Mac mini e é exposto pelo Cloudflare Tunnel já existente (rota a ser criada pelo Hugo no painel da Cloudflare).
- Trabalho de faculdade em squad para a ODRCon; o mentor acompanha os commits.
- O síndico responde aos casos pelo WhatsApp com a SophIA; o painel é de consulta, não de mediação.

## Capabilities and Constraints

- **Privacidade (confirmado pelo Hugo):** nos diálogos entre vizinhos, o síndico vê unidades, datas, situação e o termo de aceite (quem aceitou participar e quando). Quando há acordo, vê também o termo de acordo, que diz do que se tratava. Nunca vê a reclamação original nem a conversa.
- Nos casos delegados a ele (direcionados ao síndico ou levados após um diálogo sem acordo), o síndico é parte e vê o que foi endereçado a ele.
- Uma página de login para o síndico e outra para a ODRCon.
- Suporte: chamados dentro do painel, dos dois lados, e atalho para o WhatsApp da ODRCon (+55 79 99815-0492, o número público do site deles).
- As situações e o "houve acordo" seguem exatamente as regras que o bot usa (`EstadoCaso`).
- O bot ainda não grava o aceite do termo: o painel deduz do caso (quem abriu aceitou; o vizinho aceitou se respondeu).
- O código do portal da ODRCon não é nosso: só leitura.

## Brand Commitments

- Nomes: **ODRCon** (empresa e plataforma) e **SophIA** (a IA).
- Pedido explícito do Hugo: cores sérias, adequadas a um painel de condomínio.
- O portal da ODRCon usa um azul-marinho profundo como cor institucional ("Deep ODR Blue", `hsl(214 90% 25%)`).
- Interface em português do Brasil.

## Evidence on Hand

- Dados reais: o condomínio de teste "Recanto das Mangueiras", com os casos que o Hugo cria pelo WhatsApp.
- Dados de demonstração: condomínios, moradores, casos e chamados fictícios gerados por `tools/gerar_demo.py`, para a visão da ODRCon. São sintéticos e precisam ser identificáveis como tal; nada de clientes, depoimentos ou números de mercado inventados.

## Product Principles

1. A conversa é dos moradores. Tudo o que o painel mostra precisa ser útil sem revelar o que foi dito.
2. O que exige ação vem primeiro: o que está com o síndico, o chamado sem resposta, o condomínio parado.
3. Números honestos: cada métrica é calculada do banco com as mesmas regras do bot, e dado de demonstração é rotulado.
4. Familiar antes de surpreendente: síndicos não são usuários de software; cada tela deve ser óbvia na primeira visita.

## Accessibility & Inclusion

Público de idade variada, muitas vezes no celular: texto confortável, contraste AA, alvos de toque generosos e nada que dependa só de cor para ser entendido.
