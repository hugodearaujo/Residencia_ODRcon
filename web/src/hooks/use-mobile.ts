import { useSyncExternalStore } from 'react'

/**
 * Abaixo de 1024 px é "celular" para a moldura inteira: a barra lateral vira um painel que abre
 * por cima, as tabelas viram blocos e os controles sobem para 44 px. O shadcn usa 768 px por
 * padrão; aqui vale o mesmo ponto do resto do painel (o `lg` do Tailwind, 64rem), para não haver
 * uma faixa em que a barra fica aberta ao lado de páginas já no modo celular.
 *
 * Em rem, como o `lg` do CSS: com a letra do navegador em 32 px, 64rem são 2048 px, e o JS e o
 * CSS continuam concordando sobre qual moldura está na tela.
 */
const COMPUTADOR = '(min-width: 64rem)'

function assinar(avisar: () => void) {
  const mql = window.matchMedia(COMPUTADOR)
  mql.addEventListener('change', avisar)
  return () => mql.removeEventListener('change', avisar)
}

/** Lido já no primeiro quadro (o app não renderiza no servidor): a moldura não troca de forma depois. */
export function useIsMobile(): boolean {
  return useSyncExternalStore(
    assinar,
    () => !window.matchMedia(COMPUTADOR).matches,
    () => false,
  )
}
