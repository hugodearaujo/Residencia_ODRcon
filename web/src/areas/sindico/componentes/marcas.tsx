// Marcas pequenas usadas nas listas do síndico.

import { Check, Minus, Sparkle } from 'lucide-react'
import type { OrigemSindico } from '@/api/tipos'
import { Badge, useAgora } from '@/components/ui'
import { cx } from '@/lib/cx'
import { diasDesde, formatarDataHora, formatarRelativo } from '@/lib/formato'
import { DESCRICAO_ORIGEM, rotuloOrigem } from '@/lib/rotulos'

/** Aberto ou encerrado depois da sua última visita. */
export function MarcaNovo({ className }: { className?: string }) {
  return (
    <Badge tom="marca" icone={Sparkle} className={className} title="Aberto ou encerrado depois da sua última visita">
      Novo
    </Badge>
  )
}

/** Origem de um caso com o síndico. */
export function OrigemBadge({ origem, className }: { origem: OrigemSindico; className?: string }) {
  return (
    <Badge tom="neutro" className={className} title={DESCRICAO_ORIGEM[origem]}>
      {rotuloOrigem(origem)}
    </Badge>
  )
}

/** Sim/Não com ícone e texto (nunca só cor). */
export function SimNao({ valor, sim = 'Sim', nao = 'Não' }: { valor: boolean; sim?: string; nao?: string }) {
  return valor ? (
    <span className="inline-flex items-center gap-1.5 text-tinta">
      <Check className="size-4 shrink-0 text-acordo" strokeWidth={2.5} aria-hidden />
      {sim}
    </span>
  ) : (
    <span className="inline-flex items-center gap-1.5 text-tinta-2">
      <Minus className="size-4 shrink-0 text-tinta-3" aria-hidden />
      {nao}
    </span>
  )
}

/**
 * Há quanto tempo algo espera ("há 4 dias"). A partir de `alertaDias`, o texto fica no tom
 * de pendente e em negrito: o que está parado há tempo chama a atenção sem depender da cor.
 */
export function Idade({
  desde,
  prefixo,
  alertaDias = 5,
  className,
}: {
  desde: string
  prefixo?: string
  alertaDias?: number
  className?: string
}) {
  const agora = useAgora()
  const dias = diasDesde(desde, agora) ?? 0
  const alerta = dias >= alertaDias
  return (
    <time
      dateTime={desde}
      title={formatarDataHora(desde)}
      className={cx('tabular-nums', alerta ? 'font-semibold text-pendente' : 'text-tinta-2', className)}
    >
      {prefixo ? `${prefixo} ` : ''}
      {formatarRelativo(desde, agora)}
    </time>
  )
}
