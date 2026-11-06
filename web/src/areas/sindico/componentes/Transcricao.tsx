// Transcrição discreta: mensagens em sequência, sem balões, com autor e horário.
// Usada nos diálogos em que o síndico é parte e nos chamados de suporte.

import type { LucideIcon } from 'lucide-react'
import type { ReactNode } from 'react'
import { cx } from '@/lib/cx'
import { formatarDataHora } from '@/lib/formato'

export interface EntradaTranscricao {
  id: string
  autor: ReactNode
  /** Quem fala (apoio = SophIA ou equipe ODRCon): muda só a cor do nome e o ícone, nunca o alinhamento. */
  papel: 'voce' | 'outro' | 'apoio'
  icone?: LucideIcon
  em: string | null
  texto: string
  /** Linha antes do texto (ex.: "Proposta de meio-termo"). */
  nota?: ReactNode
}

const COR_AUTOR: Record<EntradaTranscricao['papel'], string> = {
  voce: 'text-marca',
  outro: 'text-tinta',
  apoio: 'text-info',
}

export function Transcricao({
  entradas,
  rotulo,
  className,
}: {
  entradas: EntradaTranscricao[]
  rotulo: string
  className?: string
}) {
  return (
    <ol aria-label={rotulo} className={cx('divide-y divide-fio rounded-md border border-fio bg-superficie', className)}>
      {entradas.map((e) => {
        const Icone = e.icone
        return (
          <li key={e.id} className={cx('px-4 py-4 sm:px-5', e.papel === 'voce' && 'bg-marca-fundo/35')}>
            <p className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-sm">
              <span className={cx('inline-flex items-center gap-1.5 font-semibold', COR_AUTOR[e.papel])}>
                {Icone && <Icone className="size-4 shrink-0" aria-hidden />}
                {e.autor}
              </span>
              {e.em && (
                <time dateTime={e.em} className="text-tinta-2 tabular-nums">
                  {formatarDataHora(e.em)}
                </time>
              )}
            </p>
            {e.nota && <p className="mt-1 text-sm text-tinta-2">{e.nota}</p>}
            <p className="mt-1.5 max-w-[64ch] text-base whitespace-pre-line text-tinta [overflow-wrap:anywhere]">{e.texto}</p>
          </li>
        )
      })}
    </ol>
  )
}
