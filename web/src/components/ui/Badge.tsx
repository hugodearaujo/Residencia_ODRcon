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
import { cn } from 'cn'
import { Badge as BadgeShadcn } from '@/components/shadcn/badge'
import type { AceiteRequerido, Estado, StatusChamado } from '@/api/tipos'
import {
  ROTULO_ACEITE,
  ROTULO_ESTADO,
  ROTULO_STATUS_CHAMADO,
  TOM_ACEITE,
  TOM_ESTADO,
  TOM_STATUS_CHAMADO,
  type Tom,
} from '@/lib/rotulos'
import { PONTO_TOM, TEXTO_TOM } from './tons'

export interface BadgeProps {
  tom?: Tom
  icone?: LucideIcon
  children: ReactNode
  className?: string
  title?: string
}

type VarianteShadcn = 'default' | 'secondary' | 'outline' | 'destructive'

// Cada tom numa variante do Badge do shadcn:
// - estados (acordo, pendente, sem acordo, info): outline em papel, fio claro, texto foreground e o
//   ícone (ou um ponto) na cor do tom, como o status do dashboard-01;
// - crítico: mantém o fundo claro do tom, para o vermelho raro continuar saltando aos olhos;
// - marca ("Novo", resposta nova): o default, na cor primária;
// - neutro (origem, categoria, desativada): secondary.
const VARIANTE: Record<Tom, VarianteShadcn> = {
  neutro: 'secondary',
  marca: 'default',
  acordo: 'outline',
  pendente: 'outline',
  'sem-acordo': 'outline',
  critico: 'destructive',
  info: 'outline',
}

const CLASSE_VARIANTE: Record<VarianteShadcn, string> = {
  default: '',
  secondary: '',
  outline: 'bg-card',
  destructive: 'border-critico/25 bg-critico-fundo text-critico',
}

/** Etiqueta curta com tom. Nunca use só a cor: o texto (e o ícone) carregam o significado. */
export function Badge({ tom = 'neutro', icone: Icone, children, className, title }: BadgeProps) {
  const variante = VARIANTE[tom]
  // No outline o texto é foreground: a cor do tom vai para o ícone ou, sem ícone, para um ponto.
  const corDoTom = variante === 'outline' ? TEXTO_TOM[tom] : undefined
  return (
    <BadgeShadcn
      variant={variante}
      title={title}
      data-tom={tom}
      className={cn(
        // A pílula do shadcn tem 20 px e uma linha só. Aqui ela cresce: abaixo de 1024 px (celular,
        // zoom, letra grande) o rótulo quebra em vez de ser cortado; no computador fica numa linha.
        // O raio em rem é pílula numa linha e canto suave quando quebra.
        'h-auto min-h-5 max-w-full shrink items-start justify-start rounded-[0.6875rem] py-px text-xs leading-[1.125rem] whitespace-normal lg:whitespace-nowrap [&>svg]:size-3.5!',
        CLASSE_VARIANTE[variante],
        className,
      )}
    >
      {Icone ? (
        <Icone data-icon="inline-start" className={cn('mt-0.5 shrink-0', corDoTom)} strokeWidth={2.25} aria-hidden />
      ) : (
        corDoTom && <span aria-hidden className={cn('mt-1.5 size-1.5 shrink-0 rounded-full', PONTO_TOM[tom])} />
      )}
      <span className="min-w-0 [overflow-wrap:break-word] lg:truncate">{children}</span>
    </BadgeShadcn>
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
 * Marca de condomínio de demonstração (dados fictícios): pílula de fio tracejado com o frasco.
 * `compacta`: só o ícone (`true`: sempre, como na barra do celular; `'celular'`: abaixo de
 * 1024 px, com a etiqueta inteira a partir daí). O texto "demonstração" continua para leitores de tela.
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
    <BadgeShadcn
      variant="outline"
      title="Condomínio de demonstração: dados fictícios"
      className={cn(
        'h-auto min-h-5 rounded-full border-dashed bg-transparent py-px text-xs leading-[1.125rem] font-medium',
        sempre ? 'px-1' : celular ? 'px-1 lg:px-2' : 'px-2',
        sobrePlaca ? 'border-gravado-2 text-gravado-2' : 'border-tinta-3 text-muted-foreground',
        className,
      )}
    >
      <FlaskConical aria-hidden />
      <span className={sempre ? 'sr-only' : celular ? 'max-lg:sr-only' : undefined}>demonstração</span>
    </BadgeShadcn>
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
  // A última palavra e a marca formam um bloco só, que desce de linha inteiro. Se nem uma linha
  // inteira comporta os dois (tela estreita com letra grande), a marca desce para baixo da palavra
  // dentro do bloco, em vez de vazar da tela.
  return (
    <span className={className}>
      {texto.slice(0, corte)}
      <span className="inline-flex max-w-full flex-wrap items-center gap-x-2 gap-y-1">
        <span>{texto.slice(corte)}</span>
        <DemoTag compacta={compacta} />
      </span>
    </span>
  )
}

/**
 * Número pequeno ao lado de um rótulo (menu, aba), numa pílula na placa (ou branca sobre a placa).
 * Com `rotulo`, leitores de tela ouvem a frase ("3 casos esperando você") em vez do número solto.
 */
export function Contador({ valor, sobrePlaca, rotulo }: { valor: number; sobrePlaca?: boolean; rotulo?: string }) {
  if (!valor) return null
  return (
    <>
      <BadgeShadcn
        aria-hidden={rotulo ? true : undefined}
        className={cn(
          'h-5 min-w-5 rounded-full px-1.5 py-0 text-xs leading-none font-semibold tabular-nums',
          sobrePlaca ? 'bg-gravado text-placa' : 'bg-placa text-gravado',
        )}
      >
        {valor > 99 ? '99+' : valor}
      </BadgeShadcn>
      {rotulo && <span className="sr-only">, {rotulo}</span>}
    </>
  )
}
