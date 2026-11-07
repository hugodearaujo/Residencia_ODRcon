// Variação contra o período anterior, com ícone e palavras (nunca só a cor), em linha com o
// valor (lista pontilhada "Em números"). O cálculo é o do Indicador das visualizações.

import { calcularVariacao, ICONE_VARIACAO, type FormatoIndicador } from '@/components/viz'
import { cx } from '@/lib/cx'

export interface VariacaoProps {
  valor: number | null
  anterior: number | null | undefined
  formato?: FormatoIndicador
  /** "30 dias anteriores" → "+12% vs. 30 dias anteriores" */
  contra: string
  melhorQuando?: 'maior' | 'menor' | 'neutro'
  className?: string
}

export function Variacao({ valor, anterior, formato = 'numero', contra, melhorQuando = 'maior', className }: VariacaoProps) {
  const variacao = calcularVariacao(valor, anterior, { formato, rotuloAnterior: contra, melhorQuando })
  if (!variacao) return null
  const Icone = ICONE_VARIACAO[variacao.sentido]

  return (
    <span
      className={cx(
        'inline-flex items-center gap-1 text-sm font-normal tabular-nums',
        variacao.avaliacao === 'bom' ? 'text-acordo' : variacao.avaliacao === 'ruim' ? 'text-sem-acordo' : 'text-tinta-2',
        className,
      )}
    >
      <Icone className="size-3.5 shrink-0" strokeWidth={2.25} aria-hidden />
      <span aria-hidden>{variacao.texto}</span>
      <span className="sr-only">{variacao.falado}</span>
    </span>
  )
}
