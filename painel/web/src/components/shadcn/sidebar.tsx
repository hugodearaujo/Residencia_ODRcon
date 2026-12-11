"use client"

// Sidebar do shadcn (estilo Vega), ajustado ao painel:
// - o ponto de celular é o `lg` (1024 px), o mesmo do resto do painel (ver hooks/use-mobile);
// - só o que o painel usa: barra à esquerda, variante "inset" e recolhida aos ícones (sem offcanvas,
//   floating, lado direito, submenus, ações, campo de busca nem esqueleto de item);
// - a barra é a placa azul (`sobre-placa`: foco e seleção em âmbar), com itens de 40 px no mouse e
//   44 px no toque, e o item atual como placa branca com texto azul;
// - no computador a barra é uma região (`<aside>`) com o nome que quem usa passar (aria-label); no
//   celular ela é o painel lateral, um diálogo "Menu";
// - recolher e expandir não anima larguras: o vão muda de uma vez (o painel ao lado se arruma num
//   passe de layout só) e uma cortina azul desliza por cima (só transform);
// - o estado aberto/recolhido não vai para cookie: quem usa o Provider controla (`open`/`onOpenChange`);
// - textos em português; o painel do celular tem título para leitores de tela.

import * as React from "react"
import { cva, type VariantProps } from "class-variance-authority"
import { cn } from "cn"
import { Slot } from "radix-ui"
import { PanelLeftIcon } from "lucide-react"

import { useIsMobile } from "@/hooks/use-mobile"
import { MEDIDAS_BARRA } from "@/shell/moldura"
import { Button } from "@/components/shadcn/button"
import { Kbd } from "@/components/shadcn/kbd"
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from "@/components/shadcn/sheet"
import { useFocoDeVolta } from "@/components/ui/Dialog"
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/shadcn/tooltip"

// No celular o painel nunca encosta na borda: sobra sempre uma faixa de 48 px do véu para tocar e
// fechar (em px, para não crescer com a letra do navegador e espremer o painel).
const SIDEBAR_WIDTH_MOBILE = "min(18rem, calc(100vw - 48px))"
const SIDEBAR_KEYBOARD_SHORTCUT = "b"

// Medidas (largura, largura recolhida, altura do item) em variáveis CSS: ver shell/moldura.ts.
const MEDIDAS = MEDIDAS_BARRA

type SidebarContextProps = {
  state: "expanded" | "collapsed"
  open: boolean
  setOpen: (open: boolean) => void
  openMobile: boolean
  setOpenMobile: (open: boolean) => void
  isMobile: boolean
  toggleSidebar: () => void
}

const SidebarContext = React.createContext<SidebarContextProps | null>(null)

function useSidebar() {
  const context = React.useContext(SidebarContext)
  if (!context) {
    throw new Error("useSidebar só funciona dentro de <SidebarProvider>.")
  }

  return context
}

/** "⌘ B" no Mac, "Ctrl B" nos outros. */
function atalhoDaBarra(): string {
  const mac =
    typeof navigator !== "undefined" &&
    /Mac|iPhone|iPad|iPod/.test(navigator.platform)
  return mac ? "⌘ B" : "Ctrl B"
}

