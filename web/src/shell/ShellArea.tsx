import { X } from 'lucide-react'
import { useCallback, useEffect, useState, type ReactNode } from 'react'
import { Outlet, useLocation } from 'react-router'
import type { Area, Sessao } from '@/api/tipos'
import { useCondominioAtual } from '@/areas/sindico/condominio'
import { Button } from '@/components/shadcn/button'
import { Separator } from '@/components/shadcn/separator'
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarInset,
  SidebarProvider,
  SidebarRail,
  SidebarTrigger,
  useSidebar,
} from '@/components/shadcn/sidebar'
import { MarcaNaBarra } from '@/components/TelaInteira'
import { useContextoDoTitulo, useTituloDaPagina } from '@/components/ui/PageHeader'
import { lembrarSessao } from '@/lib/armazenamento'
import { nomeCurto } from '@/lib/formato'
import { CondominioNoCabecalho, TrocaCondominio } from './Condominio'
import { MenuConta } from './MenuConta'
import { DentroDaMoldura, gravarBarraAberta, lerBarraAberta } from './moldura'
import { NavLista, type ItemNav } from './NavLista'

export interface ShellAreaProps {
  area: Area
  sessao: Sessao
  /** "Painel do síndico" | "Equipe ODRCon" */
  nomeArea: string
  itens: ItemNav[]
  /**
   * Título do cabeçalho do painel (fundo claro). Padrão: o condomínio atual, com cidade e etiqueta
   * de demonstração (síndico), ou o nome da área (ODRCon).
   */
  titulo?: ReactNode
  /** Frase curta ao lado do nome da área no computador, quando não há `titulo` (ODRCon). */
  descricao?: string
  children?: ReactNode
}

function BarraLateral({ area, sessao, nomeArea, itens }: Pick<ShellAreaProps, 'area' | 'sessao' | 'nomeArea' | 'itens'>) {
  const { isMobile, setOpenMobile } = useSidebar()
  const { pathname } = useLocation()

  // Página nova fecha o painel do celular.
  useEffect(() => {
    setOpenMobile(false)
  }, [pathname, setOpenMobile])

  return (
    <Sidebar variant="inset" collapsible="icon" aria-label="Menu do painel">
      <SidebarHeader className="gap-1 pt-0">
        {/* 56 px, na altura do cabeçalho do painel ao lado: os dois fios se continuam */}
        <div className="flex min-h-14 shrink-0 items-center gap-2 border-b border-sidebar-border">
          <MarcaNaBarra nomeArea={nomeArea} />
          {isMobile && (
            <Button
              variant="ghost"
              size="icon"
              aria-label="Fechar menu"
              onClick={() => setOpenMobile(false)}
              className="-mr-1 size-[44px] text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground focus-visible:ring-0 focus-visible:outline-2 [&_svg:not([class*='size-'])]:size-[20px]"
            >
              <X aria-hidden />
            </Button>
          )}
        </div>
        {area === 'sindico' && (
          <div className="pt-1">
            <TrocaCondominio />
          </div>
        )}
      </SidebarHeader>
      <SidebarContent>
        <NavLista itens={itens} />
      </SidebarContent>
      <SidebarFooter>
        <MenuConta area={area} sessao={sessao} />
      </SidebarFooter>
      <SidebarRail />
    </Sidebar>
  )
}

/** Nome da área no cabeçalho (ODRCon), com a frase ao lado quando cabe. */
function TituloArea({ nome, descricao }: { nome: string; descricao?: string }) {
  return (
    <p className="flex min-w-0 flex-1 items-baseline gap-3">
      <span className="line-clamp-2 min-w-0 text-base leading-tight font-semibold [overflow-wrap:anywhere] text-foreground lg:text-lg lg:leading-tight">
        {nome}
      </span>
      {descricao && (
        <span className="hidden min-w-0 flex-1 truncate text-sm text-muted-foreground xl:inline">{descricao}</span>
      )}
    </p>
  )
}

/**
 * Cabeçalho do painel claro: botão do menu, fio e o condomínio (ou a área). O seletor "Visual" não
 * mora aqui: ele fica no cabeçalho das páginas que ele muda (SeletorVisual).
 * Fica preso no topo. No computador leva junto a faixa de 8 px da placa acima dele, com os cantos
 * arredondados: rolando a página, o painel continua com cara de painel.
 */
