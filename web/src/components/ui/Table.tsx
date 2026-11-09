import { ArrowDown, ArrowUp, ArrowUpDown } from 'lucide-react'
import { useMemo, useState, type ReactNode } from 'react'
import { Link } from 'react-router'
import { cx } from '@/lib/cx'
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

/**
 * Tabela de dados. No computador, tabela com cabeçalhos ordenáveis; no celular (< 1024 px),
 * cada linha vira um bloco com "rótulo: valor". Botões dentro de linhas com link precisam de
 * `relative z-10` para ficarem acima do link que cobre a linha.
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

  return (
    <div className={cx('lg:overflow-x-auto lg:rounded-md lg:border lg:border-fio lg:bg-superficie', className)}>
      <table role="table" className="w-full border-collapse text-left text-base max-lg:block">
        <caption className="sr-only">{legenda}</caption>
        <thead role="rowgroup" className="max-lg:sr-only">
          <tr role="row">
            {colunas.map((coluna) => {
              const ativa = ordenacao?.coluna === coluna.id
              const ordenavel = Boolean(coluna.ordenarPor && aoOrdenar)
              const IconeOrdem = ativa ? (ordenacao?.direcao === 'asc' ? ArrowUp : ArrowDown) : ArrowUpDown
              return (
                <th
                  key={coluna.id}
                  role="columnheader"
                  scope="col"
                  aria-sort={ativa ? (ordenacao?.direcao === 'asc' ? 'ascending' : 'descending') : undefined}
                  className={cx(
                    'h-11 border-b border-fio bg-superficie-2 px-4 text-sm font-semibold whitespace-nowrap text-tinta-2',
                    ALINHAMENTO[coluna.alinhar ?? 'esquerda'],
                    coluna.className,
                  )}
                >
                  {ordenavel ? (
                    <>
                      {/* Abaixo de 1024 px o cabeçalho fica só para leitores de tela: sem botão, sem parada de Tab invisível. */}
                      <button
                        type="button"
                        onClick={() => aoOrdenar?.(coluna.id)}
                        className={cx(
                          '-mx-1.5 inline-flex min-h-8 items-center gap-1.5 rounded-xs px-1.5 hover:bg-fio/60 hover:text-tinta max-lg:hidden',
                          ativa && 'text-tinta',
                          coluna.alinhar === 'direita' && 'flex-row-reverse',
                        )}
                      >
                        {coluna.cabecalho}
                        <IconeOrdem className={cx('size-3.5', !ativa && 'opacity-60')} aria-hidden />
                      </button>
                      <span className="lg:hidden">{coluna.cabecalho}</span>
                    </>
                  ) : (
                    coluna.cabecalho
                  )}
                </th>
              )
            })}
          </tr>
        </thead>
        <tbody role="rowgroup" className="max-lg:block">
          {carregando
            ? Array.from({ length: linhasEsqueleto }, (_, i) => (
                <tr key={i} role="row" className="border-b border-fio last:border-b-0 max-lg:block max-lg:py-3">
                  {colunas.map((coluna) => (
                    <td
                      key={coluna.id}
                      role="cell"
                      className={cx('px-4 py-3.5 max-lg:block max-lg:px-0 max-lg:py-1', coluna.ocultarNoMobile && 'max-lg:hidden')}
                    >
                      <Skeleton className={cx('h-4', coluna.id === idPrincipal ? 'w-40' : 'w-20')} />
                    </td>
                  ))}
                </tr>
              ))
            : linhas.map((linha) => {
                const link = linkLinha?.(linha)
                const realce = destacar?.(linha)
                return (
                  <tr
                    key={chave(linha)}
                    role="row"
                    className={cx(
                      'border-b border-fio last:border-b-0 max-lg:block max-lg:py-3',
                      link && 'relative transition-colors duration-150 hover:bg-chao lg:hover:bg-chao',
                      realce && 'bg-marca-fundo/45',
                    )}
                  >
                    {colunas.map((coluna) => {
                      const principal = coluna.id === idPrincipal
                      const rotulo = coluna.rotuloMobile ?? (typeof coluna.cabecalho === 'string' ? coluna.cabecalho : '')
                      const conteudo = coluna.celula(linha)
                      return (
                        <td
                          key={coluna.id}
                          role="cell"
                          data-rotulo={principal ? undefined : rotulo}
                          className={cx(
                            'px-4 py-3 align-middle tabular-nums',
                            ALINHAMENTO[coluna.alinhar ?? 'esquerda'],
                            'max-lg:flex max-lg:min-h-8 max-lg:items-baseline max-lg:gap-x-4 max-lg:px-0 max-lg:py-1',
                            // No celular, o valor fica à direita do rótulo; quando os dois não cabem lado a lado,
                            // o valor desce para a linha de baixo e pode quebrar. A coluna principal vira o título do bloco.
                            !principal && 'max-lg:flex-wrap max-lg:justify-end max-lg:gap-y-0.5 max-lg:text-right max-lg:[&>*]:min-w-0',
                            principal && 'max-lg:justify-between max-lg:pb-1.5 max-lg:text-left max-lg:text-lg max-lg:font-semibold',
                            coluna.ocultarNoMobile && 'max-lg:hidden',
                            coluna.className,
                          )}
                        >
                          {/* Rótulo visível só no celular; leitores de tela já ouvem o cabeçalho da coluna. */}
                          {!principal && rotulo && (
                            <span aria-hidden className="mr-auto max-w-full shrink-0 text-left text-sm text-tinta-2 lg:hidden">
                              {rotulo}
                            </span>
                          )}
                          {principal && link ? (
                            <Link
                              to={link}
                              state={estadoLink?.(linha)}
                              aria-label={rotuloLink?.(linha)}
                              className="font-semibold text-tinta decoration-marca/50 underline-offset-4 after:absolute after:inset-0 after:content-[''] hover:underline focus-visible:outline-none focus-visible:after:outline-2 focus-visible:after:outline-offset-[-2px] focus-visible:after:outline-anel"
                            >
                              {conteudo}
                            </Link>
                          ) : (
                            conteudo
                          )}
                        </td>
                      )
                    })}
                  </tr>
                )
              })}
        </tbody>
      </table>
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
