import type { LucideIcon } from 'lucide-react'
import { Inbox } from 'lucide-react'
import type { ReactNode } from 'react'
import { cn } from 'cn'
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from '@/components/shadcn/empty'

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

/** Estado vazio (Empty do shadcn) que ensina o próximo passo, em vez de só dizer "nada aqui". */
export function EmptyState({ icone: Icone = Inbox, titulo, descricao, acao, compacto, className }: EmptyStateProps) {
  return (
    <Empty
      className={cn(
        'border border-dashed border-fio-controle/45 wrap-anywhere',
        compacto ? 'gap-3 px-4 py-6' : 'px-4 py-10 sm:px-8 lg:py-14',
        className,
      )}
    >
      <EmptyHeader className={cn('max-w-[52ch]', compacto && 'gap-1.5')}>
        <EmptyMedia variant="icon" className={cn('bg-accent text-muted-foreground', compacto ? 'mb-1 size-9' : 'size-11')}>
          <Icone className={compacto ? 'size-5' : 'size-6'} strokeWidth={1.75} aria-hidden />
        </EmptyMedia>
        <EmptyTitle className={cn('font-semibold text-foreground', compacto && 'text-base')}>{titulo}</EmptyTitle>
        {descricao && <EmptyDescription className="text-pretty">{descricao}</EmptyDescription>}
      </EmptyHeader>
      {acao && <EmptyContent className="max-w-none flex-row flex-wrap justify-center gap-2">{acao}</EmptyContent>}
    </Empty>
  )
}
