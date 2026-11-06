import type { LucideIcon } from 'lucide-react'
import { Inbox } from 'lucide-react'
import type { ReactNode } from 'react'
import { cx } from '@/lib/cx'

export interface EmptyStateProps {
  icone?: LucideIcon
  /** O que está vazio, dito com as palavras do produto ("Nenhum diálogo neste mês"). */
  titulo: ReactNode
  /** O que fazer a seguir ou por que está vazio. */
  descricao?: ReactNode
  /** Botão ou link que resolve (ex.: "Cadastrar morador", "Limpar filtros"). */
  acao?: ReactNode
  /** Versão menor, para dentro de seções. */
  compacto?: boolean
  className?: string
}

/** Estado vazio que ensina o próximo passo, em vez de só dizer "nada aqui". */
export function EmptyState({ icone: Icone = Inbox, titulo, descricao, acao, compacto, className }: EmptyStateProps) {
  return (
    <div
      className={cx(
        'flex flex-col items-center rounded-md border border-dashed border-fio-controle/70 text-center',
        compacto ? 'gap-2 px-4 py-6' : 'gap-3 px-6 py-10 lg:py-14',
        className,
      )}
    >
      <Icone className={cx('text-tinta-3', compacto ? 'size-6' : 'size-8')} strokeWidth={1.75} aria-hidden />
      <div className="flex max-w-[52ch] flex-col gap-1">
        <p className={cx('font-semibold text-tinta', compacto ? 'text-base' : 'text-lg')}>{titulo}</p>
        {descricao && <p className="text-base text-tinta-2">{descricao}</p>}
      </div>
      {acao && <div className="mt-1 flex flex-wrap justify-center gap-2">{acao}</div>}
    </div>
  )
}
