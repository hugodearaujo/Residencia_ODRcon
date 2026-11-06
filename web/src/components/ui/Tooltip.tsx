import * as RadixTooltip from '@radix-ui/react-tooltip'
import type { ReactNode } from 'react'

/** Fica uma vez na raiz do app (main.tsx). */
export function TooltipProvider({ children }: { children: ReactNode }) {
  return (
    <RadixTooltip.Provider delayDuration={300} skipDelayDuration={200}>
      {children}
    </RadixTooltip.Provider>
  )
}

export interface TooltipProps {
  conteudo: ReactNode
  /** Um único elemento focável (botão, link). */
  children: ReactNode
  lado?: 'top' | 'right' | 'bottom' | 'left'
}

/** Dica curta ao passar o mouse ou focar. Nunca guarde informação essencial só aqui. */
export function Tooltip({ conteudo, children, lado = 'top' }: TooltipProps) {
  return (
    <RadixTooltip.Root>
      <RadixTooltip.Trigger asChild>{children}</RadixTooltip.Trigger>
      <RadixTooltip.Portal>
        <RadixTooltip.Content
          side={lado}
          sideOffset={6}
          collisionPadding={8}
          className="z-50 max-w-xs rounded-sm bg-tinta px-2.5 py-1.5 text-sm text-superficie shadow-sobreposicao data-[state=delayed-open]:animate-surgir"
        >
          {conteudo}
        </RadixTooltip.Content>
      </RadixTooltip.Portal>
    </RadixTooltip.Root>
  )
}
