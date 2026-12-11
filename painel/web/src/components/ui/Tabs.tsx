import type { ComponentProps } from 'react'
import { cn } from 'cn'
import {
  Tabs as TabsShadcn,
  TabsContent as TabsContentShadcn,
  TabsList as TabsListShadcn,
  TabsTrigger as TabsTriggerShadcn,
} from '@/components/shadcn/tabs'

/**
 * Abas (Tabs do shadcn): <Tabs defaultValue="a"><TabsList><TabsTrigger value="a">A</TabsTrigger></TabsList>
 * <TabsContent value="a">…</TabsContent></Tabs>
 *
 * A lista é `linha` por padrão (variante line do shadcn), para navegar entre seções de uma página;
 * `pilula` (a default do shadcn) serve a escolhas curtas.
 */
export function Tabs({ className, ...props }: ComponentProps<typeof TabsShadcn>) {
  // O espaço entre a lista e o conteúdo fica no TabsContent (pt-5), como antes.
  return <TabsShadcn className={cn('gap-0', className)} {...props} />
}

export interface TabsListProps extends Omit<ComponentProps<typeof TabsListShadcn>, 'variant'> {
  variante?: 'linha' | 'pilula'
}

const LISTA = {
  // Fio claro embaixo (sombra interna: o indicador da aba ativa cobre o fio). Com letra grande ou
  // tela estreita, as abas que não cabem descem para a linha de baixo: nenhuma fica fora da vista.
  linha:
    'w-full flex-wrap justify-start gap-x-1 rounded-none p-0 group-data-horizontal/tabs:h-auto shadow-[inset_0_-1px_0_var(--color-border)]',
  // Trilho rebaixado, igual no chão e no papel.
  pilula: 'max-w-full flex-wrap bg-trilho group-data-horizontal/tabs:h-auto',
} as const

export function TabsList({ variante = 'linha', className, ...props }: TabsListProps) {
  return (
    <TabsListShadcn
      variant={variante === 'linha' ? 'line' : 'default'}
      className={cn(LISTA[variante], className)}
      {...props}
    />
  )
}

export function TabsTrigger({ className, ...props }: ComponentProps<typeof TabsTriggerShadcn>) {
  return (
    <TabsTriggerShadcn
      className={cn(
        // Texto secundário em tinta-2 (7:1): o foreground/60 do shadcn fica abaixo de 4,5:1.
        'h-auto text-muted-foreground focus-visible:outline-hidden',
        // Linha: 36 px com mouse e 44 px no toque, largura do rótulo, indicador de 2 px na cor da
        // marca, e o anel por dentro (por fora ele passaria por cima do fio e da aba vizinha). Um
        // rótulo mais largo que a lista inteira (letra grande num celular estreito) quebra a linha.
        'group-data-[variant=line]/tabs-list:min-h-9 group-data-[variant=line]/tabs-list:max-w-full group-data-[variant=line]/tabs-list:flex-none group-data-[variant=line]/tabs-list:px-3 group-data-[variant=line]/tabs-list:text-base group-data-[variant=line]/tabs-list:whitespace-normal',
        'group-data-[variant=line]/tabs-list:pointer-coarse:min-h-11 group-data-[variant=line]/tabs-list:focus-visible:ring-inset',
        'after:bg-primary group-data-horizontal/tabs:after:bottom-0',
        // Pílula: a aba ativa em papel, com fio `tinta-3` (3,9:1 contra o trilho) além da sombra.
        'group-data-[variant=default]/tabs-list:min-h-7.5 group-data-[variant=default]/tabs-list:pointer-coarse:min-h-11 group-data-[variant=default]/tabs-list:data-active:border-tinta-3 data-active:bg-card',
        // Alto contraste do Windows: o indicador (fundo) some; a aba ativa vira o realce do sistema.
        // O `!` vence o fundo transparente da variante line (regra do shadcn mais específica).
        'forced-colors:data-active:bg-[Highlight]! forced-colors:data-active:text-[HighlightText]! forced-colors:data-active:forced-color-adjust-none',
        className,
      )}
      {...props}
    />
  )
}

export function TabsContent({ className, ...props }: ComponentProps<typeof TabsContentShadcn>) {
  // O painel recebe o foco pelo Tab (Radix): o contorno global volta a aparecer nele.
  return <TabsContentShadcn className={cn('pt-5 text-base focus-visible:outline-solid', className)} {...props} />
}
