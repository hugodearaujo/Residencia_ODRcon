import type { ReactNode } from 'react'
import { cn } from 'cn'

export interface ItemDescricao {
  termo: ReactNode
  valor: ReactNode
  /** Chave estável quando `termo` não é texto. */
  id?: string
}

export interface DescriptionListProps {
  itens: ItemDescricao[]
  /**
   * grade (padrão): rótulo à esquerda e valor à direita, linhas separadas por fio (dados cadastrais).
   * pontilhada: rótulo … valor ligados por fio pontilhado, número alinhado à direita ("o mês em números").
   * empilhada: rótulo pequeno acima do valor, em colunas (metadados de um detalhe).
   */
  variante?: 'grade' | 'pontilhada' | 'empilhada'
  className?: string
}

/** Pares rótulo/valor (<dl>). */
export function DescriptionList({ itens, variante = 'grade', className }: DescriptionListProps) {
  if (variante === 'pontilhada') {
    return (
      <dl className={cn('flex flex-col wrap-anywhere', className)}>
        {itens.map((item, i) => (
          <div key={item.id ?? i} className="flex min-h-9 items-baseline gap-2 py-1">
            {/* Em tela estreita: rótulo curto nunca quebra por causa do valor; rótulo longo quebra a partir de 60%;
                o valor encolhe e quebra (a variação vai para a linha de baixo). O fio pontilhado continua entre os dois. */}
            <dt className="max-w-[60%] shrink-0 text-base text-muted-foreground">{item.termo}</dt>
            <span aria-hidden className="min-w-4 flex-1 translate-y-[-0.3em] border-b border-dotted border-fio-controle/70" />
            <dd className="min-w-0 text-right text-lg font-semibold text-foreground tabular-nums">{item.valor}</dd>
          </div>
        ))}
      </dl>
    )
  }

  if (variante === 'empilhada') {
    return (
      <dl className={cn('grid grid-cols-[repeat(auto-fill,minmax(min(11rem,100%),1fr))] gap-x-6 gap-y-4 wrap-anywhere', className)}>
        {itens.map((item, i) => (
          <div key={item.id ?? i} className="flex min-w-0 flex-col gap-1">
            <dt className="text-sm text-muted-foreground">{item.termo}</dt>
            <dd className="text-base font-medium text-foreground">{item.valor}</dd>
          </div>
        ))}
      </dl>
    )
  }

  // Só os fios entre as linhas: dentro de um cartão (ou abaixo do título) o primeiro e o último
  // par não ganham fio por fora.
  return (
    <dl className={cn('divide-y wrap-anywhere', className)}>
      {itens.map((item, i) => (
        <div
          key={item.id ?? i}
          className="grid gap-1 py-3 first:pt-0 last:pb-0 sm:grid-cols-[minmax(9rem,15rem)_1fr] sm:gap-6"
        >
          <dt className="text-sm font-medium text-muted-foreground sm:text-base sm:font-normal">{item.termo}</dt>
          <dd className="min-w-0 text-base text-foreground">{item.valor}</dd>
        </div>
      ))}
    </dl>
  )
}
