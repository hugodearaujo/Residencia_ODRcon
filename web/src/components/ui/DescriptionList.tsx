import type { ReactNode } from 'react'
import { cn } from 'cn'

export interface ItemDescricao {
  termo: ReactNode
  valor: ReactNode
  /**
   * Linha de contexto embaixo do valor (variação, "de 120 unidades"). Na pontilhada ela desce para
   * uma linha própria, alinhada à direita: o fio pontilhado vai até o número, não até o texto mais
   * largo de baixo.
   */
  detalhe?: ReactNode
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
      // Coluna estreita (abaixo de 18rem: celular estreito ou letra grande do navegador): o rótulo fica
      // numa linha e o valor desce para a de baixo, à direita, sem o fio pontilhado; assim nem o rótulo
      // nem a variação embaixo do valor se partem letra a letra. A medida em rem acompanha a letra.
      <dl className={cn('@container/pares flex flex-col wrap-break-word', className)}>
        {itens.map((item, i) => (
          // Grade: rótulo (até 60%), fio pontilhado e valor na mesma linha; o detalhe embaixo, na
          // largura toda e alinhado à direita. O rótulo longo quebra a partir de 60% e hifeniza
          // ("Diá-logos"); o valor encolhe e quebra; o fio fica entre os dois.
          <div
            key={item.id ?? i}
            className="grid min-h-9 grid-cols-[fit-content(60%)_minmax(1rem,1fr)_minmax(0,auto)] items-baseline gap-x-2 py-1 @max-[18rem]/pares:grid-cols-1 @max-[18rem]/pares:gap-y-0.5"
          >
            <dt className="text-base text-muted-foreground [hyphens:auto]">{item.termo}</dt>
            <span
              aria-hidden
              className="translate-y-[-0.3em] border-b border-dotted border-fio-controle/70 @max-[18rem]/pares:hidden"
            />
            <dd className="min-w-0 text-right text-lg font-semibold text-foreground tabular-nums @max-[18rem]/pares:justify-self-end">
              {item.valor}
            </dd>
            {item.detalhe && (
              <dd className="col-span-full text-right text-sm text-balance text-muted-foreground">{item.detalhe}</dd>
            )}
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
            <dd className="text-base font-medium text-foreground">
              {item.valor}
              {item.detalhe && <span className="block text-sm font-normal text-muted-foreground">{item.detalhe}</span>}
            </dd>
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
          <dd className="min-w-0 text-base text-foreground">
            {item.valor}
            {item.detalhe && <span className="block text-sm text-muted-foreground">{item.detalhe}</span>}
          </dd>
        </div>
      ))}
    </dl>
  )
}
