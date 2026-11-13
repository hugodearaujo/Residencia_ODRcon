import type { LucideIcon } from 'lucide-react'
import type { ComponentProps } from 'react'
import { cn } from 'cn'
import { Button as ButtonShadcn } from '@/components/shadcn/button'
import { Tooltip } from './Tooltip'

export type VarianteIconButton = 'discreto' | 'secundario' | 'placa'

/** Cada variante parte de uma do shadcn (ghost ou outline), com os ajustes do painel. */
const VARIANTES: Record<VarianteIconButton, { shadcn: 'ghost' | 'outline'; ajuste: string }> = {
  // Ícone em tinta secundária que escurece no hover; o véu da tinta aparece no chão e no papel.
  discreto: {
    shadcn: 'ghost',
    ajuste: 'text-muted-foreground hover:bg-foreground/5 hover:text-foreground aria-expanded:bg-foreground/5 aria-expanded:text-foreground',
  },
  // Fio de controle (3:1) e fundo papel.
  secundario: { shadcn: 'outline', ajuste: 'border-input bg-card text-foreground' },
  // Sobre a placa azul: ícone gravado e foco em âmbar.
  placa: {
    shadcn: 'ghost',
    ajuste:
      'text-gravado hover:bg-placa-2 hover:text-gravado aria-expanded:bg-placa-2 aria-expanded:text-gravado focus-visible:border-luz focus-visible:ring-luz/70',
  },
}

export interface IconButtonProps extends Omit<ComponentProps<'button'>, 'children'> {
  icone: LucideIcon
  /** Nome acessível (obrigatório) e texto da dica. */
  rotulo: string
  variante?: VarianteIconButton
  /** md: 36 px com mouse; sm: 32 px. Os dois têm 44 px com ponteiro de toque. */
  tamanho?: 'md' | 'sm'
  /** Mostrar o rótulo como dica ao passar o mouse (padrão: sim). */
  dica?: boolean
}

/** Botão só com ícone (Button do shadcn, tamanho icon). O rótulo vira aria-label e dica. */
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
  const { shadcn, ajuste } = VARIANTES[variante]
  const botao = (
    <ButtonShadcn
      type={type}
      variant={shadcn}
      size={tamanho === 'md' ? 'icon' : 'icon-sm'}
      aria-label={rotulo}
      className={cn('pointer-coarse:size-11 focus-visible:outline-hidden', ajuste, className)}
      {...props}
    >
      <Icone className={tamanho === 'md' ? 'size-[1.125rem]' : 'size-4'} aria-hidden />
    </ButtonShadcn>
  )
  return dica ? <Tooltip conteudo={rotulo}>{botao}</Tooltip> : botao
}