function SidebarProvider({
  defaultOpen = true,
  open: openProp,
  onOpenChange: setOpenProp,
  className,
  style,
  children,
  ...props
}: React.ComponentProps<"div"> & {
  defaultOpen?: boolean
  open?: boolean
  onOpenChange?: (open: boolean) => void
}) {
  const isMobile = useIsMobile()
  const [openMobile, setOpenMobile] = React.useState(false)

  // Estado interno da barra; `open`/`onOpenChange` deixam quem usa controlar e guardar.
  const [_open, _setOpen] = React.useState(defaultOpen)
  const open = openProp ?? _open
  const setOpen = React.useCallback(
    (value: boolean | ((value: boolean) => boolean)) => {
      const openState = typeof value === "function" ? value(open) : value
      if (setOpenProp) {
        setOpenProp(openState)
      } else {
        _setOpen(openState)
      }
    },
    [setOpenProp, open]
  )

  const toggleSidebar = React.useCallback(() => {
    return isMobile ? setOpenMobile((open) => !open) : setOpen((open) => !open)
  }, [isMobile, setOpen, setOpenMobile])

  // Ctrl+B (⌘B no Mac) abre e recolhe a barra. Com Shift fica para o navegador (barra de favoritos).
  React.useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (
        event.key.toLowerCase() === SIDEBAR_KEYBOARD_SHORTCUT &&
        (event.metaKey || event.ctrlKey) &&
        !event.shiftKey &&
        !event.altKey &&
        !event.defaultPrevented
      ) {
        event.preventDefault()
        toggleSidebar()
      }
    }

    window.addEventListener("keydown", handleKeyDown)
    return () => window.removeEventListener("keydown", handleKeyDown)
  }, [toggleSidebar])

  const state = open ? "expanded" : "collapsed"

  const contextValue = React.useMemo<SidebarContextProps>(
    () => ({
      state,
      open,
      setOpen,
      isMobile,
      openMobile,
      setOpenMobile,
      toggleSidebar,
    }),
    [state, open, setOpen, isMobile, openMobile, setOpenMobile, toggleSidebar]
  )

  return (
    <SidebarContext.Provider value={contextValue}>
      <div
        data-slot="sidebar-wrapper"
        style={style}
        className={cn(
          MEDIDAS,
          "group/sidebar-wrapper flex min-h-svh w-full has-data-[variant=inset]:bg-sidebar",
          className
        )}
        {...props}
      >
        {children}
      </div>
    </SidebarContext.Provider>
  )
}

/**
 * A barra. No computador, um `<aside>` com o `aria-label` recebido (ex.: "Menu do painel"); no
 * celular, o painel lateral (diálogo "Menu"). `variant` e `collapsible` só aceitam o que o painel usa.
 */
function Sidebar({
  variant = "inset",
  collapsible = "icon",
  className,
  children,
  ...props
}: React.ComponentProps<"aside"> & {
  variant?: "inset"
  collapsible?: "icon"
}) {
  const { isMobile, state, openMobile, setOpenMobile } = useSidebar()
  // O painel do celular é aberto pelo SidebarTrigger, que não é o Trigger do Sheet: sem isto, ao
  // fechar (Esc, "Fechar menu", véu) o foco cairia no body. Lembra quem abriu e devolve a ele.
  const foco = useFocoDeVolta()

  if (isMobile) {
    return (
      <Sheet open={openMobile} onOpenChange={setOpenMobile}>
        <SheetContent
          data-sidebar="sidebar"
          data-slot="sidebar"
          data-mobile="true"
          aria-describedby={undefined}
          onOpenAutoFocus={foco.lembrar}
          onCloseAutoFocus={foco.devolver}
          // O painel vai para um portal, fora do Provider: as medidas vêm de novo aqui.
          className={cn(
            MEDIDAS,
            "sobre-placa gap-0 border-sidebar-border bg-sidebar p-0 text-sidebar-primary data-[side=left]:w-(--sidebar-width) print:hidden [&>button]:hidden"
          )}
          style={
            {
              "--sidebar-width": SIDEBAR_WIDTH_MOBILE,
            } as React.CSSProperties
          }
          side="left"
        >
          <SheetHeader className="sr-only">
            <SheetTitle>Menu</SheetTitle>
          </SheetHeader>
          {/* Rola inteiro (marca, navegação e conta juntas): com letra grande a navegação não é espremida */}
          <div className="no-scrollbar flex h-full w-full flex-col overflow-x-hidden overflow-y-auto">
            {children}
          </div>
        </SheetContent>
      </Sheet>
    )
  }

  return (
    <div
      className="group peer hidden text-sidebar-foreground lg:block print:hidden"
      data-state={state}
      data-collapsible={state === "collapsed" ? collapsible : ""}
      data-variant={variant}
      data-side="left"
      data-slot="sidebar"
    >
      {/* Ocupa o lugar da barra no fluxo (a barra em si é fixa). Muda de largura de uma vez: animar a
          largura refazia o layout da página inteira a cada quadro. */}
      <div
        data-slot="sidebar-gap"
        className="relative w-(--sidebar-width) bg-transparent group-data-[collapsible=icon]:w-[calc(var(--sidebar-width-icon)+(--spacing(4)))]"
      />
      <aside
        data-slot="sidebar-container"
        data-side="left"
        className={cn(
          "fixed inset-y-0 left-0 z-10 hidden h-svh w-(--sidebar-width) p-2 lg:flex group-data-[collapsible=icon]:w-[calc(var(--sidebar-width-icon)+(--spacing(4))+2px)]",
          className
        )}
        {...props}
      >
        <div
          data-sidebar="sidebar"
          data-slot="sidebar-inner"
          className="sobre-placa no-scrollbar flex size-full flex-col overflow-x-hidden overflow-y-auto bg-sidebar"
        >
          {children}
        </div>
      </aside>
      {/* Cortina azul que faz o movimento de recolher e expandir (só transform): ver `barra-cortina` em styles/shadcn-base.css */}
      <div aria-hidden data-slot="sidebar-cortina" className="barra-cortina" />
    </div>
  )
}

