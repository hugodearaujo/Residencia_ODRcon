import * as RadixDialog from '@radix-ui/react-dialog'
import { X } from 'lucide-react'
import { useRef, type ReactNode, type RefObject } from 'react'
import { cx } from '@/lib/cx'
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

/** onOpenAutoFocus/onCloseAutoFocus que lembram quem abriu e devolvem o foco a ele (ou a um lugar próximo). */
function useFocoDeVolta() {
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
    <RadixDialog.Root open={aberto} onOpenChange={aoMudar}>
      {gatilho && <RadixDialog.Trigger asChild>{gatilho}</RadixDialog.Trigger>}
      <RadixDialog.Portal>
        <RadixDialog.Overlay className="fixed inset-0 z-40 bg-veu data-[state=closed]:animate-sumir data-[state=open]:animate-veu" />
        <RadixDialog.Content
          {...(descricao ? {} : { 'aria-describedby': undefined })}
          role={alerta ? 'alertdialog' : 'dialog'}
          onOpenAutoFocus={(evento) => {
            foco.lembrar()
            const alvo = focoInicial?.current
            if (!alvo) return
            evento.preventDefault()
            alvo.focus()
          }}
          onCloseAutoFocus={foco.devolver}
          className={cx(
            'fixed top-1/2 left-1/2 z-50 flex max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] -translate-x-1/2 -translate-y-1/2 flex-col',
            'rounded-md border border-fio bg-superficie shadow-sobreposicao focus:outline-none',
            'data-[state=closed]:animate-sumir data-[state=open]:animate-surgir',
            tamanho === 'md' ? 'max-w-lg' : 'max-w-2xl',
          )}
        >
          <div className="flex items-start justify-between gap-4 border-b border-fio py-3 pr-3 pl-5">
            <div className="min-w-0 pt-1.5">
              <RadixDialog.Title className="text-xl font-semibold text-tinta">{titulo}</RadixDialog.Title>
              {descricao && (
                <RadixDialog.Description className="mt-1 text-base text-tinta-2">{descricao}</RadixDialog.Description>
              )}
            </div>
            <RadixDialog.Close asChild>
              <IconButton icone={X} rotulo="Fechar" dica={false} />
            </RadixDialog.Close>
          </div>
          {children && <div className="min-h-0 overflow-y-auto px-5 py-4">{children}</div>}
          {rodape && (
            <div className="flex flex-col-reverse gap-2 border-t border-fio px-5 py-4 sm:flex-row sm:justify-end">{rodape}</div>
          )}
        </RadixDialog.Content>
      </RadixDialog.Portal>
    </RadixDialog.Root>
  )
}

/** Fecha o diálogo ao clicar (para botões "Cancelar" no rodapé). */
export function DialogFechar({ children }: { children: ReactNode }) {
  return <RadixDialog.Close asChild>{children}</RadixDialog.Close>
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
 * Confirmação de ação destrutiva ou irreversível. Com `perigo`, o foco começa em "Cancelar"
 * (um Enter apressado não remove nada) e o diálogo é anunciado como alerta.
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
  const cancelarRef = useRef<HTMLButtonElement>(null)
  return (
    <Dialog
      aberto={aberto}
      aoMudar={aoMudar}
      titulo={titulo}
      descricao={descricao}
      focoInicial={perigo ? cancelarRef : undefined}
      alerta={perigo}
      rodape={
        <>
          <DialogFechar>
            <Button ref={cancelarRef}>{cancelar}</Button>
          </DialogFechar>
          <Button variante={perigo ? 'perigo' : 'primario'} carregando={carregando} onClick={aoConfirmar}>
            {confirmar}
          </Button>
        </>
      }
    >
      {children}
    </Dialog>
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

/** Painel lateral sobre a página (navegação no celular, filtros longos). */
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
    <RadixDialog.Root open={aberto} onOpenChange={aoMudar}>
      {gatilho && <RadixDialog.Trigger asChild>{gatilho}</RadixDialog.Trigger>}
      <RadixDialog.Portal>
        <RadixDialog.Overlay className="fixed inset-0 z-40 bg-veu data-[state=closed]:animate-sumir data-[state=open]:animate-veu" />
        <RadixDialog.Content
          {...(descricao ? {} : { 'aria-describedby': undefined })}
          onOpenAutoFocus={(evento) => {
            foco.lembrar()
            const alvo = focoInicial?.current
            if (!alvo) return
            evento.preventDefault()
            alvo.focus()
          }}
          onCloseAutoFocus={foco.devolver}
          className={cx(
            'fixed inset-y-0 z-50 flex w-[min(21rem,88vw)] flex-col shadow-sobreposicao focus:outline-none',
            lado === 'esquerda'
              ? 'left-0 data-[state=open]:animate-entrar-esquerda'
              : 'right-0 data-[state=open]:animate-entrar-direita',
            'data-[state=closed]:animate-sumir',
            sobrePlaca ? 'sobre-placa' : 'border-l border-fio bg-superficie',
            className,
          )}
        >
          <RadixDialog.Title className={tituloVisivel ? 'px-5 pt-5 text-xl font-semibold' : 'sr-only'}>{titulo}</RadixDialog.Title>
          {descricao && <RadixDialog.Description className="px-5 pt-1 text-base text-tinta-2">{descricao}</RadixDialog.Description>}
          {children}
        </RadixDialog.Content>
      </RadixDialog.Portal>
    </RadixDialog.Root>
  )
}

/** Fecha o sheet ao clicar (links de navegação dentro dele). */
export const SheetFechar = DialogFechar
