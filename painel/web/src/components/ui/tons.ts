import type { Tom } from '@/lib/rotulos'

// Neutro e marca usam as cores do shadcn (muted-foreground, primary); os estados (acordo, pendente,
// sem acordo, crítico, info) usam os tokens de tom do painel.

/** Só a cor do texto/ícone de cada tom. */
export const TEXTO_TOM: Record<Tom, string> = {
  neutro: 'text-muted-foreground',
  marca: 'text-primary',
  acordo: 'text-acordo',
  pendente: 'text-pendente',
  'sem-acordo': 'text-sem-acordo',
  critico: 'text-critico',
  info: 'text-info',
}

/** A cor cheia do tom, para marcas pequenas (o ponto de uma etiqueta sem ícone). */
export const PONTO_TOM: Record<Tom, string> = {
  neutro: 'bg-tinta-3',
  marca: 'bg-primary',
  acordo: 'bg-acordo',
  pendente: 'bg-pendente',
  'sem-acordo': 'bg-sem-acordo',
  critico: 'bg-critico',
  info: 'bg-info',
}

/**
 * Superfície clara do tom com o fio no próprio tom (avisos, nós da linha do tempo). O texto por
 * cima continua `foreground`; o ícone leva TEXTO_TOM.
 */
export const SUPERFICIE_TOM: Record<Tom, string> = {
  neutro: 'border-border bg-muted',
  marca: 'border-primary/30 bg-marca-fundo',
  acordo: 'border-acordo/30 bg-acordo-fundo',
  pendente: 'border-pendente/30 bg-pendente-fundo',
  'sem-acordo': 'border-sem-acordo/30 bg-sem-acordo-fundo',
  critico: 'border-critico/30 bg-critico-fundo',
  info: 'border-info/30 bg-info-fundo',
}