/**
 * Abre o painel do menu (celular) ou recolhe e expande a barra (computador). No computador a dica
 * mostra o atalho.
 */
function SidebarTrigger({
  className,
  onClick,
  ...props
}: React.ComponentProps<typeof Button>) {
  const { toggleSidebar, isMobile, open } = useSidebar()
  const rotulo = isMobile
    ? "Abrir menu"
    : open
      ? "Recolher menu"
      : "Expandir menu"

  const botao = (
    <Button
      data-sidebar="trigger"
      data-slot="sidebar-trigger"
      variant="ghost"
      size="icon"
      aria-label={rotulo}
      aria-haspopup={isMobile ? "dialog" : undefined}
      aria-keyshortcuts={isMobile ? undefined : "Control+B Meta+B"}
      className={cn(
        "size-11 text-muted-foreground hover:text-foreground lg:pointer-fine:size-10 [&_svg:not([class*='size-'])]:size-5",
        className
      )}
      onClick={(event) => {
        onClick?.(event)
        toggleSidebar()
      }}
      {...props}
    >
      <PanelLeftIcon aria-hidden />
    </Button>
  )

  if (isMobile) return botao

  return (
    <Tooltip>
      <TooltipTrigger asChild>{botao}</TooltipTrigger>
      <TooltipContent side="bottom" align="start" sideOffset={6}>
        {rotulo}
        <Kbd>{atalhoDaBarra()}</Kbd>
      </TooltipContent>
    </Tooltip>
  )
}

/** Faixa na borda da barra: clicar recolhe ou expande (atalho de mouse; o teclado usa o botão). */
function SidebarRail({ className, ...props }: React.ComponentProps<"button">) {
  const { toggleSidebar, open } = useSidebar()

  return (
    <button
      type="button"
      data-sidebar="rail"
      data-slot="sidebar-rail"
      aria-hidden="true"
      tabIndex={-1}
      onClick={toggleSidebar}
      title={open ? "Recolher menu" : "Expandir menu"}
      className={cn(
        "absolute inset-y-0 -right-4 z-20 hidden w-4 -translate-x-1/2 cursor-w-resize transition-all ease-linear group-data-[state=collapsed]:cursor-e-resize after:absolute after:inset-y-0 after:start-1/2 after:w-[2px] hover:after:bg-sidebar-border sm:flex",
        className
      )}
      {...props}
    />
  )
}

/**
 * O painel claro ao lado da barra. É uma `div` (no shadcn é `main`): o cabeçalho fica dentro dele
 * como `header` e o conteúdo da página num `main` próprio.
 */
function SidebarInset({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="sidebar-inset"
      className={cn(
        "relative flex w-full min-w-0 flex-1 flex-col bg-background lg:peer-data-[variant=inset]:m-2 lg:peer-data-[variant=inset]:ml-0 lg:peer-data-[variant=inset]:rounded-xl lg:peer-data-[variant=inset]:shadow-sm lg:peer-data-[variant=inset]:peer-data-[state=collapsed]:ml-2 lg:forced-colors:border print:m-0! print:rounded-none! print:shadow-none!",
        className
      )}
      {...props}
    />
  )
}

