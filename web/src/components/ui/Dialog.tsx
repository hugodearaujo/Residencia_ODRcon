import { cn } from 'cn'
import { X } from 'lucide-react'
import { AlertDialog as AlertDialogPrimitive } from 'radix-ui'
import { useRef, type ReactNode, type RefObject } from 'react'
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/shadcn/alert-dialog'
import {
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  Dialog as DialogRaiz,
  DialogTitle,
  DialogTrigger,
} from '@/components/shadcn/dialog'
import { SheetContent, SheetDescription, Sheet as SheetRaiz, SheetTitle, SheetTrigger } from '@/components/shadcn/sheet'
import { Button } from './Button'
import { IconButton } from './IconButton'

// ───────────── Foco de volta ao fechar ─────────────
// O Radix só devolve o foco a um <Trigger>. Diálogos controlados (ConfirmDialog aberto por um
// botão da lista) não têm um, e o foco caía no <body>. Aqui o diálogo lembra quem o abriu e devolve
// o foco a ele; se ele sumiu (o item removido depois de confirmar), o foco vai para o título da
// região onde ele estava, ou para o título da página.

function visivelEFocavel(el: HTMLElement): boolean {
  return el.isConnected && el.getClientRects().length > 0 && !el.closest('[inert]') && !(el as HTMLButtonElement).disabled
}

function semFoco(): boolean {
  const ativo = document.activeElement
  return !ativo || ativo === document.body || !ativo.isConnected
}

/** Título da região mais próxima que sobrou (ou o h1 da página): recebe o foco no lugar do abridor que sumiu. */
function focarAlternativa(ancestrais: HTMLElement[]) {
  const perto = ancestrais.find((el) => el.isConnected && el.getClientRects().length > 0)
  const regiao = perto?.closest<HTMLElement>('[aria-labelledby]:is(section, [role=region], form, aside, nav)')
  const idTitulo = regiao?.getAttribute('aria-labelledby')?.split(' ')[0]
  const candidatos = [
    idTitulo ? document.getElementById(idTitulo) : null,
    document.querySelector<HTMLElement>('main h1'),
    document.getElementById('conteudo'),
  ]
  const alvo = candidatos.find((el): el is HTMLElement => !!el && el.getClientRects().length > 0)
  if (!alvo) return
  if (!alvo.hasAttribute('tabindex') && alvo.tabIndex < 0) {
    // Título não é focável: fica focável só enquanto tiver o foco.
    alvo.setAttribute('tabindex', '-1')
    alvo.addEventListener('blur', () => alvo.removeAttribute('tabindex'), { once: true })
  }
  alvo.focus()
}

/**
 * Depois de o foco voltar ao abridor, a lista ainda pode se atualizar e removê-lo (o refetch chega
 * depois de o diálogo fechar). Por alguns segundos, se ele sumir levando o foco junto, o foco vai
 * para a alternativa. Para de vigiar assim que o foco for para outro lugar.
 */
function vigiarAbridor(abridor: HTMLElement, ancestrais: HTMLElement[]) {
  let prazo = 0
  const aoFocar = (evento: FocusEvent) => {
    if (evento.target !== abridor) parar()
  }
  const observador = new MutationObserver(() => {
    if (visivelEFocavel(abridor)) return
    parar()
    if (semFoco() || document.activeElement === abridor) focarAlternativa(ancestrais)
  })
  function parar() {
    observador.disconnect()
    window.clearTimeout(prazo)
    document.removeEventListener('focusin', aoFocar, true)
  }
  observador.observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['class', 'style', 'hidden'] })
  document.addEventListener('focusin', aoFocar, true)
  prazo = window.setTimeout(parar, 5000)
}

/**
 * onOpenAutoFocus/onCloseAutoFocus que lembram quem abriu e devolvem o foco a ele (ou a um lugar
 * próximo). Os diálogos daqui já usam; serve também a um Dialog/Sheet do Radix ou do shadcn aberto
 * por um botão que não é o Trigger dele (o painel da Sidebar no celular, por exemplo):
 *   const foco = useFocoDeVolta()
 *   <SheetContent onOpenAutoFocus={foco.lembrar} onCloseAutoFocus={foco.devolver}>
 */
