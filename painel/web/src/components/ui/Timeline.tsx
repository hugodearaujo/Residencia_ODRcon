import type { LucideIcon } from 'lucide-react'
import { Circle } from 'lucide-react'
import type { ReactNode } from 'react'
import { cn } from 'cn'
import { formatarDataHora } from '@/lib/formato'
import type { Tom } from '@/lib/rotulos'
import { SUPERFICIE_TOM, TEXTO_TOM } from './tons'

export interface ItemTimeline {
  id?: string
  titulo: ReactNode
  /** ISO-8601; mostrado como "06/11/2026 às 14:03". */
  em?: string | null
  descricao?: ReactNode
  icone?: LucideIcon
  tom?: Tom
}

/**
 * Linha do tempo vertical, do primeiro ao último evento (passe já na ordem desejada): nós redondos
 * de 32 px no fundo claro do tom, com o ícone no tom, ligados por um fio.
 */
export function Timeline({ itens, className }: { itens: ItemTimeline[]; className?: string }) {
  return (
    <ol className={cn('flex flex-col', className)}>
      {itens.map((item, i) => {
        const Icone = item.icone ?? Circle
        const tom = item.tom ?? 'neutro'
        const ultimo = i === itens.length - 1
        return (
          <li key={item.id ?? i} className="relative grid grid-cols-[2rem_1fr] gap-3 pb-6 last:pb-0">
            {/* O fio é uma borda, não um fundo: continua visível no alto contraste. */}
            {!ultimo && <span aria-hidden className="absolute top-9 bottom-1 left-4 w-0 -translate-x-1/2 border-l" />}
            <span
              aria-hidden
              className={cn(
                'relative flex size-8 items-center justify-center rounded-full border',
                SUPERFICIE_TOM[tom],
                tom === 'neutro' ? 'text-muted-foreground' : TEXTO_TOM[tom],
              )}
            >
              <Icone className={cn(item.icone ? 'size-4' : 'size-2 fill-current')} />
            </span>
            <div className="min-w-0 pt-1 wrap-anywhere">
              <p className="text-base leading-6 font-medium text-foreground">{item.titulo}</p>
              {item.descricao && <p className="mt-0.5 text-sm text-muted-foreground">{item.descricao}</p>}
              {item.em && (
                <time dateTime={item.em} className="mt-0.5 block text-sm text-muted-foreground tabular-nums">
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
