import type { LucideIcon } from 'lucide-react'
import { Circle } from 'lucide-react'
import type { ReactNode } from 'react'
import { cx } from '@/lib/cx'
import { formatarDataHora } from '@/lib/formato'
import type { Tom } from '@/lib/rotulos'
import { TEXTO_TOM } from './tons'

export interface ItemTimeline {
  id?: string
  titulo: ReactNode
  /** ISO-8601; mostrado como "06/11/2026 às 14:03". */
  em?: string | null
  descricao?: ReactNode
  icone?: LucideIcon
  tom?: Tom
}

/** Linha do tempo vertical, do primeiro ao último evento (passe já na ordem desejada). */
export function Timeline({ itens, className }: { itens: ItemTimeline[]; className?: string }) {
  return (
    <ol className={cx('flex flex-col', className)}>
      {itens.map((item, i) => {
        const Icone = item.icone ?? Circle
        const ultimo = i === itens.length - 1
        return (
          <li key={item.id ?? i} className="relative grid grid-cols-[2rem_1fr] gap-3 pb-5 last:pb-0">
            {!ultimo && <span aria-hidden className="absolute top-8 bottom-0 left-4 w-px -translate-x-1/2 bg-fio" />}
            <span
              aria-hidden
              className={cx(
                'relative flex size-8 items-center justify-center rounded-full border border-fio bg-superficie',
                TEXTO_TOM[item.tom ?? 'neutro'],
              )}
            >
              <Icone className={cx(item.icone ? 'size-4' : 'size-2 fill-current')} />
            </span>
            <div className="min-w-0 pt-1">
              <p className="text-base font-medium text-tinta">{item.titulo}</p>
              {item.descricao && <p className="mt-0.5 text-base text-tinta-2">{item.descricao}</p>}
              {item.em && (
                <time dateTime={item.em} className="mt-0.5 block text-sm text-tinta-2 tabular-nums">
                  {formatarDataHora(item.em)}
                </time>
              )}
            </div>
          </li>
        )
      })}
    </ol>
  )
}
