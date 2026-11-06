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
