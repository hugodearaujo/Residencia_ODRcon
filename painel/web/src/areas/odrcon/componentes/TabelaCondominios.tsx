// Tabela da carteira: busca, filtro pelo nível de atenção e ordenação, tudo guardado na URL.
// Usada na página Condomínios e embaixo da rua de prédios na visão geral.

import { Building2, FilterX, Plus } from 'lucide-react'
import { useId, useMemo, useRef } from 'react'
import { useCondominios } from '@/api/odrcon'
import type { CondominioLinha } from '@/api/tipos'
import {
  Button,
  ButtonLink,
  EmptyState,
  ErrorState,
  RelativeTime,
  Select,
  Table,
  type Coluna,
  type Ordenacao,
} from '@/components/ui'
import { cx } from '@/lib/cx'
import { formatarNumero, formatarPercentual, pluralizar } from '@/lib/formato'
import { useFiltrosUrl } from '@/lib/url'
import { amostraAcordo90d, taxaAcordoConfiavel, textoAcordo90d } from './amostra'
import {
  MotivosAtencao,
  ROTULO_NIVEL,
  motivosFalados,
  nivelDoCondominio,
  pesoAtencao,
  type NivelAtencao,
} from './atencao'
import {
  Cabecalho,
  CampoBusca,
  Contagem,
  Filtro,
  NomeCondominio,
  ValorComDetalhe,
  instante,
  mesDesde,
  normalizar,
  textoLocal,
} from './comum'
import { alternarOrdem, escreverOrdem, lerOrdem, ordenar, type ChaveOrdem } from './ordenacao'
import { SeletorOrdem } from './SeletorOrdem'

const ORDEM_PADRAO: Ordenacao = { coluna: 'atencao', direcao: 'desc' }

const NIVEIS: NivelAtencao[] = ['agir', 'acompanhar', 'crescimento']

/** "agir" | "acompanhar" | "crescimento" da URL; qualquer outra coisa é "todos" (''). */
function lerNivel(texto: string): NivelAtencao | '' {
  return (NIVEIS as string[]).includes(texto) ? (texto as NivelAtencao) : ''
}

/** Sem síndico vem antes de "nunca acessou", que vem antes do acesso mais antigo. */
function acessoDoSindico(c: CondominioLinha): number {
  if (c.sindicos.length === 0) return -1
  return instante(c.ultimoAcessoSindico) ?? 0
}

const CHAVES: ChaveOrdem<CondominioLinha>[] = [
  { id: 'atencao', rotulo: 'Nível de atenção', valor: (c) => pesoAtencao(c.motivosAtencao), padrao: 'desc', tipo: 'numero' },
  { id: 'nome', rotulo: 'Nome', valor: (c) => c.nome, padrao: 'asc', tipo: 'texto' },
  { id: 'desde', rotulo: 'Entrada na carteira', valor: (c) => instante(c.desde), padrao: 'desc', tipo: 'data' },
  { id: 'unidades', rotulo: 'Unidades', valor: (c) => c.unidades, padrao: 'desc', tipo: 'numero' },
  { id: 'moradores', rotulo: 'Moradores', valor: (c) => c.moradores, padrao: 'desc', tipo: 'numero' },
  { id: 'adesao', rotulo: 'Adesão', valor: (c) => c.adesao, padrao: 'desc', tipo: 'numero' },
  { id: 'dialogos', rotulo: 'Diálogos em 30 dias', valor: (c) => c.dialogos30d, padrao: 'desc', tipo: 'numero' },
  { id: 'por100', rotulo: 'Diálogos por 100 unidades', valor: (c) => c.por100Unidades30d, padrao: 'desc', tipo: 'numero' },
  // Com poucos encerrados a taxa não entra na ordem (vai para o fim, com as vazias).
  { id: 'acordo', rotulo: 'Acordo em 90 dias', valor: taxaAcordoConfiavel, padrao: 'desc', tipo: 'numero' },
  { id: 'aguardando', rotulo: 'Aguardando o síndico', valor: (c) => c.aguardandoSindico, padrao: 'desc', tipo: 'numero' },
  { id: 'chamados', rotulo: 'Chamados abertos', valor: (c) => c.chamadosAbertos, padrao: 'desc', tipo: 'numero' },
  { id: 'sindico', rotulo: 'Último acesso do síndico', valor: acessoDoSindico, padrao: 'asc', tipo: 'data' },
]

const valorDe = (id: string) => CHAVES.find((c) => c.id === id)?.valor

