// O que a moldura e o esqueleto dela (TelaCarregando) precisam saber igual, sem que o esqueleto,
// que está no pedaço de entrada, baixe a moldura (Radix dos menus, painel lateral).

import { createContext, useContext } from 'react'
import { gravarArmazenado, lerArmazenado } from '@/lib/armazenamento'

/**
 * Medidas da barra lateral em variáveis CSS, ajustadas pelo ponteiro: itens de 44 px no toque e de
 * 40 px com mouse no computador; recolhida, a barra tem a largura de um item quadrado mais as
 * folgas. Vão no Provider do Sidebar, no painel do celular (que fica num portal) e no esqueleto.
 */
export const MEDIDAS_BARRA =
  '[--sidebar-width:16rem] [--sidebar-width-icon:3.75rem] [--sidebar-item:2.75rem] pointer-fine:[--sidebar-width-icon:3.5rem] lg:pointer-fine:[--sidebar-item:2.5rem]'

const CHAVE_BARRA = 'barra-lateral'

/** A barra lateral do computador está aberta (padrão) ou recolhida aos ícones? */
export function lerBarraAberta(): boolean {
  return lerArmazenado(CHAVE_BARRA) !== 'recolhida'
}

export function gravarBarraAberta(aberta: boolean): void {
  gravarArmazenado(CHAVE_BARRA, aberta ? null : 'recolhida')
}

/** Verdadeiro dentro da moldura das áreas: as páginas de erro sabem se desenham a própria marca. */
export const DentroDaMoldura = createContext(false)

export function useDentroDaMoldura(): boolean {
  return useContext(DentroDaMoldura)
}
