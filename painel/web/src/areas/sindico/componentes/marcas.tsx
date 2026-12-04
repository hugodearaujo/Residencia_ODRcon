// Marcas pequenas usadas nas listas do síndico.

import { Check, ChevronRight, Minus, Sparkle } from 'lucide-react'
import type { ReactNode } from 'react'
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

/**
 * Sim/Não com ícone e texto (nunca só cor). O ícone vai dentro do texto, na linha de base: fica
 * alinhado com o resto da linha da tabela e, se o texto quebrar, a frase segue embaixo dele.
 */
export function SimNao({ valor, sim = 'Sim', nao = 'Não' }: { valor: boolean; sim?: ReactNode; nao?: ReactNode }) {
  return valor ? (
    <span className="text-foreground">
      <Check className="mr-1.5 inline-block size-4 align-[-0.1875em] text-acordo" strokeWidth={2.5} aria-hidden />
      {sim}
    </span>
  ) : (
    <span className="text-muted-foreground">
      <Minus className="mr-1.5 inline-block size-4 align-[-0.1875em]" aria-hidden />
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
      className={cx('tabular-nums', alerta ? 'font-semibold text-pendente' : 'text-muted-foreground', className)}
    >
      {prefixo ? `${prefixo} ` : ''}
      {/* "há 12 dias" não se parte; a linha quebra antes dele, depois do prefixo. */}
      {formatarRelativo(desde, agora).replace(/ /g, '\u00a0')}
    </time>
  )
}

/**
 * Linha que abre um detalhe: a folga da direita guarda o lugar da seta. Precisa de um ancestral
 * `@container`: abaixo de 16rem de lista (letra muito grande numa tela estreita) a seta sai e o
 * texto fica com o lugar dela.
 */
export const CLASSE_LINHA_COM_SETA = 'px-(--card-spacing) @3xs:pr-[calc(var(--card-spacing)+1.75rem)]'

/**
 * Seta no fim de uma linha que abre um detalhe (a linha precisa de `relative` e `group/linha`):
 * diz, também no toque, que a linha inteira leva a algum lugar. Não recebe clique; quem abre é o
 * link esticado da linha.
 */
export function SetaDaLinha() {
  return (
    <ChevronRight
      aria-hidden
      className="pointer-events-none absolute top-1/2 right-[calc(var(--card-spacing)-0.25rem)] hidden size-5 -translate-y-1/2 text-muted-foreground transition-transform duration-150 ease-saida group-hover/linha:translate-x-0.5 motion-reduce:transition-none @3xs:block"
    />
  )
}