function detalhesCondominio(c: CondominioLinha): string {
  return [textoLocal(c.cidade, c.uf), pluralizar(c.unidades, 'unidade', 'unidades'), `desde ${mesDesde(c.desde)}`]
    .filter(Boolean)
    .join(' · ')
}

/** Rótulo do link da linha: tudo o que a célula mostra, numa frase, com o nível de cada motivo. */
function rotuloLinha(c: CondominioLinha): string {
  const nome = `${c.nome}${c.demo ? ' (demonstração)' : ''}`
  const atencao = c.motivosAtencao.length ? `. ${motivosFalados(c.motivosAtencao)}` : ''
  return `${nome}, ${detalhesCondominio(c)}${atencao}`
}

/**
 * Célula do condomínio em até três linhas: o nome (a marca de demonstração só no ícone, com a dica
 * e o texto para leitores de tela, para o nome caber numa linha), a cidade com as unidades e a
 * entrada na carteira, e os motivos de atenção do mais urgente ao menos.
 */
function CelulaCondominio({ c }: { c: CondominioLinha }) {
  // block + text-left: em blocos a célula principal vira título alinhado à esquerda.
  // As linhas de apoio são inline-block para o sublinhado do link (hover) ficar só no nome.
  return (
    <span className="block text-left">
      <NomeCondominio nome={c.nome} demo={c.demo} compacta />
      <span className="mt-0.5 inline-block w-full text-sm font-normal text-muted-foreground">{detalhesCondominio(c)}</span>
      {c.motivosAtencao.length > 0 && (
        <span className="mt-1.5 inline-block w-full font-normal">
          <MotivosAtencao motivos={c.motivosAtencao} curtos decorativo />
        </span>
      )}
    </span>
  )
}

function CelulaSindico({ c }: { c: CondominioLinha }) {
  if (c.sindicos.length === 0) return <span className="font-medium text-pendente">Sem síndico</span>
  const nomes = c.sindicos.length === 1 ? c.sindicos[0].nome : `${c.sindicos[0].nome} e mais ${c.sindicos.length - 1}`
  return (
    <ValorComDetalhe
      empilhar
      valor={nomes}
      detalhe={
        c.ultimoAcessoSindico ? (
          <>
            acessou <RelativeTime em={c.ultimoAcessoSindico} className="whitespace-nowrap" />
          </>
        ) : (
          <span className="font-medium text-pendente">nunca acessou</span>
        )
      }
    />
  )
}

function CelulaAcordo({ c }: { c: CondominioLinha }) {
  const { valor, curto } = textoAcordo90d(amostraAcordo90d(c), c.taxaAcordo90d)
  if (curto) return <ValorComDetalhe valor={valor} detalhe={curto} apagado />
  return <span className={cx(c.taxaAcordo90d === null && 'text-muted-foreground')}>{valor}</span>
}

// Classes só do modo tabela: a Table vira blocos quando o espaço dela é menor que LARGURA_TABELA
// (container query `/tabela`, e não a largura da janela; a barra lateral aberta também conta).

/** Colunas de número: folga menor dos lados, para sobrar largura ao condomínio e ao síndico. */
// w-[1%]: as colunas de número ficam com a largura do próprio conteúdo; a sobra vai para o condomínio.
const NUMERO = '@min-[80rem]/tabela:w-[1%] @min-[80rem]/tabela:px-1.5'

/**
 * Linha de apoio de uma coluna de número ("147 moradores", "10,6 por 100 unid."): numa linha só
 * quando a tabela tem folga (a partir de 64rem de largura); mais estreita, quebra nos espaços.
 */
const inteira = (texto: string) => <span className="@min-[64rem]/condominios:whitespace-nowrap">{texto}</span>

/**
 * Largura que a tabela pede, em rem: com menos espaço (1024 px com a barra aberta, celular) ela
 * vira blocos. Precisa ser a mesma das classes `@min-[57rem]/condominios` daqui (a ordem por
 * seletor só existe em blocos).
 */
const LARGURA_TABELA = 57

