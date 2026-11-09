import * as RadixMenu from '@radix-ui/react-dropdown-menu'
import * as RadixPopover from '@radix-ui/react-popover'
import type { LucideIcon } from 'lucide-react'
import { Check } from 'lucide-react'
import type { ComponentProps, ReactNode } from 'react'
import { Link } from 'react-router'
import { cx } from '@/lib/cx'

/**
 * Menu suspenso (Radix DropdownMenu):
 * <Menu><MenuTrigger asChild><Button>…</Button></MenuTrigger>
 *   <MenuContent><MenuItem icone={Pencil} onSelect={…}>Editar</MenuItem></MenuContent></Menu>
 */
export const Menu = RadixMenu.Root
export const MenuTrigger = RadixMenu.Trigger

const CLASSE_FLUTUANTE =
  'z-50 rounded-md border border-fio bg-superficie shadow-sobreposicao data-[state=open]:animate-surgir data-[state=closed]:animate-sumir'

export function MenuContent({ className, align = 'end', sideOffset = 6, ...props }: ComponentProps<typeof RadixMenu.Content>) {
  return (
    <RadixMenu.Portal>
      <RadixMenu.Content
        align={align}
        sideOffset={sideOffset}
        collisionPadding={8}
        className={cx(CLASSE_FLUTUANTE, 'max-h-[var(--radix-dropdown-menu-content-available-height)] min-w-52 overflow-y-auto p-1', className)}
        {...props}
      />
    </RadixMenu.Portal>
  )
}

// Item destacado: fundo superficie-2 (mouse e teclado) e, pelo teclado, o anel de 2px `marca` por
// dentro do item (7,7:1 sobre o fundo; o fundo sozinho dava 1,16:1 e não bastava como indicador).
const CLASSE_ITEM =
  'flex min-h-11 cursor-pointer items-center gap-2.5 rounded-sm px-2.5 text-base text-tinta outline-none select-none focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-solid lg:min-h-10 data-[disabled]:pointer-events-none data-[disabled]:opacity-55 data-[highlighted]:bg-superficie-2'

export interface MenuItemProps extends ComponentProps<typeof RadixMenu.Item> {
  icone?: LucideIcon
  perigo?: boolean
}

export function MenuItem({ icone: Icone, perigo, className, children, ...props }: MenuItemProps) {
  return (
    <RadixMenu.Item className={cx(CLASSE_ITEM, perigo && 'text-critico', className)} {...props}>
      {Icone && <Icone className={cx('size-[1.125rem] shrink-0', perigo ? 'text-critico' : 'text-tinta-2')} aria-hidden />}
      {children}
    </RadixMenu.Item>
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
    <RadixMenu.Item asChild className={cx(CLASSE_ITEM, className)}>
      <Link to={to} aria-current={atual ? 'true' : undefined}>
        {Icone && <Icone className="size-[1.125rem] shrink-0 text-tinta-2" aria-hidden />}
        <span className="min-w-0 flex-1">{children}</span>
        {atual && <Check className="size-4 shrink-0 text-marca" aria-label="atual" />}
      </Link>
    </RadixMenu.Item>
  )
}

export function MenuSeparator({ className }: { className?: string }) {
  return <RadixMenu.Separator className={cx('-mx-1 my-1 h-px bg-fio', className)} />
}

export function MenuLabel({ className, ...props }: ComponentProps<typeof RadixMenu.Label>) {
  return <RadixMenu.Label className={cx('px-2.5 py-2 text-sm text-tinta-2', className)} {...props} />
}

/**
 * Popover (Radix): conteúdo flutuante que não é menu (ajuda, filtros curtos).
 * <Popover><PopoverTrigger asChild>…</PopoverTrigger><PopoverContent>…</PopoverContent></Popover>
 */
export const Popover = RadixPopover.Root
export const PopoverTrigger = RadixPopover.Trigger
export const PopoverClose = RadixPopover.Close

export function PopoverContent({ className, align = 'start', sideOffset = 6, ...props }: ComponentProps<typeof RadixPopover.Content>) {
  return (
    <RadixPopover.Portal>
      <RadixPopover.Content
        align={align}
        sideOffset={sideOffset}
        collisionPadding={8}
        className={cx(CLASSE_FLUTUANTE, 'w-72 max-w-[calc(100vw-1rem)] p-4 text-base text-tinta', className)}
        {...props}
      />
    </RadixPopover.Portal>
  )
}