export function useFocoDeVolta() {
  const abridor = useRef<HTMLElement | null>(null)
  const ancestrais = useRef<HTMLElement[]>([])

  const lembrar = () => {
    const ativo = document.activeElement
    if (!(ativo instanceof HTMLElement) || ativo === document.body) {
      abridor.current = null
      ancestrais.current = []
      return
    }
    abridor.current = ativo
    const cadeia: HTMLElement[] = []
    for (let el = ativo.parentElement; el && el !== document.body; el = el.parentElement) cadeia.push(el)
    ancestrais.current = cadeia
  }

  const devolver = (evento: Event) => {
    const quem = abridor.current
    const cadeia = ancestrais.current
    abridor.current = null
    if (!quem) return // sem abridor conhecido: o Radix decide (gatilho, se houver)
    evento.preventDefault()
    // Alguém já pôs o foco num lugar com sentido (a tela que fechou o diálogo): respeita.
    if (!semFoco()) return
    if (visivelEFocavel(quem)) {
      quem.focus()
      if (document.activeElement === quem) {
        vigiarAbridor(quem, cadeia)
        return
      }
    }
    focarAlternativa(cadeia)
  }

  return { lembrar, devolver }
}

// ───────────── Aparência comum ─────────────
// Cartão branco do shadcn (Vega) sobre o véu da placa (placa/30 com blur leve, nos componentes do
// shadcn), com sombra lg. Quando não cabe na tela (letra do navegador grande, celular deitado), o
// diálogo inteiro rola: título, texto e botões continuam alcançáveis. O contorno de 1px só aparece
// em alto contraste, onde o anel do shadcn (box-shadow) some. Entra em 160 ms e sai em 120 ms.
const CLASSE_CAIXA = cn(
  'max-h-[calc(100dvh-2rem)] gap-0 overflow-y-auto overscroll-contain p-0 text-base shadow-lg forced-colors:border',
  'data-open:duration-160 data-open:ease-saida data-closed:duration-120 data-closed:ease-in',
)
const CLASSE_CABECALHO = 'gap-1.5 px-5 pt-5 sm:px-6 sm:pt-6'
const CLASSE_TITULO = 'text-xl leading-7 font-semibold text-foreground'
const CLASSE_DESCRICAO = 'text-base text-pretty text-muted-foreground'
const CLASSE_CORPO = 'px-5 pt-5 sm:px-6'
// Ação principal por último; no celular os botões empilham na largura toda, com ela em cima.
const CLASSE_RODAPE = 'px-5 pt-6 pb-5 sm:px-6 sm:pb-6'

// ───────────── Diálogo ─────────────

export interface DialogProps {
  aberto?: boolean
  aoMudar?: (aberto: boolean) => void
  titulo: ReactNode
  descricao?: ReactNode
  /** Elemento que abre o diálogo (opcional se controlado por `aberto`). */
  gatilho?: ReactNode
  /** Botões do rodapé (ação principal por último). */
  rodape?: ReactNode
  tamanho?: 'md' | 'lg'
  /** Onde o foco começa ao abrir (padrão: o primeiro controle, o botão Fechar). */
  focoInicial?: RefObject<HTMLElement | null>
  /** Confirmação destrutiva ou irreversível: anunciada como alerta (role="alertdialog"). */
  alerta?: boolean
  children?: ReactNode
}

/**
 * Diálogo modal. Só quando a tarefa precisa interromper ou proteger o foco
 * (confirmar uma remoção, mostrar a senha temporária uma única vez). O resto vai em linha.
 * Ao fechar, o foco volta para quem abriu, com ou sem `gatilho`.
 */
