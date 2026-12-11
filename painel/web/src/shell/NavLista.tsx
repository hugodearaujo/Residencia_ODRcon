import type { LucideIcon } from 'lucide-react'
import { Link, useMatch, useResolvedPath } from 'react-router'
import {
  SidebarGroup,
  SidebarMenu,
  SidebarMenuBadge,
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar,
} from '@/components/shadcn/sidebar'

export interface ItemNav {
  para: string
  rotulo: string
  icone: LucideIcon
  /** Só ativo no caminho exato (páginas índice como "Visão geral"). */
  exato?: boolean
  contador?: number
  /** Leitura do contador para leitores de tela: "3 casos esperando você". */
  rotuloContador?: string
  aoClicar?: () => void
}

function ItemDaNav({ item }: { item: ItemNav }) {
  const { isMobile, setOpenMobile } = useSidebar()
  const destino = useResolvedPath(item.para)
  const atual = useMatch({ path: destino.pathname, end: Boolean(item.exato) }) !== null
  const Icone = item.icone
  const contador = item.contador ?? 0
  const frase = contador > 0 ? (item.rotuloContador ?? String(contador)) : null

  return (
    <SidebarMenuItem>
      <SidebarMenuButton asChild isActive={atual} tooltip={frase ? `${item.rotulo} · ${frase}` : item.rotulo}>
        <Link
          to={item.para}
          aria-current={atual ? 'page' : undefined}
          onClick={() => {
            item.aoClicar?.()
            // No celular, tocar num item (mesmo o da página atual) fecha o painel.
            if (isMobile) setOpenMobile(false)
          }}
        >
          <Icone aria-hidden />
          <span>
            {item.rotulo}
            {frase && <span className="sr-only">, {frase}</span>}
          </span>
        </Link>
      </SidebarMenuButton>
      {contador > 0 && <SidebarMenuBadge>{contador > 99 ? '99+' : contador}</SidebarMenuBadge>}
    </SidebarMenuItem>
  )
}

/**
 * Navegação "Principal" da área, na placa: ícone, rótulo e contador; o item atual vira placa
 * branca com texto azul (como andar aceso no painel do elevador). Recolhida a barra, só os ícones,
 * com o rótulo na dica.
 */
export function NavLista({ itens }: { itens: ItemNav[] }) {
  return (
    <nav aria-label="Principal">
      <SidebarGroup>
        <SidebarMenu>
          {itens.map((item) => (
            <ItemDaNav key={item.para + item.rotulo} item={item} />
          ))}
        </SidebarMenu>
      </SidebarGroup>
    </nav>
  )
}
