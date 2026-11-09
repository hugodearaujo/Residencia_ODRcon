import type { ReactNode } from 'react'
import { cx } from '@/lib/cx'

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
      <dl className={cx('flex flex-col', className)}>
        {itens.map((item, i) => (
          <div key={item.id ?? i} className="flex min-h-9 items-baseline gap-2 py-1">
            {/* Em tela estreita: rótulo curto nunca quebra por causa do valor; rótulo longo quebra a partir de 60%;
                o valor encolhe e quebra (a variação vai para a linha de baixo). O fio pontilhado continua entre os dois. */}
            <dt className="max-w-[60%] shrink-0 text-base text-tinta-2">{item.termo}</dt>
            <span aria-hidden className="min-w-4 flex-1 translate-y-[-0.3em] border-b border-dotted border-fio-controle" />
            <dd className="min-w-0 text-right text-lg font-semibold text-tinta tabular-nums">{item.valor}</dd>
          </div>
        ))}
      </dl>
    )
  }

  if (variante === 'empilhada') {
    return (
      <dl className={cx('grid grid-cols-[repeat(auto-fill,minmax(11rem,1fr))] gap-x-6 gap-y-4', className)}>
        {itens.map((item, i) => (
          <div key={item.id ?? i} className="flex min-w-0 flex-col gap-0.5">
            <dt className="text-sm text-tinta-2">{item.termo}</dt>
            <dd className="text-base font-medium text-tinta">{item.valor}</dd>
          </div>
        ))}
      </dl>
    )
  }

  return (
    <dl className={cx('divide-y divide-fio border-y border-fio', className)}>
      {itens.map((item, i) => (
        <div key={item.id ?? i} className="grid gap-1 py-3 sm:grid-cols-[minmax(9rem,15rem)_1fr] sm:gap-6">
          <dt className="text-sm font-medium text-tinta-2 sm:text-base sm:font-normal">{item.termo}</dt>
          <dd className="min-w-0 text-base text-tinta [overflow-wrap:anywhere]">{item.valor}</dd>
        </div>
      ))}
    </dl>
  )
}
