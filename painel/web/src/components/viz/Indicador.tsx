// Indicador: rótulo, valor, variação contra o período anterior (ícone + palavras, e o juízo
// "melhora"/"piora" escrito, não só na cor) e, se houver, um histórico curto em barrinhas
// com o mês atual em destaque. Três variantes:
// - cartao (padrão): um cartão como os SectionCards do dashboard-01 do shadcn, pronto para as
//   páginas porem numa grade (grid com gap-4; os cartões de uma linha ficam da mesma altura).
//   Rótulo em CardDescription, número grande tabular em CardTitle, a variação num Badge outline
//   com a seta em CardAction (com o histórico embaixo) e o contexto no CardFooter: a variação
//   por extenso com "· melhora"/"· piora" e o detalhe. Dentro de outro cartão (uma Section em
//   cartão, DentroDeCartao) vira "bloco": nunca cartão dentro de cartão.
// - bloco: o mesmo conteúdo sem cartão, compacto e alinhado à esquerda.
// - linha: a do mês em números: rótulo, fio pontilhado e valor numa linha só.

import { ArrowDownRight, ArrowUpRight, Equal } from 'lucide-react'
import type { ReactNode } from 'react'
import { cn } from 'cn'
import { Badge } from '@/components/shadcn/badge'
import { Card, CardAction, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/shadcn/card'
import { useDentroDeCartao } from '@/components/ui/Section'
import { Skeleton } from '@/components/ui/Skeleton'
import { formatarHoras, formatarNumero, formatarPercentual } from '@/lib/formato'
import { Dica, useDica } from './Dica'
import { caminhoBarra } from './util'
import './viz.css'

export type FormatoIndicador = 'numero' | 'percentual' | 'horas'

export interface PontoHistorico {
  /** Rótulo curto do período ("jun"). */
  rotulo: string
  valor: number | null
}

export interface IndicadorProps {
  rotulo: string
  valor: number | null
  /** numero: 1.284 · percentual: fração 0–1 → 62% · horas: 18 h, 1 d 4 h. */
  formato?: FormatoIndicador
  /** Valor do período anterior; sem ele, não há variação. */
  anterior?: number | null
  /** Nome do período anterior: "outubro" → "+12% vs. outubro". */
  rotuloAnterior?: string
  /** Para colorir a variação: subir é bom ("maior"), ruim ("menor") ou só informativo ("neutro"). */
  melhorQuando?: 'maior' | 'menor' | 'neutro'
  /** Do mais antigo ao mais recente; o último fica em destaque. */
  historico?: PontoHistorico[]
  /** Contexto no rodapé (ex.: "de 120 unidades"). */
  detalhe?: ReactNode
  /**
   * Quantos casos sustentam o valor (ex.: diálogos encerrados no período). Abaixo de
   * `amostraMinima` (padrão 5) a variação não aparece e o rodapé diz que são poucos casos para
   * comparar: uma taxa de 100% com 2 casos não vira "melhora".
   */
  amostra?: number
  amostraMinima?: number
  /** "p.p." (padrão) ou "pontos" na diferença entre percentuais (veja OpcoesVariacao). */
  pontos?: 'p.p.' | 'pontos'
  /**
   * cartao (padrão): cartão do shadcn para uma grade de indicadores; dentro de outro cartão ele
   * vira bloco sozinho. bloco: sem cartão. linha: rótulo · · · valor numa linha só.
   */
  variante?: 'cartao' | 'bloco' | 'linha'
  className?: string
}

const MENOS = '−'

export function formatarValorIndicador(valor: number | null | undefined, formato: FormatoIndicador): string {
  if (valor === null || valor === undefined) return '—'
  if (formato === 'percentual') return formatarPercentual(valor)
  if (formato === 'horas') return formatarHoras(valor)
  return formatarNumero(valor)
}

export interface Variacao {
  sentido: 'subiu' | 'caiu' | 'igual'
  avaliacao: 'bom' | 'ruim' | 'neutro'
  /** "+12% vs. outubro" · "−3 p.p. vs. 30 dias anteriores" · "igual a outubro" */
  texto: string
  /** Só o tamanho da mudança, com o sinal: "+12%" · "−3 p.p." · "+21 h" · "igual" (a pílula do cartão). */
  quanto: string
  /** Para leitores de tela: "alta de 12% em relação a outubro". */
  falado: string
  /**
   * O juízo da avaliação em palavra, para não depender da cor: "melhora" (bom), "piora" (ruim)
   * ou null (neutro ou igual). Mostre junto do texto e diga junto do falado.
   */
  julgamento: 'melhora' | 'piora' | null
}

export interface OpcoesVariacao {
  formato?: FormatoIndicador
  /** Nome do período anterior: "outubro", "30 dias anteriores". Padrão: "período anterior". */
  rotuloAnterior?: string
  /** Subir é bom ("maior"), ruim ("menor") ou só informativo ("neutro"). */
  melhorQuando?: 'maior' | 'menor' | 'neutro'
  /**
   * Como escrever a diferença entre dois percentuais: "p.p." (padrão, a equipe ODRCon) ou
   * "pontos" (o síndico: "+3 pontos", sem a sigla de planilha).
   */
  pontos?: 'p.p.' | 'pontos'
}

/** Ícone de cada sentido da variação (a seta acompanha o texto, nunca só a cor). */
export const ICONE_VARIACAO = { subiu: ArrowUpRight, caiu: ArrowDownRight, igual: Equal } as const

/** Cor do texto e da seta pela avaliação: bom em verde-conta, ruim em ferrugem, neutro apagado. */
const COR_AVALIACAO: Record<Variacao['avaliacao'], string> = {
  bom: 'text-acordo',
  ruim: 'text-sem-acordo',
  neutro: 'text-muted-foreground',
}

/**
 * A preposição concorda com o período: "a outubro", "aos 30 dias anteriores", "aos dias 1 a 6
 * de outubro", "ao dia 1º de outubro", "ao período anterior".
 */
function aoPeriodo(rotulo: string): string {
  if (/^\d+\s+dias\b/i.test(rotulo)) return `aos ${rotulo}`
  if (/^\d+º?\s+a\s+\d+/i.test(rotulo)) return `aos dias ${rotulo}`
  if (/^\d+º?\s+de\b/i.test(rotulo)) return `ao dia ${rotulo}`
  if (/^(m[eê]s|per[ií]odo|ano|trimestre|semestre)\b/i.test(rotulo)) return `ao ${rotulo}`
  return `a ${rotulo}`
}

/**
 * Variação contra o período anterior, em palavras: percentuais em pontos percentuais, horas
 * em horas e contagens em %. Null quando falta um dos dois valores.
 */
export function calcularVariacao(
  valor: number | null,
  anterior: number | null | undefined,
  { formato = 'numero', rotuloAnterior = 'período anterior', melhorQuando = 'maior', pontos: escritaPontos = 'p.p.' }: OpcoesVariacao = {},
): Variacao | null {
  if (valor === null || anterior === null || anterior === undefined) return null
  const contra = `vs. ${rotuloAnterior}`
  const contraFalado = `em relação ${aoPeriodo(rotuloAnterior)}`
  const igual = (): Variacao => ({
    sentido: 'igual',
    avaliacao: 'neutro',
    texto: `igual ${aoPeriodo(rotuloAnterior)}`,
    quanto: 'igual',
    falado: `igual ${aoPeriodo(rotuloAnterior)}`,
    julgamento: null,
  })
  const montar = (subiu: boolean, quanto: string, quantoFalado: string): Variacao => {
    const avaliacao = melhorQuando === 'neutro' ? 'neutro' : subiu === (melhorQuando === 'maior') ? 'bom' : 'ruim'
    const comSinal = `${subiu ? '+' : MENOS}${quanto}`
    return {
      sentido: subiu ? 'subiu' : 'caiu',
      avaliacao,
      texto: `${comSinal} ${contra}`,
      quanto: comSinal,
      falado: `${subiu ? 'alta' : 'queda'} de ${quantoFalado} ${contraFalado}`,
      julgamento: avaliacao === 'bom' ? 'melhora' : avaliacao === 'ruim' ? 'piora' : null,
    }
  }

  if (formato === 'percentual') {
    const pontos = Math.round((valor - anterior) * 100)
    if (pontos === 0) return igual()
    const abs = Math.abs(pontos)
    const curto = escritaPontos === 'pontos' ? `${abs} ${abs === 1 ? 'ponto' : 'pontos'}` : `${abs} p.p.`
    return montar(pontos > 0, curto, `${abs} ${abs === 1 ? 'ponto percentual' : 'pontos percentuais'}`)
  }
  if (formato === 'horas') {
    const diferenca = valor - anterior
    if (Math.abs(diferenca) < 1) return igual()
    const quanto = formatarHoras(Math.abs(diferenca))
    return montar(diferenca > 0, quanto, quanto)
  }
  if (valor === anterior) return igual()
  if (anterior === 0) {
    const quanto = formatarNumero(valor)
    return montar(valor > 0, quanto, quanto)
  }
  const percentual = ((valor - anterior) / Math.abs(anterior)) * 100
  const abs = Math.abs(percentual)
  const quanto = abs < 1 ? `${formatarNumero(abs, 1)}%` : `${formatarNumero(Math.round(abs))}%`
  return montar(percentual > 0, quanto, quanto)
}

function maiuscula(texto: string): string {
  return texto.charAt(0).toUpperCase() + texto.slice(1)
}

export function Indicador({
  rotulo,
  valor,
  formato = 'numero',
  anterior,
  rotuloAnterior,
  melhorQuando = 'maior',
  historico,
  detalhe: detalheDado,
  amostra,
  amostraMinima = 5,
  pontos,
  variante = 'cartao',
  className,
}: IndicadorProps) {
  const dentroDeCartao = useDentroDeCartao()
  const texto = formatarValorIndicador(valor, formato)
  const poucosCasos = amostra !== undefined && amostra < amostraMinima
  const variacao = poucosCasos ? null : calcularVariacao(valor, anterior, { formato, rotuloAnterior, melhorQuando, pontos })
  const avisoAmostra =
    poucosCasos && anterior !== undefined && anterior !== null ? 'Poucos casos para comparar com o período anterior.' : null
  const detalhe =
    avisoAmostra && detalheDado ? (
      <>
        {detalheDado}
        <span className="block">{avisoAmostra}</span>
      </>
    ) : (
      (detalheDado ?? avisoAmostra)
    )
  const comHistorico = historico !== undefined && historico.length > 1

  if (variante === 'linha') {
    return (
      <div className={cn('vz-indicador', className)} data-variante="linha">
        <p className="vz-ind-linha">
          <span className="vz-ind-rotulo">{rotulo}</span>
          <span className="vz-ind-fio" aria-hidden="true" />
          <span className="vz-ind-valor">{numeroInteiro(texto)}</span>
        </p>
        {variacao && <LinhaVariacao variacao={variacao} />}
        {detalhe && <p className="vz-ind-detalhe">{detalhe}</p>}
      </div>
    )
  }

  if (variante === 'bloco' || dentroDeCartao) {
    return (
      <div className={cn('vz-indicador', className)} data-variante="bloco">
        <p className="vz-ind-rotulo">{rotulo}</p>
        <div className="vz-ind-corpo">
          <p className="vz-ind-valor">{numeroInteiro(texto)}</p>
          {comHistorico && <Historico pontos={historico} formato={formato} />}
        </div>
        {variacao && <LinhaVariacao variacao={variacao} />}
        {detalhe && <p className="vz-ind-detalhe">{detalhe}</p>}
      </div>
    )
  }

  const Icone = variacao ? ICONE_VARIACAO[variacao.sentido] : null
  const semRodape = !variacao && !detalhe
  return (
    <Card data-indicador="" className={cn(CLASSE_CARTAO, className)}>
      <CardHeader className={cn(CLASSE_CABECALHO, semRodape && CLASSE_CABECALHO_SEM_RODAPE)}>
        <div className={cn(CLASSE_TEXTOS, semRodape && CLASSE_TEXTOS_SEM_RODAPE)}>
          <CardDescription className="text-sm wrap-break-word text-muted-foreground">{rotulo}</CardDescription>
          <CardTitle className={cn(CLASSE_NUMERO, semRodape && 'self-end')}>{numeroInteiro(texto)}</CardTitle>
        </div>
        {(variacao || comHistorico) && (
          <CardAction className={CLASSE_ACAO}>
            {variacao && Icone && (
              // Repete o que o rodapé diz por extenso (e fala): fica fora da leitura.
              <Badge
                variant="outline"
                aria-hidden="true"
                className="h-auto min-h-5 max-w-full items-start rounded-[0.6875rem] bg-card py-px text-xs leading-[1.125rem] font-medium whitespace-normal tabular-nums [&>svg]:size-3.5!"
              >
                <Icone
                  data-icon="inline-start"
                  className={cn('mt-0.5', COR_AVALIACAO[variacao.avaliacao])}
                  strokeWidth={2.25}
                />
                {variacao.quanto}
              </Badge>
            )}
            {comHistorico && <Historico pontos={historico} formato={formato} />}
          </CardAction>
        )}
      </CardHeader>
      {(variacao || detalhe) && (
        <CardFooter className="mt-auto flex-col items-stretch gap-1 text-sm">
          {variacao && <FraseVariacao variacao={variacao} />}
          {detalhe && <p className="wrap-break-word text-muted-foreground">{detalhe}</p>}
        </CardFooter>
      )}
    </Card>
  )
}

// O cartão: o Card do shadcn com o degradê dos SectionCards (a marca a 5% subindo do pé), 16 px
// de folga no celular e 20 px a partir de 640 px. Sem o overflow-hidden do Card: com letra
// grande numa tela estreita, nada some cortado. No alto contraste (sem sombras, e o anel do
// cartão é uma sombra) ele ganha um fio de verdade e perde o degradê, que ficaria sob o texto.
const CLASSE_CARTAO =
  '@container/indicador h-full min-w-0 overflow-visible bg-linear-to-t from-primary/5 to-card text-base [--card-spacing:--spacing(4)] sm:[--card-spacing:--spacing(5)] forced-colors:border forced-colors:bg-none'

// A partir de 14rem de cartão: rótulo e número à esquerda e a pílula (com o histórico embaixo)
// à direita, como no CardHeader do shadcn. Mais estreito (seis por linha, duas colunas no
// celular, letra grande a 320 px), a pílula desce para baixo do número, com o histórico ao lado,
// em vez de espremer o rótulo numa palavra por linha. A medida em rem acompanha a letra.
const CLASSE_CABECALHO =
  'flex flex-col items-start gap-2 @[14rem]/indicador:flex-row @[14rem]/indicador:justify-between @[14rem]/indicador:gap-3'

// A coluna dos textos encolhe de verdade (minmax(0, 1fr)): palavra longa com letra grande
// quebra em vez de alargar o cartão.
const CLASSE_TEXTOS =
  'grid w-full min-w-0 grid-cols-[minmax(0,1fr)] gap-1 @[14rem]/indicador:w-auto @[14rem]/indicador:flex-1'

// Sem variação nem detalhe, não há rodapé: o cartão (da altura dos outros da linha) fecha no
// número, que desce para o pé, em vez de deixar um vão embaixo. O rótulo fica no alto, alinhado
// com o dos vizinhos.
const CLASSE_CABECALHO_SEM_RODAPE = 'flex-1'
const CLASSE_TEXTOS_SEM_RODAPE = 'flex-1 self-stretch grid-rows-[auto_1fr]'

const CLASSE_ACAO =
  'flex max-w-full flex-wrap items-center gap-3 @[14rem]/indicador:flex-col @[14rem]/indicador:flex-nowrap @[14rem]/indicador:items-end @[14rem]/indicador:gap-2.5'

const CLASSE_NUMERO =
  'text-2xl leading-8 font-semibold tracking-[-0.01em] text-foreground tabular-nums @[15.5rem]/indicador:text-3xl @[15.5rem]/indicador:leading-9'

/**
 * O número nunca se separa da unidade: "1 d 4 h" só quebra entre "1 d" e "4 h", e só quando
 * nem assim cabe (letra muito grande numa tela estreita), em vez de vazar do cartão.
 */
function numeroInteiro(texto: string): string {
  return texto.replace(/(\d) (?=[^\d\s])/g, '$1\u00a0')
}

/** Esqueleto do cartão, com as mesmas medidas, para a grade não pular quando os dados chegam. */
export function IndicadorEsqueleto({ linhasRodape = 1, className }: { linhasRodape?: number; className?: string }) {
  const semRodape = linhasRodape <= 0
  return (
    <Card aria-hidden="true" data-indicador="" className={cn(CLASSE_CARTAO, className)}>
      <CardHeader className={cn(CLASSE_CABECALHO, semRodape && CLASSE_CABECALHO_SEM_RODAPE)}>
        <div className={cn(CLASSE_TEXTOS, semRodape && CLASSE_TEXTOS_SEM_RODAPE)}>
          <Skeleton className="my-0.5 h-4 w-28" />
          <Skeleton className={cn('my-0.5 h-7 w-20 @[15.5rem]/indicador:h-8', semRodape && 'self-end')} />
        </div>
      </CardHeader>
      {linhasRodape > 0 && (
        <CardFooter className="mt-auto flex-col items-stretch gap-1">
          {Array.from({ length: linhasRodape }, (_, i) => (
            <Skeleton key={i} className={cn('my-0.5 h-4', i === 0 ? 'w-40' : 'w-32')} />
          ))}
        </CardFooter>
      )}
    </Card>
  )
}

/**
 * Rodapé do cartão: "+30 p.p. vs. outubro · melhora". A palavra diz se é bom ou ruim (não só a
 * cor) e o "·" fica preso à palavra de antes: se a linha quebrar ali, nenhuma começa com ele.
 */
function FraseVariacao({ variacao }: { variacao: Variacao }) {
  return (
    <p className="font-medium wrap-break-word text-foreground tabular-nums">
      <span aria-hidden="true">
        {maiuscula(variacao.texto)}
        {variacao.julgamento && (
          <span className={cn('font-semibold', COR_AVALIACAO[variacao.avaliacao])}>
            {'\u00a0·'} {variacao.julgamento}
          </span>
        )}
      </span>
      <span className="vz-oculto">
        {variacao.julgamento ? `${variacao.falado}, ${variacao.julgamento}` : variacao.falado}
      </span>
    </p>
  )
}

/** "↗ +12% vs. outubro · melhora": a seta diz o sentido, a palavra diz se é bom ou ruim. */
function LinhaVariacao({ variacao }: { variacao: Variacao }) {
  const Icone = ICONE_VARIACAO[variacao.sentido]
  return (
    <p className="vz-ind-delta" data-sentido={variacao.avaliacao}>
      <Icone size={15} strokeWidth={2.25} aria-hidden="true" />
      <span aria-hidden="true">
        {variacao.texto}
        {variacao.julgamento && <span className="vz-ind-julgamento"> · {variacao.julgamento}</span>}
      </span>
      <span className="vz-oculto">
        {variacao.julgamento ? `${variacao.falado}, ${variacao.julgamento}` : variacao.falado}
      </span>
    </p>
  )
}

const ALTURA_HIST = 28

function Historico({ pontos, formato }: { pontos: PontoHistorico[]; formato: FormatoIndicador }) {
  const dica = useDica<number>()
  const n = pontos.length
  const barra = n <= 6 ? 6 : n <= 9 ? 5 : 4
  const vao = 2
  const largura = n * barra + (n - 1) * vao
  const maior = Math.max(0, ...pontos.map((p) => p.valor ?? 0)) || 1
  const falado = pontos.map((p) => `${p.rotulo} ${formatarValorIndicador(p.valor, formato)}`).join(', ')
  const ativo = dica.atual?.dado ?? null

  return (
    <>
      <svg
        className="vz-ind-historico"
        width={largura}
        height={ALTURA_HIST + 1}
        viewBox={`0 0 ${largura} ${ALTURA_HIST + 1}`}
        aria-hidden="true"
      >
        {pontos.map((p, i) => {
          const h = p.valor && p.valor > 0 ? Math.max(2, (p.valor / maior) * (ALTURA_HIST - 2)) : 0
          const x = i * (barra + vao)
          return (
            <g key={`${p.rotulo}-${i}`}>
              {h > 0 && (
                <path
                  className="vz-ind-historico-barra"
                  data-ultimo={i === n - 1 || undefined}
                  d={caminhoBarra(x, ALTURA_HIST - h, barra, h, 'cima', 2)}
                />
              )}
              <rect
                x={x - vao / 2}
                y={-4}
                width={barra + vao}
                height={ALTURA_HIST + 6}
                fill="transparent"
                {...dica.gatilhos(i)}
              />
            </g>
          )
        })}
        <line className="vz-ind-historico-base" x1={0} x2={largura} y1={ALTURA_HIST + 0.5} y2={ALTURA_HIST + 0.5} />
      </svg>
      <span className="vz-oculto">Histórico: {falado}.</span>
      <Dica {...dica.propsDica}>
        {ativo !== null && pontos[ativo] && (
          <p>
            <span className="vz-dica-rotulo">{pontos[ativo].rotulo}: </span>
            <strong className="vz-dica-destaque">{formatarValorIndicador(pontos[ativo].valor, formato)}</strong>
          </p>
        )}
      </Dica>
    </>
  )
}
