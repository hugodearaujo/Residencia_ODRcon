// "Voltar" que lembra de onde a pessoa veio: a lista com os filtros que ela usou,
// ou a página que abriu o detalhe (Com você, Visão geral).

import { useLocation } from 'react-router'

export interface Volta {
  para: string
  rotulo: string
}

const buscasLembradas = new Map<string, string>()

/** Guarda a busca atual de uma lista ("?estado=…&unidade=304") para o "voltar" do detalhe. */
export function lembrarBusca(chave: string, busca: string): void {
  buscasLembradas.set(chave, busca)
}

export function buscaLembrada(chave: string): string {
  return buscasLembradas.get(chave) ?? ''
}

/** Estado de navegação para links que abrem um detalhe: <Link to=… state={estadoVolta(…)} /> */
export function estadoVolta(para: string, rotulo: string): { volta: Volta } {
  return { volta: { para, rotulo } }
}

/** Volta informada pelo link que abriu a página, ou a lista padrão. */
export function useVolta(padrao: Volta): Volta {
  const { state } = useLocation()
  const volta = (state as { volta?: Volta } | null)?.volta
  return volta && typeof volta.para === 'string' && typeof volta.rotulo === 'string' ? volta : padrao
}
