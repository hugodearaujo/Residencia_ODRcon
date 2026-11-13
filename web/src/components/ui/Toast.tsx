import { cn } from 'cn'
import type { LucideIcon } from 'lucide-react'
import { CircleAlert, CircleCheck, Info, X } from 'lucide-react'
import { Toast as ToastPrimitive } from 'radix-ui'
import { useSyncExternalStore } from 'react'

// Por dentro é o Toast do Radix, com a cara do Sonner do shadcn (cartão branco, fio, sombra e o ícone
// no tom). O Radix fica porque já faz o que o painel precisa: a região "Avisos (F8)" que o F8 alcança,
// o anúncio a leitores de tela (educado; assertivo no erro), os 5 s que param com o mouse ou o foco
// em cima e o deslizar para dispensar.

export type TomToast = 'sucesso' | 'erro' | 'info'

interface ItemToast {
  id: number
  titulo: string
  descricao?: string
  tom: TomToast
  aberto: boolean
}

let itens: ItemToast[] = []
let proximoId = 1
const ouvintes = new Set<() => void>()

function emitir() {
  for (const ouvinte of ouvintes) ouvinte()
}

function assinar(ouvinte: () => void) {
  ouvintes.add(ouvinte)
  return () => ouvintes.delete(ouvinte)
}

/**
 * Mostra um aviso passageiro (confirmação de algo que já aconteceu).
 * toast({ titulo: 'Morador cadastrado' }) · toast({ titulo: 'Não foi possível salvar', descricao, tom: 'erro' })
 * Erros que pedem ação ficam na tela (Callout), não em toast.
 */
export function toast({ titulo, descricao, tom = 'sucesso' }: { titulo: string; descricao?: string; tom?: TomToast }) {
  itens = [...itens, { id: proximoId++, titulo, descricao, tom, aberto: true }].slice(-4)
  emitir()
}

function fechar(id: number) {
  itens = itens.map((item) => (item.id === id ? { ...item, aberto: false } : item))
  emitir()
  window.setTimeout(() => {
    itens = itens.filter((item) => item.id !== id)
    emitir()
  }, 300)
}

/** Para quem prefere hook: const avisar = useToast(); avisar({ titulo: 'Salvo' }) */
export function useToast() {
  return toast
}

const ICONE: Record<TomToast, { Icone: LucideIcon; cor: string }> = {
  sucesso: { Icone: CircleCheck, cor: 'text-acordo' },
  erro: { Icone: CircleAlert, cor: 'text-critico' },
  info: { Icone: Info, cor: 'text-info' },
}

/** Fica uma vez na raiz do app (main.tsx). */
export function Toaster() {
  const lista = useSyncExternalStore(assinar, () => itens)
  return (
    <ToastPrimitive.Provider swipeDirection="right" duration={5000} label="Avisos">
      {lista.map((item) => {
        const { Icone, cor } = ICONE[item.tom]
        return (
          <ToastPrimitive.Root
            key={item.id}
            open={item.aberto}
            type={item.tom === 'erro' ? 'foreground' : 'background'}
            onOpenChange={(aberto) => !aberto && fechar(item.id)}
            className={cn(
              'pointer-events-auto flex w-full items-start gap-2.5 rounded-lg border border-border bg-popover py-3.5 pr-2.5 pl-4 text-popover-foreground shadow-lg',
              // Sobe 1rem e aparece em 200 ms; some em 150 ms. Arrastando para a direita, acompanha o dedo
              // e, ao soltar, sai pela direita a partir de onde o dedo largou.
              'data-open:animate-in data-open:fade-in-0 data-open:slide-in-from-bottom-4 data-open:duration-200 data-open:ease-saida',
              'data-closed:animate-out data-closed:fade-out-0 data-closed:duration-150 data-closed:ease-in',
              'data-[swipe=move]:translate-x-(--radix-toast-swipe-move-x) data-[swipe=cancel]:translate-x-0 data-[swipe=cancel]:transition-transform',
              'data-[swipe=end]:translate-x-(--radix-toast-swipe-end-x) data-[swipe=end]:animate-out data-[swipe=end]:fade-out-0 data-[swipe=end]:slide-out-to-right-full data-[swipe=end]:duration-150',
            )}
          >
            <Icone className={cn('mt-0.5 size-[1.125rem] shrink-0', cor)} aria-hidden />
            <div className="min-w-0 flex-1 py-px">
              <ToastPrimitive.Title className="text-base font-medium text-foreground">
                {item.titulo}
                {/* O anúncio junta os textos do título e da descrição sem espaço ("cadastradoMaria"): a pausa vem daqui. */}
                {item.descricao && <span className="sr-only">{/[.!?:]$/.test(item.titulo) ? ' ' : '. '}</span>}
              </ToastPrimitive.Title>
              {item.descricao && (
                <ToastPrimitive.Description className="mt-0.5 text-sm text-pretty text-muted-foreground">
                  {item.descricao}
                </ToastPrimitive.Description>
              )}
            </div>
            <ToastPrimitive.Close
              aria-label="Fechar aviso"
              className="-my-1 inline-flex size-8 shrink-0 items-center justify-center rounded-md text-muted-foreground transition-colors duration-150 hover:bg-muted hover:text-foreground pointer-coarse:-my-2.5 pointer-coarse:size-11"
            >
              <X className="size-4" aria-hidden />
            </ToastPrimitive.Close>
          </ToastPrimitive.Root>
        )
      })}
      {/* A região dos avisos (F8 leva até ela) com nome em português; o padrão do Radix é "Notifications (F8)". */}
      <ToastPrimitive.Viewport
        label="Avisos ({hotkey})"
        className="pointer-events-none fixed right-0 bottom-0 z-[60] flex w-full max-w-[25rem] flex-col gap-2 p-4 outline-none sm:p-6"
      />
    </ToastPrimitive.Provider>
  )
}