const COLUNAS: Coluna<CondominioLinha>[] = [
  {
    id: 'nome',
    cabecalho: 'Condomínio',
    principal: true,
    ordenarPor: valorDe('nome'),
    // A coluna que mais precisa de largura: o nome, a cidade e os motivos, cada um numa linha.
    className: '@min-[80rem]/tabela:min-w-[12rem]',
    celula: (c) => <CelulaCondominio c={c} />,
  },
  {
    id: 'adesao',
    cabecalho: 'Adesão',
    alinhar: 'direita',
    ordenarPor: valorDe('adesao'),
    className: NUMERO,
    celula: (c) => (
      <ValorComDetalhe
        valor={formatarPercentual(c.adesao)}
        apagado={c.adesao === null}
        detalhe={inteira(pluralizar(c.moradores, 'morador', 'moradores'))}
      />
    ),
  },
  {
    id: 'dialogos',
    cabecalho: <Cabecalho linha1="Diálogos" linha2="30 dias" direita />,
    rotuloMobile: 'Diálogos em 30 dias',
    alinhar: 'direita',
    ordenarPor: valorDe('dialogos'),
    className: NUMERO,
    celula: (c) => (
      <ValorComDetalhe
        valor={<Contagem valor={c.dialogos30d} />}
        detalhe={c.por100Unidades30d === null ? undefined : inteira(`${formatarNumero(c.por100Unidades30d, 1)} por 100 unid.`)}
      />
    ),
  },
  {
    id: 'acordo',
    cabecalho: <Cabecalho linha1="Acordo" linha2="90 dias" direita />,
    rotuloMobile: 'Acordo em 90 dias',
    alinhar: 'direita',
    ordenarPor: valorDe('acordo'),
    className: NUMERO,
    celula: (c) => <CelulaAcordo c={c} />,
  },
  {
    id: 'aguardando',
    cabecalho: <Cabecalho linha1="Aguardando" linha2="síndico" direita />,
    rotuloMobile: 'Aguardando o síndico',
    alinhar: 'direita',
    ordenarPor: valorDe('aguardando'),
    className: NUMERO,
    celula: (c) => <Contagem valor={c.aguardandoSindico} />,
  },
  {
    id: 'chamados',
    cabecalho: <Cabecalho linha1="Chamados" linha2="abertos" direita />,
    rotuloMobile: 'Chamados abertos',
    alinhar: 'direita',
    ordenarPor: valorDe('chamados'),
    className: NUMERO,
    celula: (c) => <Contagem valor={c.chamadosAbertos} />,
  },
  {
    id: 'sindico',
    cabecalho: <Cabecalho linha1="Síndico e" linha2="último acesso" />,
    rotuloMobile: 'Síndico',
    ordenarPor: valorDe('sindico'),
    // O nome em até duas linhas ("Patrícia Vasconcelos" / "Rocha"), com o último acesso embaixo:
    // 11,5rem cabem os nomes de três palavras em duas linhas; a folga da tabela vai para o nome do
    // condomínio, que assim fica numa linha com as etiquetas na de baixo.
    className: '@min-[80rem]/tabela:w-[11.5rem]',
    celula: (c) => <CelulaSindico c={c} />,
  },
]