function SidebarHeader({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="sidebar-header"
      data-sidebar="header"
      className={cn("flex flex-col gap-2 p-2", className)}
      {...props}
    />
  )
}

function SidebarFooter({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="sidebar-footer"
      data-sidebar="footer"
      className={cn("flex flex-col gap-2 p-2", className)}
      {...props}
    />
  )
}

function SidebarContent({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="sidebar-content"
      data-sidebar="content"
      className={cn(
        "flex min-h-min flex-1 flex-col gap-2 group-data-[collapsible=icon]:overflow-x-clip",
        className
      )}
      {...props}
    />
  )
}

function SidebarGroup({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="sidebar-group"
      data-sidebar="group"
      className={cn("relative flex w-full min-w-0 flex-col p-2", className)}
      {...props}
    />
  )
}

function SidebarMenu({ className, ...props }: React.ComponentProps<"ul">) {
  return (
    <ul
      data-slot="sidebar-menu"
      data-sidebar="menu"
      className={cn("flex w-full min-w-0 flex-col gap-1", className)}
      {...props}
    />
  )
}

function SidebarMenuItem({ className, ...props }: React.ComponentProps<"li">) {
  return (
    <li
      data-slot="sidebar-menu-item"
      data-sidebar="menu-item"
      className={cn("group/menu-item relative", className)}
      {...props}
    />
  )
}

