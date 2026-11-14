// Transcrição discreta: mensagens em sequência, sem balões, com autor e horário.
// Usada nos diálogos em que o síndico é parte e nos chamados de suporte.

import type { LucideIcon } from 'lucide-react'
import type { ReactNode } from 'react'
import { cx } from '@/lib/cx'
import { formatarData, formatarHora } from '@/lib/formato'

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
  voce: 'text-primary',
  outro: 'text-foreground',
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
  // Vive dentro de um cartão (o conteúdo de um diálogo, a conversa de um chamado): as mensagens vão
  // de ponta a ponta, separadas só pelos fios entre elas (como as linhas de uma tabela), e o texto
  // alinha com o do cartão.
  return (
    <ol aria-label={rotulo} className={cx('-mx-(--card-spacing) divide-y', className)}>
      {entradas.map((e) => {
        const Icone = e.icone
        return (
          <li key={e.id} className={cx('px-(--card-spacing) py-4', e.papel === 'voce' && 'bg-primary/5')}>
            <p className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-sm">
              <span className={cx('inline-flex items-center gap-1.5 font-semibold', COR_AUTOR[e.papel])}>
                {Icone && <Icone className="size-4 shrink-0" aria-hidden />}
                {e.autor}
              </span>
              {e.em && (
                // A data e o "às 14:03" não se partem; só quando nem os dois cabem numa linha (letra
                // muito grande numa tela estreita) a hora desce para baixo da data, em vez de vazar.
                <time dateTime={e.em} className="min-w-0 text-muted-foreground tabular-nums">
                  <span className="whitespace-nowrap">{formatarData(e.em)}</span>{' '}
                  <span className="whitespace-nowrap">às {formatarHora(e.em)}</span>
                </time>
              )}
            </p>
            {e.nota && <p className="mt-1 text-sm text-muted-foreground">{e.nota}</p>}
            <p className="mt-1.5 max-w-[64ch] text-base whitespace-pre-line text-foreground [overflow-wrap:anywhere]">{e.texto}</p>
          </li>
        )
      })}
    </ol>
  )
}
