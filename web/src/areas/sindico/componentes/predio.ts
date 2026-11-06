// Leitura do prédio (GET .../predio) para as telas do síndico.

import type { Predio, UnidadePredio } from '@/api/tipos'

/** Todas as unidades do prédio, em qualquer forma (torres, casas, outras). */
export function unidadesDoPredio(predio: Predio): UnidadePredio[] {
  const todas: UnidadePredio[] = []
  for (const bloco of predio.blocos) {
    for (const andar of bloco.andares) for (const u of andar.unidades) if (u) todas.push(u)
  }
  todas.push(...predio.casas, ...predio.outras)
  return todas
}

export function acharUnidade(predio: Predio | undefined, nome: string | undefined): UnidadePredio | undefined {
  if (!predio || !nome) return undefined
  const alvo = nome.trim().toLowerCase()
  return unidadesDoPredio(predio).find((u) => u.nome.trim().toLowerCase() === alvo)
}
