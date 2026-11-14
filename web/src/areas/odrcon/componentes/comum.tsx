// Peças pequenas repetidas nas páginas da equipe ODRCon.

import { Search, X } from 'lucide-react'
import { useId, useRef, type ReactNode } from 'react'
import { cn } from 'cn'
import { eApiError, mensagemDeErro } from '@/api/http'
import type { PeriodoDias } from '@/api/tipos'
import { Card, CardContent } from '@/components/shadcn/card'
import { Callout, DentroDeCartao, Input, SegmentedControl, Skeleton } from '@/components/ui'
import { cx } from '@/lib/cx'
import { diaNoFuso, formatarDataHora, formatarMes, paraData } from '@/lib/formato'

/** Nome do condomínio com a marca de demonstração (colada na última palavra) quando for o caso. */
export { NomeComDemo as NomeCondominio } from '@/components/ui'

// ───────────── Cartões, listas e grades ─────────────
// O acabamento do cartão (folga de 16/24 px, overflow visível, fio no alto contraste) é o do Card
// do shadcn: aqui ele entra puro.

/**
 * Cartão sem título, para uma visualização que fala por si (a rua de prédios, a fachada): a
 * região ganha o nome pelo `rotulo` e o conteúdo ocupa o cartão inteiro. `sangrar`: o conteúdo vai
 * de uma borda à outra do cartão (a rua de prédios, que precisa de toda a largura e cuja linha do
 * chão atravessa o cartão); só a legenda dela recua a folga do cartão.
 */
export function CartaoVisual({
  rotulo,
  sangrar,
  children,
  className,
}: {
  rotulo: string
  sangrar?: boolean
  children: ReactNode
  className?: string
}) {
  return (
    <section aria-label={rotulo} className={cn('min-w-0', className)}>
      <Card className="h-full">
        <CardContent className={cn('block min-w-0', sangrar && 'px-0 [&_.vz-legenda]:px-(--card-spacing)')}>
          <DentroDeCartao>{children}</DentroDeCartao>
        </CardContent>
      </Card>
    </section>
  )
}

/** Cartão de seção ainda carregando: título, descrição e um bloco com a altura do conteúdo. */
export function CartaoEsqueleto({ classeConteudo = 'h-56', className }: { classeConteudo?: string; className?: string }) {
  return (
    <Card aria-hidden className={cn('h-full', className)}>
      <CardContent className="flex min-w-0 flex-col gap-2">
        <Skeleton className="h-5 w-40" />
        <Skeleton className="h-4 w-64" />
        <Skeleton className={cn('mt-4 w-full', classeConteudo)} />
      </CardContent>
    </Card>
  )
}

/**
 * Lista de linhas separadas por fio (só entre as linhas, nada sobrando em cima e embaixo). Dentro
 * de um cartão ela vai de ponta a ponta, como a tabela: sem borda nem fundo próprios, e cada linha
 * recua a folga do cartão. Fora de cartão (a caixa de entrada do Suporte), fica num contêiner com
 * fio e cantos de 8 px, também como a tabela.
 */
export const CLASSE_LISTA = cn(
  'divide-y rounded-lg border bg-card',
  'in-data-[slot=card]:-mx-(--card-spacing) in-data-[slot=card]:rounded-none in-data-[slot=card]:border-0 in-data-[slot=card]:bg-transparent',
)

/**
 * Folga lateral de cada linha de CLASSE_LISTA: 16 px fora de cartão, a do cartão dentro dele. Fora
 * de cartão, a primeira e a última linha acompanham os cantos do contêiner (o fundo do hover e do
 * não lido não sai pelo canto).
 */
export const CLASSE_LINHA_LISTA = cn(
  'px-4 first:rounded-t-[calc(var(--radius-lg)-1px)] last:rounded-b-[calc(var(--radius-lg)-1px)]',
  'in-data-[slot=card]:rounded-none in-data-[slot=card]:px-(--card-spacing)',
)

