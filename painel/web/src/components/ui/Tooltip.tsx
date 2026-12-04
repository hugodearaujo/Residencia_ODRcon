import type { ReactNode } from 'react'
import {
  TooltipContent,
  TooltipProvider as TooltipProviderShadcn,
  Tooltip as TooltipRaiz,
  TooltipTrigger,
} from '@/components/shadcn/tooltip'

/** Fica uma vez na raiz do app (main.tsx). A dica espera 300 ms (o shadcn abre na hora). */
export function TooltipProvider({ children }: { children: ReactNode }) {
  return (
    <TooltipProviderShadcn delayDuration={300} skipDelayDuration={200}>
      {children}
    </TooltipProviderShadcn>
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
    <TooltipRaiz>
      <TooltipTrigger asChild>{children}</TooltipTrigger>
      {/* Nanquim com texto claro e a setinha do shadcn, em 14px; em alto contraste, a caixa ganha borda. */}
      <TooltipContent side={lado} collisionPadding={8} className="text-sm forced-colors:border">
        {conteudo}
      </TooltipContent>
    </TooltipRaiz>
  )
}
