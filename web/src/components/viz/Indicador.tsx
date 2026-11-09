// Indicador: rótulo, valor, variação contra o período anterior (ícone + palavras, e o juízo
// "melhora"/"piora" escrito, não só na cor) e, se houver, um histórico curto em barrinhas
// com o mês atual em destaque. Compacto e alinhado à esquerda. A variante "linha" é a do mês
// em números: rótulo, fio pontilhado e valor numa linha só.

import { ArrowDownRight, ArrowUpRight, Equal } from 'lucide-react'
import type { ReactNode } from 'react'
import { formatarHoras, formatarNumero, formatarPercentual } from '@/lib/formato'
import { cx } from '@/lib/cx'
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
  /** Linha de apoio abaixo (ex.: "de 120 unidades"). */
  detalhe?: ReactNode
  variante?: 'bloco' | 'linha'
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
}

/** Ícone de cada sentido da variação (a seta acompanha o texto, nunca só a cor). */
export const ICONE_VARIACAO = { subiu: ArrowUpRight, caiu: ArrowDownRight, igual: Equal } as const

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
  { formato = 'numero', rotuloAnterior = 'período anterior', melhorQuando = 'maior' }: OpcoesVariacao = {},
): Variacao | null {
  if (valor === null || anterior === null || anterior === undefined) return null
  const contra = `vs. ${rotuloAnterior}`
  const contraFalado = `em relação ${aoPeriodo(rotuloAnterior)}`
  const igual = (): Variacao => ({
    sentido: 'igual',
    avaliacao: 'neutro',
    texto: `igual ${aoPeriodo(rotuloAnterior)}`,
    falado: `igual ${aoPeriodo(rotuloAnterior)}`,
    julgamento: null,
  })
  const montar = (subiu: boolean, quanto: string, quantoFalado: string): Variacao => {
    const avaliacao = melhorQuando === 'neutro' ? 'neutro' : subiu === (melhorQuando === 'maior') ? 'bom' : 'ruim'
    return {
      sentido: subiu ? 'subiu' : 'caiu',
      avaliacao,
      texto: `${subiu ? '+' : MENOS}${quanto} ${contra}`,
      falado: `${subiu ? 'alta' : 'queda'} de ${quantoFalado} ${contraFalado}`,
      julgamento: avaliacao === 'bom' ? 'melhora' : avaliacao === 'ruim' ? 'piora' : null,
    }
  }

  if (formato === 'percentual') {
    const pontos = Math.round((valor - anterior) * 100)
    if (pontos === 0) return igual()
    const abs = Math.abs(pontos)
    return montar(pontos > 0, `${abs} p.p.`, `${abs} ${abs === 1 ? 'ponto percentual' : 'pontos percentuais'}`)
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

export function Indicador({
  rotulo,
  valor,
  formato = 'numero',
  anterior,
  rotuloAnterior,
  melhorQuando = 'maior',
  historico,
  detalhe,
  variante = 'bloco',
  className,
}: IndicadorProps) {
  const texto = formatarValorIndicador(valor, formato)
  const variacao = calcularVariacao(valor, anterior, { formato, rotuloAnterior, melhorQuando })

  if (variante === 'linha') {
    return (
      <div className={cx('vz-indicador', className)} data-variante="linha">
        <p className="vz-ind-linha">
          <span className="vz-ind-rotulo">{rotulo}</span>
          <span className="vz-ind-fio" aria-hidden="true" />
          <span className="vz-ind-valor">{texto}</span>
        </p>
        {variacao && <LinhaVariacao variacao={variacao} />}
        {detalhe && <p className="vz-ind-detalhe">{detalhe}</p>}
      </div>
    )
  }

  return (
    <div className={cx('vz-indicador', className)} data-variante="bloco">
      <p className="vz-ind-rotulo">{rotulo}</p>
      <div className="vz-ind-corpo">
        <p className="vz-ind-valor">{texto}</p>
        {historico && historico.length > 1 && <Historico pontos={historico} formato={formato} />}
      </div>
      {variacao && <LinhaVariacao variacao={variacao} />}
      {detalhe && <p className="vz-ind-detalhe">{detalhe}</p>}
    </div>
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