/**
 * Grade de indicadores (cartões no estilo dos SectionCards do dashboard-01): 16 px de vão, e as
 * colunas seguem a largura que a grade tem (barra lateral aberta ou recolhida), não a da janela.
 */
export function GradeIndicadores({
  rotulo,
  colunas,
  children,
  className,
}: {
  rotulo: string
  /** 6: uma, duas ou três colunas. 5 (sem variação, cartões mais estreitos): até cinco numa linha. */
  colunas: 5 | 6
  children: ReactNode
  className?: string
}) {
  return (
    <section aria-label={rotulo} className={cn('@container/indicadores min-w-0', className)}>
      <div
        className={cn(
          'grid grid-cols-1 gap-4',
          colunas === 6
            ? '@xl/indicadores:grid-cols-2 @4xl/indicadores:grid-cols-3'
            : '@md/indicadores:grid-cols-2 @2xl/indicadores:grid-cols-3 @5xl/indicadores:grid-cols-5',
        )}
      >
        {children}
      </div>
    </section>
  )
}

/**
 * Filtro de lista: o rótulo e o seletor numa linha. Quando os dois não cabem lado a lado (tela
 * estreita, letra grande), o seletor desce para baixo do rótulo, na largura toda, em vez de vazar.
 */
export function Filtro({
  rotulo,
  id,
  children,
  className,
  classeRotulo,
}: {
  rotulo: string
  /** Id do controle (o rótulo aponta para ele). */
  id: string
  children: ReactNode
  className?: string
  classeRotulo?: string
}) {
  return (
    <div className={cn('flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1.5', className)}>
      <label htmlFor={id} className={cn('shrink-0 text-base text-muted-foreground', classeRotulo)}>
        {rotulo}
      </label>
      {children}
    </div>
  )
}

/** Largura do seletor de um Filtro: divide a linha com o rótulo e, sem lugar, desce inteiro. */
export const CLASSE_SELETOR_FILTRO = 'min-w-[min(100%,12rem)] flex-1'

/** "Aracaju – SE" (ou só um dos dois; null sem nenhum). */
export function textoLocal(cidade: string | null | undefined, uf: string | null | undefined): string | null {
  const partes = [cidade?.trim(), uf?.trim()].filter(Boolean)
  return partes.length ? partes.join(' – ') : null
}

/** Mês de entrada na carteira: "abr/2026". */
export function mesDesde(iso: string | null | undefined): string {
  return formatarMes(diaNoFuso(iso)?.slice(0, 7))
}

/** Texto para busca: sem acento e sem diferença de maiúsculas. */
export function normalizar(texto: string | null | undefined): string {
  return (texto ?? '')
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
    .trim()
}

/** Instante em milissegundos (ou null) para ordenar datas ISO. */
export function instante(iso: string | null | undefined): number | null {
  return paraData(iso)?.getTime() ?? null
}

/**
 * Valor de tabela com uma linha de apoio: embaixo no modo tabela, ao lado em blocos (onde a
 * célula vira "rótulo … valor"; se ali não couber, a linha de apoio quebra). O modo é o da Table:
 * a container query `/tabela` (blocos abaixo da largura mínima da tabela, não da janela).
 */
export function ValorComDetalhe({
  valor,
  detalhe,
  apagado,
  empilhar,
}: {
  valor: ReactNode
  detalhe?: ReactNode
  apagado?: boolean
  /** Linha de apoio embaixo também em blocos (textos longos, como nome + último acesso). */
  empilhar?: boolean
}) {
  return (
    <span className="inline-block">
      <span className={cx(apagado && 'text-muted-foreground')}>{valor}</span>
      {detalhe && (
        <>
          {/* O "·" é só visual: sem esta vírgula, o leitor de tela ouve "2012,5 por 100 unid." */}
          <span className="sr-only">, </span>
          <span
            className={cx(
              'block text-sm text-muted-foreground',
              empilhar ? '@max-[80rem]/tabela:mt-0.5' : '@max-[80rem]/tabela:ml-1 @max-[80rem]/tabela:inline',
            )}
          >
            {!empilhar && (
              <span className="@min-[80rem]/tabela:hidden" aria-hidden>
                ·{' '}
              </span>
            )}
            {detalhe}
          </span>
        </>
      )}
    </span>
  )
}

