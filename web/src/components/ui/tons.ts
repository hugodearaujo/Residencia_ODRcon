import type { Tom } from '@/lib/rotulos'

/** Fundo + texto de cada tom (todos com contraste AA). */
export const CLASSE_TOM: Record<Tom, string> = {
  neutro: 'bg-superficie-2 text-tinta-2',
  marca: 'bg-marca-fundo text-marca',
  acordo: 'bg-acordo-fundo text-acordo',
  pendente: 'bg-pendente-fundo text-pendente',
  'sem-acordo': 'bg-sem-acordo-fundo text-sem-acordo',
  critico: 'bg-critico-fundo text-critico',
  info: 'bg-info-fundo text-info',
}

/** Só a cor do texto/ícone de cada tom. */
export const TEXTO_TOM: Record<Tom, string> = {
  neutro: 'text-tinta-2',
  marca: 'text-marca',
  acordo: 'text-acordo',
  pendente: 'text-pendente',
  'sem-acordo': 'text-sem-acordo',
  critico: 'text-critico',
  info: 'text-info',
}

/** A cor cheia do tom, para marcas pequenas (o ponto de uma etiqueta sem ícone). */
export const PONTO_TOM: Record<Tom, string> = {
  neutro: 'bg-tinta-3',
  marca: 'bg-marca',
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
  marca: 'border-marca/30 bg-marca-fundo',
  acordo: 'border-acordo/30 bg-acordo-fundo',
  pendente: 'border-pendente/30 bg-pendente-fundo',
  'sem-acordo': 'border-sem-acordo/30 bg-sem-acordo-fundo',
  critico: 'border-critico/30 bg-critico-fundo',
  info: 'border-info/30 bg-info-fundo',
}
