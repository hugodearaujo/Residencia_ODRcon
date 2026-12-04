import type { ComponentType } from 'react'

/**
 * Carrega a página só quando a rota é aberta (um arquivo por página, export default):
 * { path: 'dialogos', lazy: pagina(() => import('./paginas/Dialogos')) }
 */
export function pagina(carregar: () => Promise<{ default: ComponentType }>) {
  return async () => ({ Component: (await carregar()).default })
}
