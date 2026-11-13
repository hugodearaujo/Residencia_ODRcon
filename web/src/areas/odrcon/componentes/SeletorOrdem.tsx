import { ArrowDownWideNarrow, ArrowUpNarrowWide } from 'lucide-react'
import { useId } from 'react'
import { cn } from 'cn'
import { Button, Select, type Ordenacao } from '@/components/ui'
import { rotuloDirecao, type ChaveOrdem } from './ordenacao'

/**
 * "Ordenar por" + direção. No celular é o único jeito de ordenar (a tabela vira blocos e
 * perde os cabeçalhos); no computador também alcança critérios que não têm coluna própria.
 * O seletor e o botão da direção andam juntos: quando não cabem ao lado do rótulo (tela
 * estreita, letra grande), descem inteiros para a linha de baixo, em vez de vazar.
 */
export function SeletorOrdem<T>({
  chaves,
  ordem,
  aoMudar,
  className,
}: {
  chaves: ChaveOrdem<T>[]
  ordem: Ordenacao
  aoMudar: (ordem: Ordenacao) => void
  className?: string
}) {
  const id = useId()
  const atual = chaves.find((c) => c.id === ordem.coluna) ?? chaves[0]
  const direcao = rotuloDirecao(atual.tipo, ordem.direcao)
  return (
    <div className={cn('flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1.5', className)}>
      <label htmlFor={id} className="shrink-0 text-base text-muted-foreground">
        Ordenar por
      </label>
      <div className="flex min-w-[min(100%,14rem)] flex-1 flex-wrap items-center gap-2 sm:flex-none sm:flex-nowrap">
        <Select
          id={id}
          value={atual.id}
          onChange={(e) => {
            const escolhida = chaves.find((c) => c.id === e.target.value)
            if (escolhida) aoMudar({ coluna: escolhida.id, direcao: escolhida.padrao })
          }}
          className="min-w-[min(100%,10rem)] flex-1 sm:w-60 sm:flex-none"
        >
          {chaves.map((c) => (
            <option key={c.id} value={c.id}>
              {c.rotulo}
            </option>
          ))}
        </Select>
        <Button
          icone={ordem.direcao === 'asc' ? ArrowUpNarrowWide : ArrowDownWideNarrow}
          aria-label={`${direcao}. Inverter a ordem`}
          onClick={() => aoMudar({ coluna: atual.id, direcao: ordem.direcao === 'asc' ? 'desc' : 'asc' })}
          className="shrink-0"
        >
          <span className="max-sm:sr-only">{direcao}</span>
        </Button>
      </div>
    </div>
  )
}
