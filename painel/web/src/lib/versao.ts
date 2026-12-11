/**
 * Versão publicada do painel ("<commit> · <dd/mm hh:mm>"), lida do index.html, onde o build põe
 * VITE_VERSAO (<meta name="versao">). Fica fora do JS de propósito: se morasse no pedaço de
 * entrada, cada publicação mudaria o hash de todos os pedaços que importam dele.
 * "desenvolvimento" no dev server ou num build sem VITE_VERSAO.
 */
function lerVersao(): string {
  if (typeof document === 'undefined') return 'desenvolvimento'
  const valor = document.querySelector<HTMLMetaElement>('meta[name="versao"]')?.content.trim() ?? ''
  // Sem a variável o Vite deixa o marcador "%VITE_VERSAO%" como está.
  return valor && !valor.startsWith('%') ? valor : 'desenvolvimento'
}

export const VERSAO: string = lerVersao()
