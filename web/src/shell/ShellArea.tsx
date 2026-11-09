import { LogOut, Menu as IconeMenu, UserRound, X } from 'lucide-react'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Outlet, useLocation } from 'react-router'
import type { Area, Sessao } from '@/api/tipos'
import { Marca } from '@/components/Marca'
import { Sheet, SheetFechar } from '@/components/ui/Dialog'
import { IconButton } from '@/components/ui/IconButton'
import { useTituloDaPagina } from '@/components/ui/PageHeader'
import { lembrarSessao } from '@/lib/armazenamento'
import { VERSAO } from '@/lib/versao'
import { MenuConta } from './MenuConta'
import { BotaoNav, NavLista, type ItemNav } from './NavLista'
import { SeletorVisual } from './SeletorVisual'
import { useSairDaConta } from './useSair'

export interface ShellAreaProps {
  area: Area
  sessao: Sessao
  /** "Painel do síndico" | "Equipe ODRCon" */
  nomeArea: string
  itens: ItemNav[]
  /** Conteúdo à esquerda da barra superior no computador (nome do condomínio, troca), sobre a placa. */
  topo?: ReactNode
  /** Conteúdo da barra azul no celular, ao lado do botão de menu. */
  topoCelular?: ReactNode
  children?: ReactNode
}

/**
 * Moldura das duas áreas, na placa azul. Computador (≥ 1024 px): barra lateral e barra superior
 * (o fio sob a marca continua o fio da barra). Celular: barra azul no topo e a navegação num
 * painel lateral.
 */
export function ShellArea({ area, sessao, nomeArea, itens, topo, topoCelular, children }: ShellAreaProps) {
  const [menuAberto, setMenuAberto] = useState(false)
  const fecharMenu = () => setMenuAberto(false)
  const fecharMenuRef = useRef<HTMLButtonElement>(null)
  const { pathname } = useLocation()
  const { sair } = useSairDaConta(area)

  useEffect(() => {
    setMenuAberto(false)
  }, [pathname])

  // O login da área fica lembrado: quem volta à página de login com a sessão válida não vê o formulário piscar.
  useEffect(() => {
    lembrarSessao(area)
  }, [area])

  // Leitores de tela ouvem o nome da página nova quando a página o define (o foco fica onde estava).
  // Detalhes definem o título quando os dados chegam: o anúncio espera por ele, e o título genérico
  // ("Painel ODRCon") nunca é anunciado.
  const titulo = useTituloDaPagina()
  const [vezInicial] = useState(() => titulo?.vez ?? 0)
  const [anuncio, setAnuncio] = useState('')
  useEffect(() => {
    if (!titulo || titulo.vez <= vezInicial) return
    const t = window.setTimeout(() => setAnuncio(titulo.texto), 400)
    return () => window.clearTimeout(t)
  }, [titulo, vezInicial])

  const itensConta: ItemNav[] = [{ para: `/${area}/conta`, rotulo: 'Minha conta', icone: UserRound }]

  return (
    <div className="min-h-dvh lg:grid lg:grid-cols-[16rem_minmax(0,1fr)]">
      <div aria-live="polite" aria-atomic="true" className="sr-only">
        {anuncio}
      </div>
      <a
        href="#conteudo"
        className="sr-only z-[70] rounded-sm bg-placa px-4 py-2 text-gravado focus:not-sr-only focus:fixed focus:top-3 focus:left-3"
      >
        Pular para o conteúdo
      </a>

      {/* Barra lateral (computador): é a navegação inteira, com a marca no topo e a conta no pé */}
      <nav aria-label="Principal" className="sobre-placa sticky top-0 hidden h-dvh flex-col lg:flex print:hidden">
        <div className="flex h-16 shrink-0 items-center border-b border-placa-fio px-5">
          <Marca subtitulo={nomeArea} />
        </div>
        <div className="flex-1 overflow-y-auto px-3 py-4">
          <NavLista itens={itens} />
        </div>
        <div className="border-t border-placa-fio px-3 py-3">
          <NavLista itens={itensConta} />
          <BotaoNav icone={LogOut} rotulo="Sair" aoClicar={sair} />
        </div>
      </nav>

      <div className="flex min-w-0 flex-col">
        <header className="sticky top-0 z-30 print:hidden">
          {/* Celular: barra azul */}
          <div className="sobre-placa flex h-14 items-center gap-1 pr-1 pl-1 lg:hidden">
            <Sheet
              aberto={menuAberto}
              aoMudar={setMenuAberto}
              titulo="Menu"
              tituloVisivel={false}
              lado="esquerda"
              sobrePlaca
              focoInicial={fecharMenuRef}
              gatilho={<IconButton icone={IconeMenu} rotulo="Abrir menu" variante="placa" dica={false} />}
            >
              <div className="flex items-center justify-between gap-3 border-b border-placa-fio py-4 pr-3 pl-5">
                <Marca subtitulo={nomeArea} className="min-w-0" />
                <SheetFechar>
                  <IconButton ref={fecharMenuRef} icone={X} rotulo="Fechar menu" variante="placa" dica={false} />
                </SheetFechar>
              </div>
              <nav aria-label="Principal" className="flex-1 overflow-y-auto px-3 py-4">
                <NavLista itens={itens} aoNavegar={fecharMenu} />
              </nav>
              <div className="border-t border-placa-fio px-5 py-4">
                <SeletorVisual area={area} sobrePlaca larguraTotal />
              </div>
              <div className="border-t border-placa-fio px-3 py-3">
                <NavLista itens={itensConta} aoNavegar={fecharMenu} />
                <BotaoNav icone={LogOut} rotulo="Sair" aoClicar={sair} />
                <p className="px-3 pt-2 text-xs text-gravado-2">Versão {VERSAO}</p>
              </div>
            </Sheet>
            <div className="flex min-w-0 flex-1 items-center gap-2">{topoCelular}</div>
            <MenuConta area={area} sessao={sessao} sobrePlaca celular />
          </div>

          {/* Computador: barra na placa, com o nome gravado em branco */}
          <div className="sobre-placa hidden h-16 items-center gap-6 border-b border-placa-fio px-8 lg:flex">
            <div className="flex min-w-0 flex-1 items-center gap-3">{topo}</div>
            <SeletorVisual area={area} sobrePlaca />
            <span aria-hidden className="h-6 w-px bg-placa-fio" />
            <MenuConta area={area} sessao={sessao} sobrePlaca />
          </div>
        </header>

        <main id="conteudo" tabIndex={-1} className="mx-auto w-full max-w-[90rem] flex-1 px-4 py-6 focus:outline-none sm:px-6 lg:px-8 lg:py-8">
          {children ?? <Outlet />}
        </main>
      </div>
    </div>
  )
}
