// Variação contra o período anterior, com ícone e palavras (nunca só a cor). Mesmas regras do
// Indicador das visualizações: percentuais em pontos percentuais, contagens em %.

import { ArrowDownRight, ArrowUpRight, Equal } from 'lucide-react'
import { cx } from '@/lib/cx'
import { formatarNumero } from '@/lib/formato'

const MENOS = '−'

export interface VariacaoProps {
  valor: number | null
  anterior: number | null | undefined
  formato?: 'numero' | 'percentual'
  /** "30 dias anteriores" → "+12% vs. 30 dias anteriores" */
  contra: string
  melhorQuando?: 'maior' | 'menor' | 'neutro'
  className?: string
}

export function Variacao({ valor, anterior, formato = 'numero', contra, melhorQuando = 'maior', className }: VariacaoProps) {
  if (valor === null || anterior === null || anterior === undefined) return null

  let sentido: 'subiu' | 'caiu' | 'igual' = 'igual'
  let quanto = ''
  let quantoFalado = ''
  if (formato === 'percentual') {
    const pontos = Math.round((valor - anterior) * 100)
    if (pontos !== 0) {
      sentido = pontos > 0 ? 'subiu' : 'caiu'
      quanto = `${Math.abs(pontos)} p.p.`
      quantoFalado = `${Math.abs(pontos)} ${Math.abs(pontos) === 1 ? 'ponto percentual' : 'pontos percentuais'}`
    }
  } else if (valor !== anterior) {
    sentido = valor > anterior ? 'subiu' : 'caiu'
    if (anterior === 0) {
      quanto = formatarNumero(Math.abs(valor - anterior))
    } else {
      const pct = Math.abs(((valor - anterior) / Math.abs(anterior)) * 100)
      quanto = pct < 1 ? `${formatarNumero(pct, 1)}%` : `${formatarNumero(Math.round(pct))}%`
    }
    quantoFalado = quanto
  }

  const avaliacao =
    sentido === 'igual' || melhorQuando === 'neutro'
      ? 'neutro'
      : (sentido === 'subiu') === (melhorQuando === 'maior')
        ? 'bom'
        : 'ruim'
  const Icone = sentido === 'subiu' ? ArrowUpRight : sentido === 'caiu' ? ArrowDownRight : Equal
  const texto = sentido === 'igual' ? `igual aos ${contra}` : `${sentido === 'subiu' ? '+' : MENOS}${quanto} vs. ${contra}`
  const falado =
    sentido === 'igual' ? `igual aos ${contra}` : `${sentido === 'subiu' ? 'alta' : 'queda'} de ${quantoFalado} em relação aos ${contra}`

  return (
    <span
      className={cx(
        'inline-flex items-center gap-1 text-sm font-normal tabular-nums',
        avaliacao === 'bom' ? 'text-acordo' : avaliacao === 'ruim' ? 'text-sem-acordo' : 'text-tinta-2',
        className,
      )}
    >
      <Icone className="size-3.5 shrink-0" strokeWidth={2.25} aria-hidden />
      <span aria-hidden>{texto}</span>
      <span className="sr-only">{falado}</span>
    </span>
  )
}
