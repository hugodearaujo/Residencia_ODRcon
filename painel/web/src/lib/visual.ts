// Preferência de visual ("Prédio" | "Padrão") por área, guardada no navegador.
// Muda a visão geral das duas áreas e o topo do detalhe do condomínio na ODRCon.

import { useSyncExternalStore } from 'react'
import { useLocation } from 'react-router'
import { areaDaUrl } from '@/api/http'
import type { Area } from '@/api/tipos'
import { gravarArmazenado, lerArmazenado } from './armazenamento'

export type Visual = 'predio' | 'padrao'

export const VISUAL_PADRAO: Visual = 'predio'

const valores: Partial<Record<Area, Visual>> = {}
const ouvintes = new Set<() => void>()

function obter(area: Area): Visual {
  let valor = valores[area]
  if (!valor) {
    valor = lerArmazenado(`visual:${area}`) === 'padrao' ? 'padrao' : 'predio'
    valores[area] = valor
  }
  return valor
}

function assinar(ouvinte: () => void) {
  ouvintes.add(ouvinte)
  return () => ouvintes.delete(ouvinte)
}

export function definirVisual(area: Area, visual: Visual): void {
  valores[area] = visual
  gravarArmazenado(`visual:${area}`, visual)
  for (const ouvinte of ouvintes) ouvinte()
}

/** Área da rota atual ('sindico' | 'odrcon'). */
export function useAreaAtual(): Area {
  return areaDaUrl(useLocation().pathname)
}

/** Visual escolhido na área atual (ou na área informada): 'predio' (padrão) | 'padrao'. */
export function useVisual(area?: Area): Visual {
  const atual = useAreaAtual()
  const alvo = area ?? atual
  return useSyncExternalStore(
    assinar,
    () => obter(alvo),
    () => VISUAL_PADRAO,
  )
}

/** [visual, definir] para o seletor "Visual" (shell/SeletorVisual), no cabeçalho das páginas que ele muda. */
export function useVisualControle(area?: Area): [Visual, (visual: Visual) => void] {
  const atual = useAreaAtual()
  const alvo = area ?? atual
  const visual = useVisual(alvo)
  return [visual, (novo: Visual) => definirVisual(alvo, novo)]
}
