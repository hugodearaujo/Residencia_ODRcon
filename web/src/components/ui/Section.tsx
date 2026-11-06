import { useId, type ReactNode } from 'react'
import { cx } from '@/lib/cx'

export interface SectionProps {
  titulo: ReactNode
  descricao?: ReactNode
  acoes?: ReactNode
  /**
   * plana (padrão): conteúdo direto no chão, abaixo do fio.
   * painel: conteúdo numa superfície clara com fio de 1px. Nunca ponha um painel dentro de outro.
   */
  variante?: 'plana' | 'painel'
  /** Nível do título: 2 (padrão) ou 3 para subseções. */
  nivel?: 2 | 3
  id?: string
  className?: string
  children: ReactNode
}

/** Região com título e fio de 1px. Separa blocos de uma página sem cartões dentro de cartões. */
export function Section({ titulo, descricao, acoes, variante = 'plana', nivel = 2, id, className, children }: SectionProps) {
  const idTitulo = useId()
  const Titulo = nivel === 2 ? 'h2' : 'h3'
  return (
    <section id={id} aria-labelledby={idTitulo} className={cx('min-w-0', className)}>
      <div className="flex flex-wrap items-end justify-between gap-x-4 gap-y-2 border-b border-fio pb-2.5">
        <div className="min-w-0">
          <Titulo id={idTitulo} className={cx('font-semibold text-tinta', nivel === 2 ? 'text-xl' : 'text-lg')}>
            {titulo}
          </Titulo>
          {descricao && <p className="mt-0.5 text-sm text-tinta-2">{descricao}</p>}
        </div>
        {acoes && <div className="flex flex-wrap items-center gap-2">{acoes}</div>}
      </div>
      <div className={cx('mt-4', variante === 'painel' && 'rounded-md border border-fio bg-superficie p-4 lg:p-5')}>
        {children}
      </div>
    </section>
  )
}
