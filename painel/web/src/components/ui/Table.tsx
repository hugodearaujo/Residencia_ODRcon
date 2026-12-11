import { ArrowDown, ArrowUp, ArrowUpDown } from 'lucide-react'
import { useCallback, useId, useMemo, useState, type CSSProperties, type ReactNode } from 'react'
import { cn } from 'cn'
import { TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/shadcn/table'
import { Skeleton } from './Skeleton'
import { TextLink } from './TextLink'

export interface Coluna<T> {
  id: string
  cabecalho: ReactNode
  celula: (linha: T) => ReactNode
  /** Valor usado para ordenar no cliente. Ter isto torna o cabeçalho clicável. */
  ordenarPor?: (linha: T) => string | number | boolean | null | undefined
  alinhar?: 'esquerda' | 'direita' | 'centro'
  /** Classes extras para th e td (largura mínima, quebra...). Larguras só valem no modo tabela. */
  className?: string
  /** Rótulo na versão em blocos. Padrão: o cabeçalho, se for texto. */
  rotuloMobile?: string
  /** Esconde a coluna na versão em blocos. */
  ocultarNoMobile?: boolean
  /** Coluna principal: vira o título do bloco e recebe o link da linha. Padrão: a primeira. */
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
  /** Descrição da tabela para leitores de tela (também dá nome à região que rola de lado). */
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
  /**
   * Largura que a tabela pede, em rem (padrão 40). Com menos espaço que isso (o espaço da tabela, e
   * não a largura da janela: a barra lateral aberta também conta), cada linha vira um bloco
   * "rótulo: valor". Use a largura das colunas com o conteúdo de verdade; se ainda faltar espaço no
   * modo tabela, ela rola de lado, com o sinal nas bordas.
   */
  larguraMinima?: number
  className?: string
}

const ALINHAMENTO = { esquerda: 'text-left', direita: 'text-right', centro: 'text-center' } as const

// ───────────── Blocos ou tabela ─────────────
// O modo sai de uma container query, com a largura mínima de cada tabela. O contêiner consultado
// (`@container/tabela`) é mais largo que o espaço da tabela em (80rem − larguraMinima), e quem rola
// por dentro dele recua essa mesma diferença. Assim "o contêiner tem menos de 80rem" é o mesmo que
// "a tabela tem menos espaço que a largura mínima dela", e uma só variante vale para toda tabela:
//   @max-[80rem]/tabela:  → blocos          @min-[80rem]/tabela:  → tabela
// (o excesso do contêiner fica cortado pelo `overflow-clip` da moldura). As classes ficam escritas
// por inteiro, para o Tailwind gerá-las.
const BASE = '80rem'

/**
 * Para o conteúdo das células que muda com o modo (nunca com a largura da janela: com a barra
 * aberta, ou com a letra grande, o computador também mostra blocos). Ex.: o nome sozinho na tabela e
 * o morador inteiro no bloco. Outras classes de um modo só: `@max-[80rem]/tabela:` (blocos) e
 * `@min-[80rem]/tabela:` (tabela), escritas por inteiro.
 */
export const SO_EM_BLOCOS = '@min-[80rem]/tabela:hidden'
export const SO_NA_TABELA = '@max-[80rem]/tabela:hidden'

// Dentro de um Card (uma Section em cartão) a tabela não tem borda nem fundo próprios: ela vai de
// ponta a ponta do cartão e, no modo tabela, a primeira e a última coluna recuam a folga dele,
// alinhando o texto com o título do cartão.
const PONTAS_NO_CARTAO =
  '@min-[80rem]/tabela:in-data-[slot=card]:first:pl-(--card-spacing) @min-[80rem]/tabela:in-data-[slot=card]:last:pr-(--card-spacing)'

// Linha em blocos: folga dos lados (a do cartão, dentro de um) e os pares "rótulo: valor" em
// colunas de pelo menos 15rem, quantas couberem (uma no celular; duas ou três num espaço largo).
const LINHA_EM_BLOCO = cn(
  '@max-[80rem]/tabela:grid @max-[80rem]/tabela:grid-cols-[repeat(auto-fill,minmax(min(15rem,100%),1fr))] @max-[80rem]/tabela:gap-x-8',
  '@max-[80rem]/tabela:px-4 @max-[80rem]/tabela:py-3 @max-[80rem]/tabela:in-data-[slot=card]:px-(--card-spacing)',
)

// Célula em blocos. As larguras que as páginas dão às colunas (`lg:w-32`, `lg:min-w-[16rem]`) são do
// modo tabela: aqui elas não valem.
const CELULA_EM_BLOCO = cn(
  '@max-[80rem]/tabela:flex @max-[80rem]/tabela:min-h-8 @max-[80rem]/tabela:items-baseline @max-[80rem]/tabela:gap-x-4 @max-[80rem]/tabela:px-0 @max-[80rem]/tabela:py-1',
  '@max-[80rem]/tabela:w-auto! @max-[80rem]/tabela:min-w-0! @max-[80rem]/tabela:max-w-none!',
)
// O valor fica à direita do rótulo; quando os dois não cabem lado a lado, o valor desce para a linha
// de baixo e pode quebrar.
const VALOR_EM_BLOCO =
  '@max-[80rem]/tabela:flex-wrap @max-[80rem]/tabela:justify-end @max-[80rem]/tabela:gap-y-0.5 @max-[80rem]/tabela:text-right @max-[80rem]/tabela:[&>*]:min-w-0'
// A coluna principal vira o título do bloco, na linha toda; palavra longa com letra grande hifeniza.
const TITULO_EM_BLOCO =
  '@max-[80rem]/tabela:col-span-full @max-[80rem]/tabela:justify-between @max-[80rem]/tabela:pb-1.5 @max-[80rem]/tabela:text-left @max-[80rem]/tabela:text-lg @max-[80rem]/tabela:font-semibold @max-[80rem]/tabela:hyphens-auto @max-[80rem]/tabela:[&>*]:min-w-0'

/**
 * true enquanto a tabela passa da largura de quem a rola (há colunas fora da vista). Mede de novo
 * quando o espaço ou a tabela mudam de tamanho (outra página, outro filtro, letra maior).
 */
function useRolaDeLado() {
  const [rola, setRola] = useState(false)
  const ref = useCallback((el: HTMLDivElement | null) => {
    if (!el) return
    const medir = () => setRola(el.scrollWidth > el.clientWidth + 1)
    const observador = new ResizeObserver(medir)
    observador.observe(el)
    if (el.firstElementChild) observador.observe(el.firstElementChild)
    return () => observador.disconnect()
  }, [])
  return [ref, rola] as const
}

/**
 * Tabela de dados (Table do shadcn). Com espaço (veja `larguraMinima`): contêiner com fio, cabeçalho
 * bg-muted e colunas ordenáveis; sem espaço, cada linha vira um bloco com "rótulo: valor". Se a
 * tabela ainda passar do espaço, ela rola de lado: as bordas esmaecem do lado onde há mais colunas
 * e o contêiner vira uma região focável (com o nome da legenda), que as setas rolam.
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
  larguraMinima = 40,
  className,
}: TableProps<T>) {
  const idLegenda = useId()
  const [refRolagem, rola] = useRolaDeLado()
  const idPrincipal = (colunas.find((c) => c.principal) ?? colunas[0])?.id

  if (!carregando && linhas.length === 0 && vazio) return <>{vazio}</>

  return (
    <div
      data-slot="tabela"
      style={{ '--tabela-minima': `${larguraMinima}rem` } as CSSProperties}
      className={cn(
        'relative isolate min-w-0 overflow-clip rounded-lg border bg-card',
        'in-data-[slot=card]:-mx-(--card-spacing) in-data-[slot=card]:rounded-none in-data-[slot=card]:border-0 in-data-[slot=card]:bg-transparent',
        // O anel de foco da região que rola fica numa camada por cima da tabela, por dentro da moldura:
        // na própria região o esmaecimento das bordas (uma máscara) o apagaria.
        "after:pointer-events-none after:absolute after:inset-0 after:z-10 after:rounded-[inherit] after:content-['']",
        'has-[[data-slot=table-container]:focus-visible]:after:outline-2 has-[[data-slot=table-container]:focus-visible]:after:-outline-offset-2 has-[[data-slot=table-container]:focus-visible]:after:outline-anel',
        className,
      )}
    >
      <div className="@container/tabela" style={{ marginInlineEnd: `calc(var(--tabela-minima) - ${BASE})` }}>
        <div
          ref={refRolagem}
          data-slot="table-container"
          role={rola ? 'region' : undefined}
          aria-labelledby={rola ? idLegenda : undefined}
          tabIndex={rola ? 0 : undefined}
          style={{ marginInlineEnd: `calc(${BASE} - var(--tabela-minima))` }}
          className={cn('relative overflow-x-auto focus-visible:outline-none', rola && 'scroll-fade-x')}
        >
          <table
            data-slot="table"
            role="table"
            className="w-full caption-bottom border-collapse text-left text-base @max-[80rem]/tabela:block"
          >
            <caption id={idLegenda} className="sr-only">
              {legenda}
            </caption>
            <TableHeader role="rowgroup" className="bg-muted @max-[80rem]/tabela:sr-only">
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
                          {/* Em blocos o cabeçalho fica só para leitores de tela: sem botão, sem parada de Tab invisível. */}
                          <button
                            type="button"
                            onClick={() => aoOrdenar?.(coluna.id)}
                            className={cn(
                              '-mx-2 inline-flex min-h-8 items-center gap-1.5 rounded-md px-2 font-medium transition-colors hover:bg-accent hover:text-foreground pointer-coarse:min-h-11 @max-[80rem]/tabela:hidden',
                              ativa && 'text-foreground',
                              coluna.alinhar === 'direita' && 'flex-row-reverse',
                            )}
                          >
                            {coluna.cabecalho}
                            <IconeOrdem className={cn('size-3.5 shrink-0', !ativa && 'opacity-60')} aria-hidden />
                          </button>
                          <span className="@min-[80rem]/tabela:hidden">{coluna.cabecalho}</span>
                        </>
                      ) : (
                        coluna.cabecalho
                      )}
                    </TableHead>
                  )
                })}
              </TableRow>
            </TableHeader>
            <TableBody role="rowgroup" className="@max-[80rem]/tabela:block">
              {carregando
                ? Array.from({ length: linhasEsqueleto }, (_, i) => (
                    <TableRow key={i} role="row" className={cn('hover:bg-transparent', LINHA_EM_BLOCO)}>
                      {colunas.map((coluna) => (
                        <TableCell
                          key={coluna.id}
                          role="cell"
                          className={cn(
                            'px-4 py-3.5 @max-[80rem]/tabela:block @max-[80rem]/tabela:px-0 @max-[80rem]/tabela:py-1',
                            PONTAS_NO_CARTAO,
                            coluna.id === idPrincipal && '@max-[80rem]/tabela:col-span-full',
                            coluna.ocultarNoMobile && '@max-[80rem]/tabela:hidden',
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
                          LINHA_EM_BLOCO,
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
                                CELULA_EM_BLOCO,
                                principal ? TITULO_EM_BLOCO : VALOR_EM_BLOCO,
                                coluna.ocultarNoMobile && '@max-[80rem]/tabela:hidden',
                                coluna.className,
                              )}
                            >
                              {/* Rótulo visível só em blocos; leitores de tela já ouvem o cabeçalho da coluna. */}
                              {!principal && rotulo && (
                                <span
                                  aria-hidden
                                  className="mr-auto max-w-full shrink-0 text-left text-sm text-muted-foreground @min-[80rem]/tabela:hidden"
                                >
                                  {rotulo}
                                </span>
                              )}
                              {principal && link ? (
                                <TextLink variante="linha" to={link} state={estadoLink?.(linha)} aria-label={rotuloLink?.(linha)}>
                                  {conteudo}
                                </TextLink>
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
          </table>
        </div>
      </div>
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
