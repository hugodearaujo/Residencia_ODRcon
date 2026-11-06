// Prévia de uma descrição longa para listas.
// Casos levados ao síndico chegam com o "RESUMO EXECUTIVO DA MEDIAÇÃO" que a SophIA gera
// (cabeçalhos, fios de "=====", listas de dados). Na lista, o que interessa é o resumo das
// conversas; o texto inteiro continua no detalhe do diálogo.

const SEPARADOR = /^[=\-_*·.]{3,}$/
const CABECALHO = /^[A-ZÀ-ÖØ-Þ0-9 ]{6,}:?$/

export function previaDescricao(texto: string): string {
  const linhas = texto.split(/\r?\n/).map((l) => l.trim())
  const inicio = linhas.findIndex((l) => /^resumo das conversas:?$/i.test(l))
  let corpo = linhas
  if (inicio >= 0) {
    const fim = linhas.findIndex((l, i) => i > inicio && CABECALHO.test(l))
    corpo = linhas.slice(inicio + 1, fim > inicio ? fim : undefined)
  }
  const limpo = corpo
    .filter((l) => l && !SEPARADOR.test(l) && !(inicio < 0 && CABECALHO.test(l) && l.length < 60))
    .join(' ')
    .replace(/\s+/g, ' ')
    .trim()
  return limpo || texto.replace(/\s+/g, ' ').trim()
}
