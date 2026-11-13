// Tabela da carteira: busca, filtro "precisam de atenção" e ordenação, tudo guardado na URL.
// Usada na página Condomínios e embaixo da rua de prédios na visão geral.

import { Building2, FilterX, Plus } from 'lucide-react'
import { useMemo } from 'react'
import { useCondominios } from '@/api/odrcon'
import type { CondominioLinha } from '@/api/tipos'
import {
  Button,
  ButtonLink,
  Checkbox,
  EmptyState,
  ErrorState,
  RelativeTime,
  Table,
  type Coluna,
  type Ordenacao,
} from '@/components/ui'
import { cx } from '@/lib/cx'
import { formatarNumero, formatarPercentual, pluralizar } from '@/lib/formato'
import { useFiltrosUrl } from '@/lib/url'
import { MotivosAtencao } from './atencao'
import { CampoBusca, Contagem, NomeCondominio, ValorComDetalhe, instante, mesDesde, normalizar, textoLocal } from './comum'
import { alternarOrdem, escreverOrdem, lerOrdem, ordenar, type ChaveOrdem } from './ordenacao'
import { SeletorOrdem } from './SeletorOrdem'

const ORDEM_PADRAO: Ordenacao = { coluna: 'atencao', direcao: 'desc' }

/** Sem síndico vem antes de "nunca acessou", que vem antes do acesso mais antigo. */
function acessoDoSindico(c: CondominioLinha): number {
  if (c.sindicos.length === 0) return -1
  return instante(c.ultimoAcessoSindico) ?? 0
}

const CHAVES: ChaveOrdem<CondominioLinha>[] = [
  { id: 'atencao', rotulo: 'Motivos de atenção', valor: (c) => c.motivosAtencao.length, padrao: 'desc', tipo: 'numero' },
  { id: 'nome', rotulo: 'Nome', valor: (c) => c.nome, padrao: 'asc', tipo: 'texto' },
  { id: 'desde', rotulo: 'Entrada na carteira', valor: (c) => instante(c.desde), padrao: 'desc', tipo: 'data' },
  { id: 'unidades', rotulo: 'Unidades', valor: (c) => c.unidades, padrao: 'desc', tipo: 'numero' },
  { id: 'moradores', rotulo: 'Moradores', valor: (c) => c.moradores, padrao: 'desc', tipo: 'numero' },
  { id: 'adesao', rotulo: 'Adesão', valor: (c) => c.adesao, padrao: 'desc', tipo: 'numero' },
  { id: 'dialogos', rotulo: 'Diálogos em 30 dias', valor: (c) => c.dialogos30d, padrao: 'desc', tipo: 'numero' },
  { id: 'por100', rotulo: 'Diálogos por 100 unidades', valor: (c) => c.por100Unidades30d, padrao: 'desc', tipo: 'numero' },
  { id: 'acordo', rotulo: 'Acordo em 90 dias', valor: (c) => c.taxaAcordo90d, padrao: 'desc', tipo: 'numero' },
  { id: 'aguardando', rotulo: 'Aguardando o síndico', valor: (c) => c.aguardandoSindico, padrao: 'desc', tipo: 'numero' },
  { id: 'chamados', rotulo: 'Chamados abertos', valor: (c) => c.chamadosAbertos, padrao: 'desc', tipo: 'numero' },
  { id: 'sindico', rotulo: 'Último acesso do síndico', valor: acessoDoSindico, padrao: 'asc', tipo: 'data' },
]

const valorDe = (id: string) => CHAVES.find((c) => c.id === id)?.valor

/** Cabeçalho em duas linhas, para as colunas de número caberem na largura do computador. */
function Cabecalho({ linha1, linha2, direita }: { linha1: string; linha2: string; direita?: boolean }) {
  return (
    <span className={cx('inline-block leading-tight', direita ? 'text-right' : 'text-left')}>
      {linha1}
      <br />
      {linha2}
    </span>
  )
}

function detalhesCondominio(c: CondominioLinha): string {
  return [textoLocal(c.cidade, c.uf), pluralizar(c.unidades, 'unidade', 'unidades'), `desde ${mesDesde(c.desde)}`]
    .filter(Boolean)
    .join(' · ')
}

/** Rótulo do link da linha: tudo o que a célula mostra, numa frase. */
function rotuloLinha(c: CondominioLinha): string {
  const nome = `${c.nome}${c.demo ? ' (demonstração)' : ''}`
  const atencao = c.motivosAtencao.length ? `. Precisa de atenção: ${c.motivosAtencao.join('; ')}` : ''
  return `${nome}, ${detalhesCondominio(c)}${atencao}`
}

/**
 * Célula do condomínio em até três linhas: o nome (a marca de demonstração só no ícone, com a dica
 * e o texto para leitores de tela, para o nome caber numa linha), a cidade com as unidades e a
 * entrada na carteira, e os motivos de atenção lado a lado.
 */
