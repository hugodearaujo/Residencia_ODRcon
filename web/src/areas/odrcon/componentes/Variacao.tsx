// Variação contra o período anterior, com ícone e palavras (nunca só a cor), em linha com o
// valor (lista pontilhada "Em números"). O cálculo é o do Indicador das visualizações.
// É texto corrido: numa coluna estreita (celular) quebra linha, com o ícone preso ao tamanho da
// mudança ("+46%", "+19 p.p."), em vez de empurrar a página para o lado.

import { cn } from 'cn'
import { calcularVariacao, ICONE_VARIACAO, type FormatoIndicador } from '@/components/viz'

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
  // "+19 p.p." (o tamanho da mudança) fica inteiro e preso à seta; o resto ("vs. 30 dias
  // anteriores") quebra onde precisar.
  const resto = variacao.texto.startsWith(variacao.quanto) ? variacao.texto.slice(variacao.quanto.length) : ''
  const quanto = resto ? variacao.quanto : variacao.texto

  return (
    <span
      className={cn(
        'text-sm font-normal tabular-nums',
        variacao.avaliacao === 'bom' ? 'text-acordo' : variacao.avaliacao === 'ruim' ? 'text-sem-acordo' : 'text-muted-foreground',
        className,
      )}
    >
      <span aria-hidden>
        <span className="whitespace-nowrap">
          <Icone className="mr-1 inline-block size-3.5 align-[-0.125em]" strokeWidth={2.25} />
          {quanto}
        </span>
        {resto}
        {/* A palavra diz se é bom ou ruim (não só a cor), como no Indicador. O "·" fica preso à
            palavra de antes: se a linha quebrar ali, nenhuma começa com ele. */}
        {variacao.julgamento && `\u00a0· ${variacao.julgamento}`}
      </span>
      <span className="sr-only">{variacao.julgamento ? `${variacao.falado}, ${variacao.julgamento}` : variacao.falado}</span>
    </span>
  )
}