function Cabecalho({ titulo }: { titulo: ReactNode }) {
  return (
    <header className="sticky top-0 z-20 print:hidden lg:-mt-2 lg:bg-sidebar lg:pt-2">
      <div className="@container flex h-14 items-center gap-2 border-b bg-background px-4 sm:px-6 lg:rounded-t-xl lg:px-8">
        <SidebarTrigger className="-ml-3 lg:pointer-fine:-ml-2.5" />
        {/* Com a letra grande num celular estreito, o fio sai e o nome ganha o lugar */}
        <Separator orientation="vertical" className="mr-1.5 data-vertical:h-5 data-vertical:self-auto @max-2xs:hidden" />
        <div className="flex min-w-0 flex-1 items-center">{titulo}</div>
      </div>
    </header>
  )
}

/**
 * Para o síndico de mais de um condomínio, o nome curto do condomínio aberto entra no título da aba
 * ("Diálogos · Mirante do Atlântico · Painel ODRCon") e no anúncio da página ("Mirante do Atlântico:
 * Diálogos"), também quando ele troca de condomínio e fica na mesma seção.
 */
function CondominioNoTitulo({ varios }: { varios: boolean }) {
  const { condominio } = useCondominioAtual()
  useContextoDoTitulo(varios ? nomeCurto(condominio.nome) : null)
  return null
}

/**
 * Moldura das duas áreas (Sidebar do shadcn, variante "inset"). Computador (≥ 1024 px): a barra
 * na placa, que recolhe aos ícones (botão, atalho Ctrl+B ou ⌘B, ou clique na borda; a escolha fica
 * guardada), e o conteúdo num painel claro arredondado dentro da moldura azul. Celular: o mesmo
 * cabeçalho, e a navegação num painel lateral na placa.
 */
export function ShellArea({ area, sessao, nomeArea, itens, titulo, descricao, children }: ShellAreaProps) {
  // Aberta ou recolhida, guardada no navegador (o esqueleto lê a mesma escolha).
  const [aberta, setAberta] = useState(lerBarraAberta)
  const mudarAberta = useCallback((valor: boolean) => {
    setAberta(valor)
    gravarBarraAberta(valor)
  }, [])

  // O login da área fica lembrado: quem volta à página de login com a sessão válida não vê o formulário piscar.
  useEffect(() => {
    lembrarSessao(area)
  }, [area])

  // Leitores de tela ouvem o nome da página nova quando a página o define (o foco fica onde estava),
  // com o condomínio antes, quando ele está no título. Detalhes definem o título quando os dados
  // chegam: o anúncio espera por ele, e o título genérico ("Painel ODRCon") nunca é anunciado.
  const tituloPagina = useTituloDaPagina()
  const [vezInicial] = useState(() => tituloPagina?.vez ?? 0)
  const [anuncio, setAnuncio] = useState('')
  useEffect(() => {
    if (!tituloPagina || tituloPagina.vez <= vezInicial) return
    const { texto, contexto } = tituloPagina
    const t = window.setTimeout(() => setAnuncio(contexto ? `${contexto}: ${texto}` : texto), 400)
    return () => window.clearTimeout(t)
  }, [tituloPagina, vezInicial])

  const tituloCabecalho =
    titulo ?? (area === 'sindico' ? <CondominioNoCabecalho /> : <TituloArea nome={nomeArea} descricao={descricao} />)

  return (
    <DentroDaMoldura.Provider value>
      {area === 'sindico' && <CondominioNoTitulo varios={sessao.condominios.length > 1} />}
      <a
        href="#conteudo"
        className="sobre-placa sr-only z-[70] rounded-md px-4 py-2 font-medium shadow-md focus:not-sr-only focus:fixed focus:top-3 focus:left-3"
      >
        Pular para o conteúdo
      </a>
      <div aria-live="polite" aria-atomic="true" className="sr-only">
        {anuncio}
      </div>
      <SidebarProvider open={aberta} onOpenChange={mudarAberta} className="print:block print:bg-transparent">
        <BarraLateral area={area} sessao={sessao} nomeArea={nomeArea} itens={itens} />
        <SidebarInset>
          <Cabecalho titulo={tituloCabecalho} />
          <main
            id="conteudo"
            tabIndex={-1}
            className="mx-auto w-full max-w-[90rem] flex-1 px-4 py-6 focus:outline-none sm:px-6 lg:px-8 lg:py-8"
          >
            {children ?? <Outlet />}
          </main>
        </SidebarInset>
      </SidebarProvider>
    </DentroDaMoldura.Provider>
  )
}