/** Cabeçalho de tabela em duas linhas, para as colunas estreitas caberem na largura do computador. */
export function Cabecalho({ linha1, linha2, direita }: { linha1: string; linha2: string; direita?: boolean }) {
  return (
    <span className={cx('inline-block leading-tight', direita ? 'text-right' : 'text-left')}>
      {linha1}
      <br />
      {linha2}
    </span>
  )
}

/** Número de contagem numa tabela: zero fica apagado, o resto em destaque. */
export function Contagem({ valor }: { valor: number }) {
  return <span className={valor === 0 ? 'text-muted-foreground' : 'font-semibold text-foreground'}>{valor}</span>
}

export interface CampoBuscaProps {
  valor: string
  aoMudar: (valor: string) => void
  /**
   * Nome acessível do campo ("Buscar condomínio"). A primeira palavra fica à vista, à esquerda do
   * campo ("Buscar"); o resto, só para leitores de tela.
   */
  rotulo: string
  placeholder?: string
  className?: string
}

/**
 * Campo de busca com o rótulo à vista, lupa e botão de limpar. Com a letra grande o exemplo dentro
 * do campo é cortado; o rótulo, fora dele, continua inteiro (e desce para cima do campo quando os
 * dois não cabem lado a lado).
 */
export function CampoBusca({ valor, aoMudar, rotulo, placeholder, className }: CampoBuscaProps) {
  const id = useId()
  const campo = useRef<HTMLInputElement>(null)
  const [visivel, ...resto] = rotulo.split(' ')
  return (
    <div className={cx('flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1.5', className)}>
      <label htmlFor={id} className="shrink-0 text-base text-muted-foreground">
        {visivel}
        {resto.length > 0 && <span className="sr-only"> {resto.join(' ')}</span>}
      </label>
      <div className="relative min-w-[min(100%,12rem)] flex-1">
        <Search
          className="pointer-events-none absolute top-1/2 left-3 size-[1.125rem] -translate-y-1/2 text-muted-foreground"
          aria-hidden
        />
        <Input
          ref={campo}
          id={id}
          type="search"
          value={valor}
          onChange={(e) => aoMudar(e.target.value)}
          placeholder={placeholder}
          autoComplete="off"
          spellCheck={false}
          className="pr-11 pl-10 [&::-webkit-search-cancel-button]:appearance-none"
        />
        {valor && (
          // O alvo ocupa a altura do campo (44 px no celular, 40 no computador); o quadrado
          // claro do hover e o anel de foco continuam do tamanho do desenho, no ::before.
          // O botão some com a busca vazia: o foco volta para o campo em vez de cair na página.
          <button
            type="button"
            onClick={() => {
              aoMudar('')
              campo.current?.focus()
            }}
            aria-label="Limpar busca"
            className={cx(
              'absolute inset-y-0 right-0 inline-flex w-11 items-center justify-center text-muted-foreground hover:text-foreground lg:w-10',
              'before:absolute before:inset-0 before:m-auto before:size-9 before:rounded-xs before:transition-colors before:duration-150 hover:before:bg-accent lg:before:size-8',
              'focus-visible:outline-none focus-visible:before:outline-2 focus-visible:before:outline-offset-2',
            )}
          >
            <X className="relative size-4" aria-hidden />
          </button>
        )}
      </div>
    </div>
  )
}

const PERIODOS = [
  { valor: '7', rotulo: '7 dias' },
  { valor: '30', rotulo: '30 dias' },
  { valor: '90', rotulo: '90 dias' },
] as const

export function paraPeriodo(texto: string | null | undefined): PeriodoDias {
  return texto === '7' ? 7 : texto === '90' ? 90 : 30
}

