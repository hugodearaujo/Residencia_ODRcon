import { ChevronsUpDown, LogOut, UserRound } from 'lucide-react'
import type { Area, Sessao } from '@/api/tipos'
import { Avatar, AvatarFallback } from '@/components/shadcn/avatar'
import { SidebarMenu, SidebarMenuButton, SidebarMenuItem, useSidebar } from '@/components/shadcn/sidebar'
import { Menu, MenuContent, MenuItem, MenuLabel, MenuLinkItem, MenuSeparator, MenuTrigger } from '@/components/ui/Menu'
import { cx } from '@/lib/cx'
import { iniciais } from '@/lib/formato'
import { VERSAO } from '@/lib/versao'
import { useSairDaConta } from './useSair'

/** Avatar de iniciais: branco gravado com texto azul sobre a placa; placa com texto gravado no claro. */
function AvatarIniciais({ nome, sobrePlaca, className }: { nome: string; sobrePlaca?: boolean; className?: string }) {
  return (
    <Avatar aria-hidden className={cx('after:hidden', className)}>
      <AvatarFallback
        className={cx(
          'text-sm font-semibold',
          sobrePlaca ? 'bg-sidebar-primary text-sidebar-primary-foreground' : 'bg-placa text-gravado',
        )}
      >
        {iniciais(nome)}
      </AvatarFallback>
    </Avatar>
  )
}

/**
 * A conta no pé da barra (como o NavUser do shadcn): avatar, nome e e-mail; o menu tem Minha conta,
 * Sair e a versão publicada. Recolhida a barra, só o avatar (o nome vai na dica).
 */
export function MenuConta({ area, sessao }: { area: Area; sessao: Sessao }) {
  const { sair } = useSairDaConta(area)
  const { isMobile } = useSidebar()
  const { nome, email } = sessao.usuario

  return (
    <SidebarMenu>
      <SidebarMenuItem>
        <Menu>
          <MenuTrigger asChild>
            <SidebarMenuButton
              size="lg"
              aria-label={`Conta de ${nome}`}
              tooltip={`Conta de ${nome}`}
              className="@container"
            >
              {/* Com a letra grande num painel estreito o avatar sai e o nome ganha o lugar; recolhida, só ele */}
              <AvatarIniciais nome={nome} sobrePlaca className="@max-[12rem]:hidden group-data-[collapsible=icon]:flex!" />
              <span className="grid min-w-0 flex-1 leading-tight">
                <span className="truncate font-medium text-sidebar-primary max-lg:line-clamp-2 max-lg:whitespace-normal">{nome}</span>
                <span className="truncate text-sm">{email}</span>
              </span>
              <ChevronsUpDown className="ml-auto size-4" aria-hidden />
            </SidebarMenuButton>
          </MenuTrigger>
          <MenuContent
            side={isMobile ? 'top' : 'right'}
            align="end"
            sideOffset={8}
            className="w-[min(18rem,calc(100vw-1rem))]"
          >
            <MenuLabel className="flex items-center gap-2.5 py-2">
              <AvatarIniciais nome={nome} />
              <span className="grid min-w-0 flex-1 leading-tight">
                <span className="truncate text-base font-semibold text-foreground">{nome}</span>
                <span className="truncate text-sm text-muted-foreground">{email}</span>
              </span>
            </MenuLabel>
            <MenuSeparator />
            <MenuLinkItem to={`/${area}/conta`} icone={UserRound}>
              Minha conta
            </MenuLinkItem>
            <MenuItem icone={LogOut} onSelect={sair}>
              Sair
            </MenuItem>
            <MenuSeparator />
            <MenuLabel className="pt-1 pb-1.5 text-xs">Versão {VERSAO}</MenuLabel>
          </MenuContent>
        </Menu>
      </SidebarMenuItem>
    </SidebarMenu>
  )
}
