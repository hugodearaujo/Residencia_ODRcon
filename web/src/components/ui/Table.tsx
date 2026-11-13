import { ArrowDown, ArrowUp, ArrowUpDown } from 'lucide-react'
import { useMemo, useState, type ReactNode } from 'react'
import { Link } from 'react-router'
import { cn } from 'cn'
import {
  Table as TabelaShadcn,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/shadcn/table'
import { Skeleton } from './Skeleton'

export interface Coluna<T> {
  id: string
  cabecalho: ReactNode
  celula: (linha: T) => ReactNode
  /** Valor usado para ordenar no cliente. Ter isto torna o cabeçalho clicável. */
  ordenarPor?: (linha: T) => string | number | boolean | null | undefined
  alinhar?: 'esquerda' | 'direita' | 'centro'
  /** Classes extras para th e td (largura mínima, quebra...). */
  className?: string
  /** Rótulo na versão empilhada (celular). Padrão: o cabeçalho, se for texto. */
  rotuloMobile?: string
  /** Esconde a coluna no celular. */
  ocultarNoMobile?: boolean
  /** Coluna principal: vira o título do bloco no celular e recebe o link da linha. Padrão: a primeira. */
  principal?: boolean
}

export interface Ordenacao {
  coluna: string
  direcao: 'asc' | 'desc'
}

export interface TableProps<T> {
  colunas: Coluna<T>[]
  linhas: T[]
  chave: (linha: T) => string
  /** Descrição da tabela para leitores de tela. */
  legenda: string
  ordenacao?: Ordenacao | null
  aoOrdenar?: (coluna: string) => void
  /** Linha inteira clicável: o link fica na coluna principal e cobre a linha. */
  linkLinha?: (linha: T) => string
  /** Estado de navegação do link da linha (ex.: de onde a pessoa veio, para o "voltar" do detalhe). */
  estadoLink?: (linha: T) => unknown
  /** Rótulo acessível do link da linha (padrão: o texto da célula principal). */
  rotuloLink?: (linha: T) => string
  /** Destaque discreto (ex.: novo, não lido). */
  destacar?: (linha: T) => boolean
  carregando?: boolean
  linhasEsqueleto?: number
  /** Mostrado no lugar da tabela quando não há linhas (use <EmptyState>). */
  vazio?: ReactNode
  className?: string
}

const ALINHAMENTO = { esquerda: 'text-left', direita: 'text-right', centro: 'text-center' } as const

// Dentro de um Card (uma Section em cartão) a tabela não tem borda nem fundo próprios: ela vai de
// ponta a ponta do cartão e a primeira e a última coluna recuam a folga dele, alinhando o texto
// com o título do cartão.
const PONTAS_NO_CARTAO =
  'lg:in-data-[slot=card]:first:pl-(--card-spacing) lg:in-data-[slot=card]:last:pr-(--card-spacing)'

/**
 * Tabela de dados (Table do shadcn). No computador, contêiner com fio e cabeçalho bg-muted com
 * colunas ordenáveis; no celular (< 1024 px), cada linha vira um bloco com "rótulo: valor".
 * Botões dentro de linhas com link precisam de `relative z-10` para ficarem acima do link que
 * cobre a linha.
 */
export function Table<T>({
  colunas,
  linhas,
  chave,
  legenda,
  ordenacao,
  aoOrdenar,
  linkLinha,
  estadoLink,
  rotuloLink,
  destacar,
  carregando,
  linhasEsqueleto = 5,
  vazio,
  className,
}: TableProps<T>) {
  const idPrincipal = (colunas.find((c) => c.principal) ?? colunas[0])?.id

  if (!carregando && linhas.length === 0 && vazio) return <>{vazio}</>

  // Linha no celular: um bloco com folga dos lados (a do cartão, dentro de um).
  const classeLinhaCelular = 'max-lg:block max-lg:px-4 max-lg:py-3 max-lg:in-data-[slot=card]:px-(--card-spacing)'

  return (
    <div
      data-slot="tabela"
      className={cn(
        'min-w-0 overflow-hidden rounded-lg border bg-card',
        'in-data-[slot=card]:-mx-(--card-spacing) in-data-[slot=card]:rounded-none in-data-[slot=card]:border-0 in-data-[slot=card]:bg-transparent',
        className,
      )}
    >
      <TabelaShadcn role="table" className="border-collapse text-left text-base max-lg:block">
        <caption className="sr-only">{legenda}</caption>
        <TableHeader role="rowgroup" className="bg-muted max-lg:sr-only">
          <TableRow role="row" className="hover:bg-transparent">
            {colunas.map((coluna) => {
              const ativa = ordenacao?.coluna === coluna.id
              const ordenavel = Boolean(coluna.ordenarPor && aoOrdenar)
              const IconeOrdem = ativa ? (ordenacao?.direcao === 'asc' ? ArrowUp : ArrowDown) : ArrowUpDown
              return (
                <TableHead
                  key={coluna.id}
                  role="columnheader"
                  scope="col"
                  aria-sort={ativa ? (ordenacao?.direcao === 'asc' ? 'ascending' : 'descending') : undefined}
                  className={cn(
                    'h-11 px-4 text-sm font-medium text-muted-foreground',
                    ALINHAMENTO[coluna.alinhar ?? 'esquerda'],
                    PONTAS_NO_CARTAO,
                    coluna.className,
                  )}
                >
                  {ordenavel ? (
                    <>
                      {/* Abaixo de 1024 px o cabeçalho fica só para leitores de tela: sem botão, sem parada de Tab invisível. */}
                      <button
                        type="button"
                        onClick={() => aoOrdenar?.(coluna.id)}
                        className={cn(
                          '-mx-2 inline-flex min-h-8 items-center gap-1.5 rounded-md px-2 font-medium transition-colors hover:bg-accent hover:text-foreground pointer-coarse:min-h-11 max-lg:hidden',
                          ativa && 'text-foreground',
                          coluna.alinhar === 'direita' && 'flex-row-reverse',
                        )}
                      >
                        {coluna.cabecalho}
                        <IconeOrdem className={cn('size-3.5 shrink-0', !ativa && 'opacity-60')} aria-hidden />
                      </button>
                      <span className="lg:hidden">{coluna.cabecalho}</span>
                    </>
                  ) : (
                    coluna.cabecalho
                  )}
                </TableHead>
              )
            })}
          </TableRow>
        </TableHeader>
        <TableBody role="rowgroup" className="max-lg:block">
          {carregando
            ? Array.from({ length: linhasEsqueleto }, (_, i) => (
                <TableRow key={i} role="row" className={cn('hover:bg-transparent', classeLinhaCelular)}>
                  {colunas.map((coluna) => (
                    <TableCell
                      key={coluna.id}
                      role="cell"
                      className={cn(
                        'px-4 py-3.5 max-lg:block max-lg:px-0 max-lg:py-1',
                        PONTAS_NO_CARTAO,
                        coluna.ocultarNoMobile && 'max-lg:hidden',
                      )}
                    >
                      <Skeleton className={cn('h-4', coluna.id === idPrincipal ? 'w-40' : 'w-20')} />
                    </TableCell>
                  ))}
                </TableRow>
              ))
            : linhas.map((linha) => {
                const link = linkLinha?.(linha)
                const realce = destacar?.(linha)
                return (
                  <TableRow
                    key={chave(linha)}
                    role="row"
                    data-realce={realce || undefined}
                    className={cn(
                      classeLinhaCelular,
                      // Hover só onde a linha leva a algum lugar; a linha em destaque mantém o tom.
                      link ? 'relative' : 'hover:bg-transparent',
                      realce && 'bg-marca-fundo/45 hover:bg-marca-fundo/60',
                    )}
                  >
                    {colunas.map((coluna) => {
                      const principal = coluna.id === idPrincipal
                      const rotulo = coluna.rotuloMobile ?? (typeof coluna.cabecalho === 'string' ? coluna.cabecalho : '')
                      const conteudo = coluna.celula(linha)
                      return (
                        <TableCell
                          key={coluna.id}
                          role="cell"
                          data-rotulo={principal ? undefined : rotulo}
                          className={cn(
                            'px-4 py-3 align-middle whitespace-normal tabular-nums wrap-break-word',
                            ALINHAMENTO[coluna.alinhar ?? 'esquerda'],
                            PONTAS_NO_CARTAO,
                            'max-lg:flex max-lg:min-h-8 max-lg:items-baseline max-lg:gap-x-4 max-lg:px-0 max-lg:py-1',
                            // No celular, o valor fica à direita do rótulo; quando os dois não cabem lado a lado,
                            // o valor desce para a linha de baixo e pode quebrar. A coluna principal vira o título do bloco.
                            !principal && 'max-lg:flex-wrap max-lg:justify-end max-lg:gap-y-0.5 max-lg:text-right max-lg:[&>*]:min-w-0',
                            principal && 'max-lg:justify-between max-lg:pb-1.5 max-lg:text-left max-lg:text-lg max-lg:font-semibold max-lg:[&>*]:min-w-0',
                            coluna.ocultarNoMobile && 'max-lg:hidden',
                            coluna.className,
                          )}
                        >
                          {/* Rótulo visível só no celular; leitores de tela já ouvem o cabeçalho da coluna. */}
                          {!principal && rotulo && (
                            <span aria-hidden className="mr-auto max-w-full shrink-0 text-left text-sm text-muted-foreground lg:hidden">
                              {rotulo}
                            </span>
                          )}
                          {principal && link ? (
                            <Link
                              to={link}
                              state={estadoLink?.(linha)}
                              aria-label={rotuloLink?.(linha)}
                              className="font-semibold text-foreground decoration-primary/50 underline-offset-4 after:absolute after:inset-0 after:content-[''] hover:underline focus-visible:outline-none focus-visible:after:outline-2 focus-visible:after:outline-offset-[-2px] focus-visible:after:outline-anel"
                            >
                              {conteudo}
                            </Link>
                          ) : (
                            conteudo
                          )}
                        </TableCell>
                      )
                    })}
                  </TableRow>
                )
              })}
        </TableBody>
      </TabelaShadcn>
    </div>
  )
}

function comparar(a: unknown, b: unknown): number {
  const vazioA = a === null || a === undefined || a === ''
  const vazioB = b === null || b === undefined || b === ''
  if (vazioA && vazioB) return 0
  if (vazioA) return 1
  if (vazioB) return -1
  if (typeof a === 'number' && typeof b === 'number') return a - b
  if (typeof a === 'boolean' && typeof b === 'boolean') return Number(a) - Number(b)
  return String(a).localeCompare(String(b), 'pt-BR', { numeric: true, sensitivity: 'base' })
}

/**
 * Ordenação no cliente para <Table>:
 * const { linhas, ordenacao, aoOrdenar } = useOrdenacao(dados ?? [], colunas, { coluna: 'nome', direcao: 'asc' })
 * Vazios ficam sempre no fim.
 */
export function useOrdenacao<T>(linhas: T[], colunas: Coluna<T>[], inicial: Ordenacao | null = null) {
  const [ordenacao, setOrdenacao] = useState<Ordenacao | null>(inicial)

  const ordenadas = useMemo(() => {
    const coluna = ordenacao && colunas.find((c) => c.id === ordenacao.coluna)
    if (!coluna?.ordenarPor || !ordenacao) return linhas
    const valor = coluna.ordenarPor
    const fator = ordenacao.direcao === 'asc' ? 1 : -1
    return [...linhas].sort((a, b) => {
      const va = valor(a)
      const vb = valor(b)
      const vazioA = va === null || va === undefined || va === ''
      const vazioB = vb === null || vb === undefined || vb === ''
      if (vazioA !== vazioB) return vazioA ? 1 : -1
      return comparar(va, vb) * fator
    })
  }, [linhas, colunas, ordenacao])

  const aoOrdenar = (coluna: string) =>
    setOrdenacao((atual) =>
      atual?.coluna === coluna
        ? { coluna, direcao: atual.direcao === 'asc' ? 'desc' : 'asc' }
        : { coluna, direcao: 'asc' },
    )

  return { linhas: ordenadas, ordenacao, aoOrdenar, setOrdenacao }
}