export function Dialog({
  aberto,
  aoMudar,
  titulo,
  descricao,
  gatilho,
  rodape,
  tamanho = 'md',
  focoInicial,
  alerta,
  children,
}: DialogProps) {
  const foco = useFocoDeVolta()
  return (
    <DialogRaiz open={aberto} onOpenChange={aoMudar}>
      {gatilho && <DialogTrigger asChild>{gatilho}</DialogTrigger>}
      <DialogContent
        {...(descricao ? {} : { 'aria-describedby': undefined })}
        role={alerta ? 'alertdialog' : 'dialog'}
        showCloseButton={false}
        onOpenAutoFocus={(evento) => {
          foco.lembrar()
          const alvo = focoInicial?.current
          if (!alvo) return
          evento.preventDefault()
          alvo.focus()
        }}
        onCloseAutoFocus={foco.devolver}
        className={cn(CLASSE_CAIXA, !rodape && 'pb-5 sm:pb-6', tamanho === 'md' ? 'sm:max-w-lg' : 'sm:max-w-2xl')}
      >
        {/* Primeiro na ordem do Tab (recebe o foco ao abrir), no canto à direita do título: a faixa tem a
            altura da primeira linha do título e centra o botão nela, seja qual for o tamanho dele. */}
        <div className="absolute top-5 right-3 flex h-7 items-center sm:top-6 sm:right-4">
          <DialogClose asChild>
            <IconButton icone={X} rotulo="Fechar" dica={false} />
          </DialogClose>
        </div>
        {/* Folga para o X; o sm:pr-16 repete porque o sm:px-6 do cabeçalho a desfaria. */}
        <DialogHeader className={cn(CLASSE_CABECALHO, 'pr-16 sm:pr-16')}>
          <DialogTitle className={CLASSE_TITULO}>{titulo}</DialogTitle>
          {descricao && <DialogDescription className={CLASSE_DESCRICAO}>{descricao}</DialogDescription>}
        </DialogHeader>
        {children && <div className={CLASSE_CORPO}>{children}</div>}
        {rodape && <DialogFooter className={CLASSE_RODAPE}>{rodape}</DialogFooter>}
      </DialogContent>
    </DialogRaiz>
  )
}

/**
 * Fecha o diálogo ao clicar (para botões "Cancelar" no rodapé). Vale dentro de Dialog e Sheet; o
 * ConfirmDialog é um AlertDialog, com contexto próprio, e já traz o seu "Cancelar".
 */
export function DialogFechar({ children }: { children: ReactNode }) {
  return <DialogClose asChild>{children}</DialogClose>
}

export interface ConfirmDialogProps {
  aberto: boolean
  aoMudar: (aberto: boolean) => void
  titulo: ReactNode
  descricao?: ReactNode
  /** Rótulo do botão que confirma: diga a ação ("Remover residência"), não "OK". */
  confirmar: string
  cancelar?: string
  perigo?: boolean
  carregando?: boolean
  aoConfirmar: () => void
  children?: ReactNode
}

/**
 * Confirmação de ação destrutiva ou irreversível (AlertDialog do shadcn: não fecha com clique fora,
 * Esc cancela). Com `perigo`, o foco começa em "Cancelar" (um Enter apressado não remove nada) e o
 * diálogo é anunciado como alerta; sem `perigo`, é um diálogo comum com o foco na ação.
 * Confirmar não fecha sozinho: a tela fecha quando a ação dá certo e, se der errado, o erro
 * aparece aqui dentro (children).
 */
