import type { LucideIcon } from 'lucide-react'
import type { ComponentProps } from 'react'
import { cx } from '@/lib/cx'
import { Tooltip } from './Tooltip'

export type VarianteIconButton = 'discreto' | 'secundario' | 'placa'

const VARIANTES: Record<VarianteIconButton, string> = {
  discreto: 'text-tinta-2 hover:bg-superficie-2 hover:text-tinta active:bg-fio',
  secundario: 'border border-fio-controle bg-superficie text-tinta hover:bg-superficie-2',
  placa: 'text-gravado hover:bg-placa-2',
}

export interface IconButtonProps extends Omit<ComponentProps<'button'>, 'children'> {
  icone: LucideIcon
  /** Nome acessível (obrigatório) e texto da dica. */
  rotulo: string
  variante?: VarianteIconButton
  tamanho?: 'md' | 'sm'
  /** Mostrar o rótulo como dica ao passar o mouse (padrão: sim). */
  dica?: boolean
}

/** Botão só com ícone. O rótulo vira aria-label e dica. */
export function IconButton({
  icone: Icone,
  rotulo,
  variante = 'discreto',
  tamanho = 'md',
  dica = true,
  className,
  type = 'button',
  ...props
}: IconButtonProps) {
  const botao = (
    <button
      type={type}
      aria-label={rotulo}
      className={cx(
        'inline-flex shrink-0 items-center justify-center rounded-sm transition-colors duration-150',
        'disabled:pointer-events-none disabled:opacity-55',
        tamanho === 'md' ? 'size-11 lg:size-10' : 'size-9 lg:size-8',
        VARIANTES[variante],
        className,
      )}
      {...props}
    >
      <Icone className={tamanho === 'md' ? 'size-5' : 'size-4'} aria-hidden />
    </button>
  )
  return dica ? <Tooltip conteudo={rotulo}>{botao}</Tooltip> : botao
}
