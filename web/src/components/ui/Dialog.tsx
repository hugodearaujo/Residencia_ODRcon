import * as RadixDialog from '@radix-ui/react-dialog'
import { X } from 'lucide-react'
import { useRef, type ReactNode, type RefObject } from 'react'
import { cx } from '@/lib/cx'
import { Button } from './Button'
import { IconButton } from './IconButton'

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
  children?: ReactNode
}

/**
 * Diálogo modal. Só quando a tarefa precisa interromper ou proteger o foco
 * (confirmar uma remoção, mostrar a senha temporária uma única vez). O resto vai em linha.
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
  children,
}: DialogProps) {
  return (
    <RadixDialog.Root open={aberto} onOpenChange={aoMudar}>
      {gatilho && <RadixDialog.Trigger asChild>{gatilho}</RadixDialog.Trigger>}
      <RadixDialog.Portal>
        <RadixDialog.Overlay className="fixed inset-0 z-40 bg-veu data-[state=closed]:animate-sumir data-[state=open]:animate-veu" />
        <RadixDialog.Content
          {...(descricao ? {} : { 'aria-describedby': undefined })}
          onOpenAutoFocus={(evento) => {
            const alvo = focoInicial?.current
            if (!alvo) return
            evento.preventDefault()
            alvo.focus()
          }}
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
 * Confirmação de ação destrutiva ou irreversível. Com `perigo`, o foco começa em "Cancelar":
 * um Enter apressado não remove nada.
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
  className,
  children,
}: SheetProps) {
  return (
    <RadixDialog.Root open={aberto} onOpenChange={aoMudar}>
      {gatilho && <RadixDialog.Trigger asChild>{gatilho}</RadixDialog.Trigger>}
      <RadixDialog.Portal>
        <RadixDialog.Overlay className="fixed inset-0 z-40 bg-veu data-[state=closed]:animate-sumir data-[state=open]:animate-veu" />
        <RadixDialog.Content
          {...(descricao ? {} : { 'aria-describedby': undefined })}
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