// Foco: o anel do painel (2 px a 2 px de distância, âmbar sobre a placa), vindo do :focus-visible
// global. Recolhida, o item vira um quadrado com o ícone de 18 px no centro, de uma vez (a cortina
// da barra faz o movimento): só fundo e cor têm transição.
const sidebarMenuButtonVariants = cva(
  [
    "peer/menu-button group/menu-button flex w-full items-center gap-3 overflow-hidden rounded-md px-3 text-left text-base text-sidebar-foreground",
    "transition-[background-color,color] duration-200 ease-saida",
    "group-has-data-[sidebar=menu-badge]/menu-item:pr-12",
    "group-data-[collapsible=icon]:size-(--sidebar-item)! group-data-[collapsible=icon]:p-[calc((var(--sidebar-item)-1.125rem)/2)]!",
    "hover:bg-sidebar-accent hover:text-sidebar-accent-foreground active:bg-sidebar-accent active:text-sidebar-accent-foreground",
    "data-open:bg-sidebar-accent data-open:text-sidebar-accent-foreground",
    "disabled:pointer-events-none disabled:opacity-50 aria-disabled:pointer-events-none aria-disabled:opacity-50",
    "[&>svg]:shrink-0 [&>svg:not([class*='size-'])]:size-[1.125rem] [&>span:last-child]:truncate",
    // No celular (e com letra grande) a altura é mínima e o rótulo quebra a linha, sem corte.
    "max-lg:h-auto max-lg:min-h-(--sidebar-item) max-lg:py-2 max-lg:[&>span:last-child]:overflow-visible max-lg:[&>span:last-child]:whitespace-normal max-lg:[&>span:last-child]:hyphens-auto max-lg:[&>span:last-child]:break-words",
  ].join(" "),
  {
    variants: {
      variant: {
        default: "",
        // Contorno no fio da placa (a troca de condomínio, por exemplo).
        outline:
          "shadow-[inset_0_0_0_1px_var(--sidebar-border)] hover:shadow-[inset_0_0_0_1px_var(--sidebar-accent)]",
      },
      size: {
        default: "h-(--sidebar-item)",
        // Com avatar ou ícone de 32 px: recolhida, ele fica no centro do quadrado.
        lg: "h-12 max-lg:min-h-12 group-data-[collapsible=icon]:p-[calc((var(--sidebar-item)-2rem)/2)]!",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
)

// Item atual: placa branca com texto azul, como andar aceso no painel do elevador. Fica por cima
// do hover e do clique (o merge do `cn` tira as classes que brigam). No alto contraste do
// Windows o fundo some: o item atual vira o realce do sistema.
const ITEM_ATUAL =
  "bg-sidebar-primary font-semibold text-sidebar-primary-foreground hover:bg-sidebar-primary hover:text-sidebar-primary-foreground active:bg-sidebar-primary active:text-sidebar-primary-foreground forced-colors:bg-[Highlight] forced-colors:text-[HighlightText] forced-colors:forced-color-adjust-none"

/**
 * Item da barra. `tooltip` é a dica com o rótulo, que só aparece com a barra recolhida no
 * computador (aberta ou no celular, o rótulo já está à vista).
 */
function SidebarMenuButton({
  asChild = false,
  isActive = false,
  variant = "default",
  size = "default",
  tooltip,
  className,
  ...props
}: React.ComponentProps<"button"> & {
  asChild?: boolean
  isActive?: boolean
  tooltip?: string | React.ComponentProps<typeof TooltipContent>
} & VariantProps<typeof sidebarMenuButtonVariants>) {
  const Comp = asChild ? Slot.Root : "button"
  const { isMobile, state } = useSidebar()
  const [dicaAberta, setDicaAberta] = React.useState(false)

  const button = (
    <Comp
      data-slot="sidebar-menu-button"
      data-sidebar="menu-button"
      data-size={size}
      data-active={isActive}
      className={cn(
        sidebarMenuButtonVariants({ variant, size }),
        isActive && ITEM_ATUAL,
        className
      )}
      {...props}
    />
  )

  // No celular, só o botão: nada de dica escondida repetindo o nome para leitores de tela nem
  // segurando o primeiro Esc (que tem de fechar o painel).
  if (!tooltip || isMobile) {
    return button
  }

  const conteudo = typeof tooltip === "string" ? { children: tooltip } : tooltip
  const recolhida = state === "collapsed"

  // No computador o Tooltip fica montado (recolher com Ctrl+B não recria o botão, e o foco não se
  // perde), mas com a barra aberta ele nunca abre e não tem conteúdo: sem descrição repetida e sem
  // camada que segure o Esc.
  return (
    <Tooltip open={recolhida && dicaAberta} onOpenChange={setDicaAberta}>
      <TooltipTrigger asChild>{button}</TooltipTrigger>
      {recolhida && (
        <TooltipContent side="right" align="center" sideOffset={8} {...conteudo} />
      )}
    </Tooltip>
  )
}

/**
 * Contador ao lado do rótulo, em pílula: branco gravado com texto azul sobre a placa e o inverso no
 * item atual. Recolhida a barra, vira um ponto no canto do ícone. É só visual (aria-hidden): a
 * frase inteira ("3 casos esperando você") vai dentro do link, para leitores de tela.
 */
function SidebarMenuBadge({
  className,
  ...props
}: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="sidebar-menu-badge"
      data-sidebar="menu-badge"
      aria-hidden="true"
      className={cn(
        "pointer-events-none absolute top-1/2 right-2 flex h-6 min-w-6 -translate-y-1/2 items-center justify-center rounded-full bg-sidebar-primary px-1.5 text-sm font-semibold text-sidebar-primary-foreground tabular-nums select-none",
        "peer-data-active/menu-button:bg-sidebar peer-data-active/menu-button:text-sidebar-primary",
        "group-data-[collapsible=icon]:top-1 group-data-[collapsible=icon]:right-1 group-data-[collapsible=icon]:size-2.5 group-data-[collapsible=icon]:min-w-0 group-data-[collapsible=icon]:translate-y-0 group-data-[collapsible=icon]:p-0 group-data-[collapsible=icon]:text-[0px] group-data-[collapsible=icon]:ring-2 group-data-[collapsible=icon]:ring-sidebar",
        "forced-colors:border forced-colors:border-[CanvasText]",
        className
      )}
      {...props}
    />
  )
}

export {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarHeader,
  SidebarInset,
  SidebarMenu,
  SidebarMenuBadge,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarProvider,
  SidebarRail,
  SidebarTrigger,
  useSidebar,
}