function CelulaCondominio({ c }: { c: CondominioLinha }) {
  // block + text-left: no celular a célula principal vira título alinhado à esquerda.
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
            acessou <RelativeTime em={c.ultimoAcessoSindico} />
          </>
        ) : (
          <span className="font-medium text-pendente">nunca acessou</span>
        )
      }
    />
  )
}

/** Colunas de número: folga menor dos lados, para sobrar largura ao condomínio e ao síndico. */
const NUMERO = 'lg:px-2'

/**
 * Linha de apoio de uma coluna de número: numa linha só no computador ("10,6 por 100 unid."); no
 * celular, onde a linha vira bloco, quebra nos espaços quando não cabe.
 */
const inteira = (texto: string) => <span className="lg:whitespace-nowrap">{texto}</span>

const COLUNAS: Coluna<CondominioLinha>[] = [
  {
    id: 'nome',
    cabecalho: 'Condomínio',
    principal: true,
    ordenarPor: valorDe('nome'),
    // A coluna que mais precisa de largura: o nome, a cidade e os motivos, cada um numa linha.
    className: 'lg:w-[35%] lg:min-w-[16rem]',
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
        detalhe={
          c.por100Unidades30d === null ? undefined : inteira(`${formatarNumero(c.por100Unidades30d, 1)} por 100 unid.`)
        }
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
    celula: (c) => (
      <span className={cx(c.taxaAcordo90d === null && 'text-muted-foreground')}>{formatarPercentual(c.taxaAcordo90d)}</span>
    ),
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
    // O nome em até duas linhas ("Patrícia Vasconcelos" / "Rocha"), com o último acesso embaixo.
    className: 'lg:min-w-[9.5rem]',
    celula: (c) => <CelulaSindico c={c} />,
  },
]

export function TabelaCondominios({ className }: { className?: string }) {
  const consulta = useCondominios()
  const [filtros, mudar] = useFiltrosUrl({ busca: '', atencao: '', ordem: escreverOrdem(ORDEM_PADRAO) })
  const ordem = lerOrdem(filtros.ordem, ORDEM_PADRAO)
  const soAtencao = filtros.atencao === '1'
  const todos = consulta.data

  const comAtencao = useMemo(() => (todos ?? []).filter((c) => c.motivosAtencao.length > 0).length, [todos])

  const linhas = useMemo(() => {
    const termo = normalizar(filtros.busca)
    const filtradas = (todos ?? []).filter((c) => {
      if (soAtencao && c.motivosAtencao.length === 0) return false
      if (!termo) return true
      return normalizar([c.nome, c.cidade, c.uf, ...c.sindicos.map((s) => s.nome)].join(' ')).includes(termo)
    })
    return ordenar(filtradas, CHAVES, lerOrdem(filtros.ordem, ORDEM_PADRAO))
  }, [todos, filtros.busca, filtros.ordem, soAtencao])

  const mudarOrdem = (nova: Ordenacao) => mudar({ ordem: escreverOrdem(nova) })
  const filtrando = Boolean(filtros.busca) || soAtencao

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
    <div className={className}>
      {/* Busca, filtro e ordem numa linha que quebra onde precisar; a ordem fica à direita quando cabe. */}
      <div className="mb-3 flex flex-wrap items-center gap-x-5 gap-y-2">
        <CampoBusca
          rotulo="Buscar condomínio"
          placeholder="Nome, cidade ou síndico"
          valor={filtros.busca}
          aoMudar={(busca) => mudar({ busca })}
          className="w-full sm:w-72"
        />
        <Checkbox
          rotulo={
            <>
              Só os que precisam de atenção
              {todos && <span className="text-muted-foreground tabular-nums"> ({comAtencao})</span>}
            </>
          }
          checked={soAtencao}
          onChange={(e) => mudar({ atencao: e.target.checked ? '1' : '' })}
        />
        <SeletorOrdem chaves={CHAVES} ordem={ordem} aoMudar={mudarOrdem} className="lg:ml-auto" />
      </div>

      <p role="status" className="mb-3 text-sm text-muted-foreground tabular-nums">
        {todos
          ? filtrando
            ? `${formatarNumero(linhas.length)} de ${pluralizar(todos.length, 'condomínio', 'condomínios')}`
            : pluralizar(todos.length, 'condomínio', 'condomínios')
          : 'Carregando condomínios…'}
      </p>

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
        vazio={
          <EmptyState
            icone={FilterX}
            titulo="Nenhum condomínio encontrado"
            descricao={
              soAtencao && !filtros.busca
                ? 'Nenhum condomínio levantou a bandeira de atenção agora.'
                : 'Confira a busca ou mostre todos os condomínios.'
            }
            acao={<Button onClick={() => mudar({ busca: '', atencao: '' })}>Mostrar todos</Button>}
          />
        }
      />
    </div>
  )
}