export function TabelaCondominios({ className }: { className?: string }) {
  const consulta = useCondominios()
  const idNivel = useId()
  const contagem = useRef<HTMLParagraphElement>(null)
  const [filtros, mudar] = useFiltrosUrl({ busca: '', nivel: '', ordem: escreverOrdem(ORDEM_PADRAO) })
  const ordem = lerOrdem(filtros.ordem, ORDEM_PADRAO)
  const nivel = lerNivel(filtros.nivel)
  const todos = consulta.data

  // Cada condomínio conta no nível mais urgente dele, como em "Precisam de atenção".
  const porNivel = useMemo(() => {
    const contagem: Record<NivelAtencao, number> = { agir: 0, acompanhar: 0, crescimento: 0 }
    for (const c of todos ?? []) {
      const deste = nivelDoCondominio(c.motivosAtencao)
      if (deste) contagem[deste]++
    }
    return contagem
  }, [todos])

  const linhas = useMemo(() => {
    const termo = normalizar(filtros.busca)
    const filtradas = (todos ?? []).filter((c) => {
      if (nivel && nivelDoCondominio(c.motivosAtencao) !== nivel) return false
      if (!termo) return true
      return normalizar([c.nome, c.cidade, c.uf, ...c.sindicos.map((s) => s.nome)].join(' ')).includes(termo)
    })
    return ordenar(filtradas, CHAVES, lerOrdem(filtros.ordem, ORDEM_PADRAO))
  }, [todos, filtros.busca, filtros.ordem, nivel])

  const mudarOrdem = (nova: Ordenacao) => mudar({ ordem: escreverOrdem(nova) })
  const filtrando = Boolean(filtros.busca) || Boolean(nivel)
  const ordemPadrao = ordem.coluna === ORDEM_PADRAO.coluna && ordem.direcao === ORDEM_PADRAO.direcao

  if (consulta.isError) {
    return <ErrorState erro={consulta.error} aoTentarDeNovo={() => void consulta.refetch()} className={className} />
  }

  if (todos && todos.length === 0) {
    return (
      <EmptyState
        className={className}
        icone={Building2}
        titulo="Nenhum condomínio na carteira"
        descricao="Cadastre o primeiro condomínio com as unidades; depois, cadastre o síndico para ele acompanhar a SophIA."
        acao={
          <ButtonLink to="/odrcon/condominios/novo" variante="primario" icone={Plus}>
            Cadastrar condomínio
          </ButtonLink>
        }
      />
    )
  }

  return (
    // O contêiner tem a largura da tabela (dentro de um cartão ela vai de ponta a ponta, e ele
    // também): "ordenar por" aparece só quando a tabela vira blocos e perde os cabeçalhos.
    <div className={cx('@container/condominios in-data-[slot=card]:-mx-(--card-spacing)', className)}>
      <div className="in-data-[slot=card]:px-(--card-spacing)">
        {/* Busca, filtro e ordem numa linha que quebra onde precisar. */}
        <div className="mb-3 flex flex-wrap items-center gap-x-5 gap-y-2">
          <CampoBusca
            rotulo="Buscar condomínio"
            placeholder="Nome, cidade ou síndico"
            valor={filtros.busca}
            aoMudar={(busca) => mudar({ busca })}
            className="w-full sm:w-[22rem]"
          />
          <Filtro rotulo="Atenção" id={idNivel} className="w-full sm:w-auto">
            <Select
              id={idNivel}
              value={nivel}
              onChange={(e) => mudar({ nivel: e.target.value })}
              className="min-w-[min(100%,12rem)] flex-1 sm:w-56 sm:flex-none"
            >
              <option value="">{todos ? `Todos (${formatarNumero(todos.length)})` : 'Todos'}</option>
              {NIVEIS.map((n) => (
                <option key={n} value={n}>
                  {todos ? `${ROTULO_NIVEL[n]} (${formatarNumero(porNivel[n])})` : ROTULO_NIVEL[n]}
                </option>
              ))}
            </Select>
          </Filtro>
          <SeletorOrdem chaves={CHAVES} ordem={ordem} aoMudar={mudarOrdem} className="@min-[57rem]/condominios:hidden" />
        </div>

        <div className="mb-3 flex min-h-8 flex-wrap items-center gap-x-4 gap-y-1">
          <p ref={contagem} tabIndex={-1} role="status" className="text-sm text-muted-foreground tabular-nums">
            {todos
              ? filtrando
                ? `${formatarNumero(linhas.length)} de ${pluralizar(todos.length, 'condomínio', 'condomínios')}`
                : pluralizar(todos.length, 'condomínio', 'condomínios')
              : 'Carregando condomínios…'}
          </p>
          {/* Na tabela a ordem é pelos cabeçalhos; a de atenção (a padrão) não tem coluna: este é o
              caminho de volta. Em blocos, o "ordenar por" já tem a opção. */}
          {!ordemPadrao && (
            <Button
              tamanho="sm"
              variante="discreto"
              onClick={() => {
                // O botão some com a ordem de volta: o foco fica na contagem, ao lado, e não na página.
                contagem.current?.focus()
                mudarOrdem(ORDEM_PADRAO)
              }}
              className="-ml-2.5 @max-[57rem]/condominios:hidden"
            >
              Voltar à ordem de atenção
            </Button>
          )}
        </div>
      </div>

      <Table
        colunas={COLUNAS}
        linhas={linhas}
        chave={(c) => c.id}
        legenda="Condomínios da carteira"
        ordenacao={ordem}
        aoOrdenar={(coluna) => mudarOrdem(alternarOrdem(ordem, coluna))}
        linkLinha={(c) => `/odrcon/condominios/${c.id}`}
        rotuloLink={rotuloLinha}
        carregando={consulta.isPending}
        linhasEsqueleto={6}
        larguraMinima={LARGURA_TABELA}
        // O contêiner de cima já vai de ponta a ponta do cartão.
        className="in-data-[slot=card]:mx-0"
        vazio={
          <div className="in-data-[slot=card]:px-(--card-spacing)">
            <EmptyState
              icone={FilterX}
              titulo="Nenhum condomínio encontrado"
              descricao={
                nivel && !filtros.busca
                  ? `Nenhum condomínio em “${ROTULO_NIVEL[nivel]}” agora.`
                  : 'Confira a busca ou mostre todos os condomínios.'
              }
              acao={<Button onClick={() => mudar({ busca: '', nivel: '' })}>Mostrar todos</Button>}
            />
          </div>
        }
      />
    </div>
  )
}
