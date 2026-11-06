// Ordenação de listas guardada na URL (?ordem=adesao:desc), para usar com <Table ordenacao aoOrdenar>.
// Vazios ficam sempre no fim, como no useOrdenacao dos componentes.

import type { Ordenacao } from '@/components/ui'

export type ValorOrdenavel = string | number | boolean | null | undefined

export interface ChaveOrdem<T> {
  id: string
  /** Nome no seletor "Ordenar por". */
  rotulo: string
  valor: (linha: T) => ValorOrdenavel
  /** Direção ao escolher pelo seletor. */
  padrao: 'asc' | 'desc'
  /** Para nomear a direção: A a Z · maior primeiro · mais recente primeiro. */
  tipo: 'texto' | 'numero' | 'data'
}

export function lerOrdem(texto: string, padrao: Ordenacao): Ordenacao {
  const [coluna, direcao] = texto.split(':')
  if (!coluna || (direcao !== 'asc' && direcao !== 'desc')) return padrao
  return { coluna, direcao }
}

export function escreverOrdem(ordem: Ordenacao): string {
  return `${ordem.coluna}:${ordem.direcao}`
}

/** Clique no cabeçalho: mesma coluna inverte; outra coluna começa crescente. */
export function alternarOrdem(atual: Ordenacao, coluna: string): Ordenacao {
  return atual.coluna === coluna
    ? { coluna, direcao: atual.direcao === 'asc' ? 'desc' : 'asc' }
    : { coluna, direcao: 'asc' }
}

function vazio(v: ValorOrdenavel): boolean {
  return v === null || v === undefined || v === ''
}

function comparar(a: ValorOrdenavel, b: ValorOrdenavel): number {
  if (typeof a === 'number' && typeof b === 'number') return a - b
  if (typeof a === 'boolean' && typeof b === 'boolean') return Number(a) - Number(b)
  return String(a).localeCompare(String(b), 'pt-BR', { numeric: true, sensitivity: 'base' })
}

export function ordenar<T>(linhas: T[], chaves: ChaveOrdem<T>[], ordem: Ordenacao): T[] {
  const chave = chaves.find((c) => c.id === ordem.coluna)
  if (!chave) return linhas
  const fator = ordem.direcao === 'asc' ? 1 : -1
  return [...linhas].sort((x, y) => {
    const a = chave.valor(x)
    const b = chave.valor(y)
    if (vazio(a) || vazio(b)) return vazio(a) === vazio(b) ? 0 : vazio(a) ? 1 : -1
    return comparar(a, b) * fator
  })
}

export function rotuloDirecao(tipo: ChaveOrdem<unknown>['tipo'], direcao: 'asc' | 'desc'): string {
  if (tipo === 'texto') return direcao === 'asc' ? 'De A a Z' : 'De Z a A'
  if (tipo === 'data') return direcao === 'asc' ? 'Mais antigo primeiro' : 'Mais recente primeiro'
  return direcao === 'asc' ? 'Menor primeiro' : 'Maior primeiro'
}
