import * as RadixToast from '@radix-ui/react-toast'
import type { LucideIcon } from 'lucide-react'
import { CircleAlert, CircleCheck, Info, X } from 'lucide-react'
import { useSyncExternalStore } from 'react'
import { cx } from '@/lib/cx'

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
    <RadixToast.Provider swipeDirection="right" duration={5000} label="Avisos">
      {lista.map((item) => {
        const { Icone, cor } = ICONE[item.tom]
        return (
          <RadixToast.Root
            key={item.id}
            open={item.aberto}
            type={item.tom === 'erro' ? 'foreground' : 'background'}
            onOpenChange={(aberto) => !aberto && fechar(item.id)}
            className={cx(
              'pointer-events-auto flex w-full items-start gap-3 rounded-md border border-fio bg-superficie p-4 shadow-sobreposicao',
              'data-[state=open]:animate-surgir data-[state=closed]:animate-sumir',
              'data-[swipe=move]:translate-x-[var(--radix-toast-swipe-move-x)] data-[swipe=end]:animate-sumir',
            )}
          >
            <Icone className={cx('mt-0.5 size-5 shrink-0', cor)} aria-hidden />
            <div className="min-w-0 flex-1">
              <RadixToast.Title className="text-base font-semibold text-tinta">{item.titulo}</RadixToast.Title>
              {item.descricao && (
                <RadixToast.Description className="mt-0.5 text-base text-tinta-2">{item.descricao}</RadixToast.Description>
              )}
            </div>
            <RadixToast.Close
              aria-label="Fechar aviso"
              className="-m-1 inline-flex size-8 shrink-0 items-center justify-center rounded-sm text-tinta-2 hover:bg-superficie-2 hover:text-tinta pointer-coarse:-m-2.5 pointer-coarse:size-11"
            >
              <X className="size-4" aria-hidden />
            </RadixToast.Close>
          </RadixToast.Root>
        )
      })}
      {/* A região dos avisos (F8 leva até ela) com nome em português; o padrão do Radix é "Notifications (F8)". */}
      <RadixToast.Viewport
        label="Avisos ({hotkey})"
        className="pointer-events-none fixed right-0 bottom-0 z-[60] flex w-full max-w-md flex-col gap-2 p-4 outline-none lg:p-6"
      />
    </RadixToast.Provider>
  )
}