export function ConfirmDialog({
  aberto,
  aoMudar,
  titulo,
  descricao,
  confirmar,
  cancelar = 'Cancelar',
  perigo,
  carregando,
  aoConfirmar,
  children,
}: ConfirmDialogProps) {
  const foco = useFocoDeVolta()
  const confirmarRef = useRef<HTMLButtonElement>(null)
  return (
    <AlertDialog open={aberto} onOpenChange={aoMudar}>
      <AlertDialogContent
        {...(descricao ? {} : { 'aria-describedby': undefined })}
        role={perigo ? 'alertdialog' : 'dialog'}
        onOpenAutoFocus={(evento) => {
          foco.lembrar()
          // Com perigo, o AlertDialog põe o foco no Cancelar.
          if (perigo || !confirmarRef.current) return
          evento.preventDefault()
          confirmarRef.current.focus()
        }}
        onCloseAutoFocus={foco.devolver}
        className={cn(CLASSE_CAIXA, 'data-[size=default]:max-w-[calc(100%-2rem)]')}
      >
        <AlertDialogHeader className={cn(CLASSE_CABECALHO, 'place-items-start text-left')}>
          <AlertDialogTitle className={CLASSE_TITULO}>{titulo}</AlertDialogTitle>
          {descricao && <AlertDialogDescription className={CLASSE_DESCRICAO}>{descricao}</AlertDialogDescription>}
        </AlertDialogHeader>
        {children && <div className={CLASSE_CORPO}>{children}</div>}
        <AlertDialogFooter className={CLASSE_RODAPE}>
          <AlertDialogPrimitive.Cancel asChild>
            <Button>{cancelar}</Button>
          </AlertDialogPrimitive.Cancel>
          <Button ref={confirmarRef} variante={perigo ? 'perigo' : 'primario'} carregando={carregando} onClick={aoConfirmar}>
            {confirmar}
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}

export interface SheetProps {
  aberto?: boolean
  aoMudar?: (aberto: boolean) => void
  /** Título acessível (pode ficar visualmente escondido com tituloVisivel={false}). */
  titulo: ReactNode
  tituloVisivel?: boolean
  descricao?: ReactNode
  gatilho?: ReactNode
  lado?: 'esquerda' | 'direita'
  /** Painel na placa azul (menu de navegação no celular). */
  sobrePlaca?: boolean
  /**
   * Onde o foco começa ao abrir. Sem isto o Radix pula os links e cai no primeiro botão, que num
   * menu de navegação é um lugar arbitrário.
   */
  focoInicial?: RefObject<HTMLElement | null>
  className?: string
  children?: ReactNode
}

// Largura do painel: 21rem, sem passar de 88% da tela (sobra uma faixa do véu para tocar e fechar).
const LARGURA_SHEET = 'data-[side=left]:w-[min(21rem,88vw)] data-[side=right]:w-[min(21rem,88vw)]'

/** Painel lateral sobre a página (navegação no celular, filtros longos). Sem botão de fechar próprio: ponha um no conteúdo. */
export function Sheet({
  aberto,
  aoMudar,
  titulo,
  tituloVisivel = true,
  descricao,
  gatilho,
  lado = 'direita',
  sobrePlaca,
  focoInicial,
  className,
  children,
}: SheetProps) {
  const foco = useFocoDeVolta()
  return (
    <SheetRaiz open={aberto} onOpenChange={aoMudar}>
      {gatilho && <SheetTrigger asChild>{gatilho}</SheetTrigger>}
      <SheetContent
        {...(descricao ? {} : { 'aria-describedby': undefined })}
        side={lado === 'esquerda' ? 'left' : 'right'}
        showCloseButton={false}
        onOpenAutoFocus={(evento) => {
          foco.lembrar()
          const alvo = focoInicial?.current
          if (!alvo) return
          evento.preventDefault()
          alvo.focus()
        }}
        onCloseAutoFocus={foco.devolver}
        className={cn(
          LARGURA_SHEET,
          // Desliza do lado em 240 ms e sai em 160 ms.
          'gap-0 text-base data-open:duration-240 data-open:ease-saida data-closed:duration-160 data-closed:ease-in',
          // Na placa: fundo azul, texto gravado, foco e seleção em âmbar (sobre-placa troca o anel).
          sobrePlaca && 'sobre-placa border-placa-fio bg-placa text-gravado',
          className,
        )}
      >
        <SheetTitle className={tituloVisivel ? 'px-5 pt-5 text-xl leading-7 font-semibold text-current' : 'sr-only'}>{titulo}</SheetTitle>
        {descricao && (
          <SheetDescription className={cn('px-5 pt-1 text-base', sobrePlaca && 'text-gravado-2')}>{descricao}</SheetDescription>
        )}
        {children}
      </SheetContent>
    </SheetRaiz>
  )
}

/** Fecha o sheet ao clicar (links de navegação dentro dele). */
export const SheetFechar = DialogFechar
