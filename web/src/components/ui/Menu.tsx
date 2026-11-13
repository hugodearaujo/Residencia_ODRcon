import { cn } from 'cn'
import type { LucideIcon } from 'lucide-react'
import { Check } from 'lucide-react'
import { Popover as PopoverPrimitive } from 'radix-ui'
import type { ComponentProps, ReactNode } from 'react'
import { Link } from 'react-router'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/shadcn/dropdown-menu'
import {
  PopoverContent as PopoverContentShadcn,
  Popover as PopoverRaiz,
  PopoverTrigger as PopoverTriggerShadcn,
} from '@/components/shadcn/popover'

/**
 * Menu suspenso (DropdownMenu do shadcn):
 * <Menu><MenuTrigger asChild><Button>…</Button></MenuTrigger>
 *   <MenuContent><MenuItem icone={Pencil} onSelect={…}>Editar</MenuItem></MenuContent></Menu>
 */
export const Menu = DropdownMenu
export const MenuTrigger = DropdownMenuTrigger

// Superfície flutuante: papel branco, anel de 10% e sombra md do shadcn. Em alto contraste o anel
// (box-shadow) some, então entra uma borda de 1px. Entra em 160 ms e sai em 120 ms.
const CLASSE_FLUTUANTE =
  'shadow-md forced-colors:border data-open:duration-160 data-open:ease-saida data-closed:duration-120 data-closed:ease-in'

export function MenuContent({
  className,
  align = 'end',
  sideOffset = 4,
  collisionPadding = 8,
  ...props
}: ComponentProps<typeof DropdownMenuContent>) {
  return (
    <DropdownMenuContent
      align={align}
      sideOffset={sideOffset}
      collisionPadding={collisionPadding}
      className={cn(
        CLASSE_FLUTUANTE,
        // Pelo menos 13rem ou a largura de quem abriu; o resto vem do conteúdo. Nem o mínimo passa da
        // tela (com a letra do navegador grande, 13rem já não cabe a 320 px).
        'w-auto min-w-[min(max(13rem,var(--radix-dropdown-menu-trigger-width)),calc(100vw-1rem))] max-w-[calc(100vw-1rem)]',
        className,
      )}
      {...props}
    />
  )
}

// Item: 44 px com ponteiro de toque; com mouse, 40 px e 36 px a partir de 1024 px. O destaque é o
// fundo `accent` (mouse e teclado) e, pelo teclado, o anel `marca` de 2px por dentro do item (o fundo
// sozinho fica abaixo de 3:1). Em alto contraste o fundo some: o item destacado ganha o contorno.
const CLASSE_ITEM = cn(
  'min-h-10 gap-2.5 px-2.5 text-base lg:min-h-9 pointer-coarse:min-h-11',
  'outline-none focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-solid',
  'forced-colors:data-highlighted:outline-2 forced-colors:data-highlighted:-outline-offset-2 forced-colors:data-highlighted:outline-solid',
)
const CLASSE_ICONE = 'size-4 shrink-0 text-muted-foreground'

export interface MenuItemProps extends ComponentProps<typeof DropdownMenuItem> {
  icone?: LucideIcon
  /** Ação destrutiva: texto e ícone em `critico`. */
  perigo?: boolean
}

export function MenuItem({ icone: Icone, perigo, variant, className, children, ...props }: MenuItemProps) {
  return (
    <DropdownMenuItem variant={perigo ? 'destructive' : variant} className={cn(CLASSE_ITEM, className)} {...props}>
      {Icone && <Icone className={CLASSE_ICONE} aria-hidden />}
      {children}
    </DropdownMenuItem>
  )
}

/** Item de menu que navega (rota interna). */
export function MenuLinkItem({
  to,
  icone: Icone,
  children,
  atual,
  className,
}: {
  to: string
  icone?: LucideIcon
  children: ReactNode
  /** Marca o item como a opção atual (ex.: condomínio aberto). */
  atual?: boolean
  className?: string
}) {
  return (
    <DropdownMenuItem asChild className={cn(CLASSE_ITEM, className)}>
      <Link to={to} aria-current={atual ? 'true' : undefined}>
        {Icone && <Icone className={CLASSE_ICONE} aria-hidden />}
        <span className="min-w-0 flex-1">{children}</span>
        {atual && <Check className="size-4 shrink-0 text-primary" role="img" aria-label="atual" />}
      </Link>
    </DropdownMenuItem>
  )
}

export function MenuSeparator({ className }: { className?: string }) {
  return <DropdownMenuSeparator className={className} />
}

export function MenuLabel({ className, ...props }: ComponentProps<typeof DropdownMenuLabel>) {
  return <DropdownMenuLabel className={cn('px-2.5 py-1.5 text-xs font-medium text-muted-foreground', className)} {...props} />
}

/**
 * Popover (Popover do shadcn): conteúdo flutuante que não é menu (ajuda, filtros curtos).
 * <Popover><PopoverTrigger asChild>…</PopoverTrigger><PopoverContent>…</PopoverContent></Popover>
 */
export const Popover = PopoverRaiz
export const PopoverTrigger = PopoverTriggerShadcn
export const PopoverClose = PopoverPrimitive.Close

export function PopoverContent({
  className,
  align = 'start',
  sideOffset = 4,
  collisionPadding = 8,
  ...props
}: ComponentProps<typeof PopoverContentShadcn>) {
  return (
    <PopoverContentShadcn
      align={align}
      sideOffset={sideOffset}
      collisionPadding={collisionPadding}
      className={cn(
        CLASSE_FLUTUANTE,
        // Bloco simples (quem usa monta o próprio espaçamento); rola em vez de passar da tela.
        'block w-72 max-w-[calc(100vw-1rem)] max-h-(--radix-popover-content-available-height) overflow-y-auto text-base',
        className,
      )}
      {...props}
    />
  )
}
