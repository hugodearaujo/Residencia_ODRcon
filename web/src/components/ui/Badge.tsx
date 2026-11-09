import type { LucideIcon } from 'lucide-react'
import {
  Ban,
  CircleCheck,
  CircleDashed,
  CircleX,
  Clock3,
  FlaskConical,
  Headset,
  Hourglass,
  MessageSquareReply,
  Scale,
  ShieldAlert,
} from 'lucide-react'
import type { ReactNode } from 'react'
import type { AceiteRequerido, Estado, StatusChamado } from '@/api/tipos'
import { cx } from '@/lib/cx'
import {
  ROTULO_ACEITE,
  ROTULO_ESTADO,
  ROTULO_STATUS_CHAMADO,
  TOM_ACEITE,
  TOM_ESTADO,
  TOM_STATUS_CHAMADO,
  type Tom,
} from '@/lib/rotulos'
import { CLASSE_TOM } from './tons'

export interface BadgeProps {
  tom?: Tom
  icone?: LucideIcon
  children: ReactNode
  className?: string
  title?: string
}

/** Etiqueta curta com tom. Nunca use só a cor: o texto (e o ícone) carregam o significado. */
export function Badge({ tom = 'neutro', icone: Icone, children, className, title }: BadgeProps) {
  return (
    <span
      title={title}
      className={cx(
        // Abaixo de 1024 px (celular, zoom, texto grande) o rótulo quebra em vez de ser cortado;
        // no computador continua numa linha, como nas tabelas.
        'inline-flex max-w-full items-start gap-1 rounded-xs px-1.5 py-px text-sm leading-5 font-medium lg:whitespace-nowrap',
        CLASSE_TOM[tom],
        className,
      )}
    >
      {Icone && <Icone className="mt-[3px] size-3.5 shrink-0" strokeWidth={2.25} aria-hidden />}
      <span className="min-w-0 [overflow-wrap:break-word] lg:truncate">{children}</span>
    </span>
  )
}

export const ICONE_ESTADO: Record<Estado, LucideIcon> = {
  AGUARDANDO_REQUERIDO_ACEITAR: Clock3,
  AGUARDANDO_REQUERENTE_AVALIAR: MessageSquareReply,
  AGUARDANDO_REQUERIDO_PROPOSTA: Scale,
  ENCERRADO_COM_ACORDO: CircleCheck,
  ENCERRADO_SEM_ACORDO: CircleX,
}

/** Situação do diálogo: rótulo do contrato + cor + ícone. */
export function StatusBadge({ estado, className }: { estado: Estado; className?: string }) {
  return (
    <Badge tom={TOM_ESTADO[estado]} icone={ICONE_ESTADO[estado]} className={className}>
      {ROTULO_ESTADO[estado]}
    </Badge>
  )
}

const ICONE_STATUS_CHAMADO: Record<StatusChamado, LucideIcon> = {
  aberto: CircleDashed,
  em_atendimento: Headset,
  resolvido: CircleCheck,
}

/** Status do chamado de suporte. */
export function StatusChamadoBadge({ status, className }: { status: StatusChamado; className?: string }) {
  return (
    <Badge tom={TOM_STATUS_CHAMADO[status]} icone={ICONE_STATUS_CHAMADO[status]} className={className}>
      {ROTULO_STATUS_CHAMADO[status]}
    </Badge>
  )
}

const ICONE_ACEITE: Record<AceiteRequerido, LucideIcon> = {
  ACEITO: CircleCheck,
  RECUSADO: Ban,
  PENDENTE: Hourglass,
  ENCERRADO_PELA_SOPHIA: ShieldAlert,
}

/** Situação do aceite do termo por quem recebeu o convite. */
export function AceiteBadge({ aceite, className }: { aceite: AceiteRequerido; className?: string }) {
  return (
    <Badge tom={TOM_ACEITE[aceite]} icone={ICONE_ACEITE[aceite]} className={className}>
      {ROTULO_ACEITE[aceite]}
    </Badge>
  )
}

/**
 * Marca de condomínio de demonstração (dados fictícios). `compacta`: só o ícone (`true`: sempre, como
 * na barra do celular; `'celular'`: abaixo de 1024 px, com a etiqueta inteira a partir daí). O texto
 * "demonstração" continua para leitores de tela.
 */
export function DemoTag({
  sobrePlaca,
  compacta,
  className,
}: {
  sobrePlaca?: boolean
  compacta?: boolean | 'celular'
  className?: string
}) {
  const sempre = compacta === true
  const celular = compacta === 'celular'
  return (
    <span
      title="Condomínio de demonstração: dados fictícios"
      className={cx(
        'inline-flex shrink-0 items-center gap-1 rounded-xs border border-dashed text-xs leading-5 font-medium',
        sempre ? 'px-1 py-0.5' : celular ? 'px-1 py-0.5 lg:px-1.5 lg:py-0' : 'px-1.5',
        sobrePlaca ? 'border-gravado-2 text-gravado-2' : 'border-tinta-3 text-tinta-2',
        className,
      )}
    >
      <FlaskConical className="size-3" aria-hidden />
      <span className={sempre ? 'sr-only' : celular ? 'max-lg:sr-only' : undefined}>demonstração</span>
    </span>
  )
}

/**
 * Nome de condomínio com a marca de demonstração colada na última palavra: quando o nome
 * quebra linha, a marca desce junto com a palavra, nunca sozinha.
 */
export function NomeComDemo({
  nome,
  demo,
  compacta,
  className,
}: {
  nome: string
  demo: boolean
  /** Como em DemoTag: `true` só o ícone; `'celular'` só o ícone abaixo de 1024 px. */
  compacta?: boolean | 'celular'
  className?: string
}) {
  if (!demo) return <span className={className}>{nome}</span>
  const texto = nome.trim()
  const corte = texto.lastIndexOf(' ') + 1
  return (
    <span className={className}>
      {texto.slice(0, corte)}
      <span className="whitespace-nowrap">
        {texto.slice(corte)}
        <DemoTag compacta={compacta} className="ml-2 align-middle" />
      </span>
    </span>
  )
}

/**
 * Número pequeno ao lado de um rótulo (menu, aba). Com `rotulo`, leitores de tela ouvem a frase
 * ("3 casos esperando você") em vez do número solto.
 */
export function Contador({ valor, sobrePlaca, rotulo }: { valor: number; sobrePlaca?: boolean; rotulo?: string }) {
  if (!valor) return null
  return (
    <>
      <span
        aria-hidden={rotulo ? true : undefined}
        className={cx(
          'inline-flex min-w-6 items-center justify-center rounded-xs px-1.5 text-sm leading-6 font-semibold tabular-nums',
          sobrePlaca ? 'bg-gravado text-placa' : 'bg-placa text-gravado',
        )}
      >
        {valor > 99 ? '99+' : valor}
      </span>
      {rotulo && <span className="sr-only">, {rotulo}</span>}
    </>
  )
}
