// localStorage pode lançar (modo privado, cookies bloqueados): toda leitura e escrita passa por aqui.

const PREFIXO = 'odrcon-painel:'

export function lerArmazenado(chave: string): string | null {
  try {
    return window.localStorage.getItem(PREFIXO + chave)
  } catch {
    return null
  }
}

export function gravarArmazenado(chave: string, valor: string | null): void {
  try {
    if (valor === null) window.localStorage.removeItem(PREFIXO + chave)
    else window.localStorage.setItem(PREFIXO + chave, valor)
  } catch {
    // sem armazenamento: a preferência vale só nesta visita
  }
}
