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

// Palpite de sessão (só a área, nada sensível): a página de login decide se espera a checagem da
// sessão (quem provavelmente já entrou) ou mostra o formulário na hora (o caso comum).

/** Área em que esta pessoa entrou por último neste navegador, se ainda não saiu. */
export function sessaoProvavel(): string | null {
  return lerArmazenado('sessao')
}

export function lembrarSessao(area: string): void {
  gravarArmazenado('sessao', area)
}

export function esquecerSessao(): void {
  gravarArmazenado('sessao', null)
}