/** Período da visão geral: últimos 7, 30 ou 90 dias. */
export function SeletorPeriodo({
  valor,
  aoMudar,
  className,
}: {
  valor: PeriodoDias
  aoMudar: (valor: PeriodoDias) => void
  className?: string
}) {
  return (
    <SegmentedControl
      rotulo="Período"
      opcoes={[...PERIODOS]}
      valor={String(valor) as (typeof PERIODOS)[number]['valor']}
      aoMudar={(v) => aoMudar(paraPeriodo(v))}
      className={className}
    />
  )
}

/** Erros por campo vindos da API (400/409), ou vazio. */
export function camposDoErro(erro: unknown): Record<string, string> {
  return eApiError(erro) ? erro.campos : {}
}

/**
 * Aviso de falha ao salvar. Mostra a mensagem do servidor e, se houver, os erros de campos
 * que não aparecem no formulário (os outros ficam ao lado de cada campo).
 */
export function AvisoDeErro({
  erro,
  camposVisiveis = [],
  titulo = 'Não foi possível salvar',
  className,
}: {
  erro: unknown
  camposVisiveis?: string[]
  titulo?: string
  className?: string
}) {
  if (!erro) return null
  const campos = camposDoErro(erro)
  const soltos = Object.entries(campos).filter(([campo]) => !camposVisiveis.includes(campo))
  return (
    <Callout tom="erro" titulo={titulo} className={className}>
      {mensagemDeErro(erro)}
      {soltos.length > 0 && (
        <ul className="mt-1 list-disc pl-5">
          {soltos.map(([campo, mensagem]) => (
            <li key={campo}>{mensagem}</li>
          ))}
        </ul>
      )}
    </Callout>
  )
}

/** Copia texto para a área de transferência (com plano B para navegadores sem a API). */
export async function copiarTexto(texto: string): Promise<boolean> {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(texto)
      return true
    }
  } catch {
    // tenta o jeito antigo abaixo
  }
  try {
    const area = document.createElement('textarea')
    area.value = texto
    area.setAttribute('readonly', '')
    area.style.position = 'fixed'
    area.style.opacity = '0'
    document.body.appendChild(area)
    area.select()
    const ok = document.execCommand('copy')
    area.remove()
    return ok
  } catch {
    return false
  }
}

/**
 * Trecho que desce de linha inteiro ("(79) 98836-1716"): só quebra por dentro quando nem uma linha
 * inteira o comporta (letra muito grande numa tela estreita), em vez de vazar.
 */
export function Junto({ children }: { children: ReactNode }) {
  return <span className="inline-block max-w-full">{children}</span>
}

/**
 * Data e hora ("29/10/2026 às 18:35") que não se separam: o par desce de linha inteiro. Só quando
 * nem uma linha inteira comporta os dois (letra muito grande numa tela estreita) "às 18:35" desce
 * para baixo da data, em vez de vazar.
 */
export function DataHora({ valor }: { valor: string | null | undefined }) {
  const texto = formatarDataHora(valor)
  const partes = texto.split(/\s+às\s+/)
  if (partes.length !== 2) return <>{texto}</>
  return (
    <Junto>
      <span className="whitespace-nowrap">{partes[0]}</span> <span className="whitespace-nowrap">às {partes[1]}</span>
    </Junto>
  )
}

/** Data sem hora do contrato ("2025-05-12") → "12/05/2025", sem passar pelo fuso. */
export function formatarDiaIso(dia: string | null | undefined): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(dia ?? '')
  return m ? `${m[3]}/${m[2]}/${m[1]}` : '—'
}

/**
 * E-mail que, sem espaço, quebra de linha logo depois do @ ("fulano@" / "dominio.com.br").
 * Só um pedaço maior que a linha inteira quebra no meio, como último recurso.
 */
export function EmailQuebravel({ email }: { email: string }) {
  const arroba = email.indexOf('@')
  if (arroba < 0) return <span className="[overflow-wrap:break-word]">{email}</span>
  return (
    <span className="[overflow-wrap:break-word]">
      {email.slice(0, arroba + 1)}
      <wbr />
      {email.slice(arroba + 1)}
    </span>
  )
}
