import { useEffect, useMemo, useRef, useState } from 'react'
import { useSearchParams } from 'react-router'

/** Mudanças seguidas (digitação) vão juntas para a URL depois desta pausa; a primeira vai na hora. */
const PAUSA_URL_MS = 250

function lerValores<T extends Record<string, string>>(busca: string, padroes: T): T {
  const atuais = new URLSearchParams(busca)
  return Object.fromEntries(Object.entries(padroes).map(([chave, padrao]) => [chave, atuais.get(chave) ?? padrao])) as T
}

/**
 * Filtros guardados na URL (?estado=...&pagina=2): recarregar, voltar e compartilhar mantêm a lista.
 *
 *   const [filtros, mudar, limpar] = useFiltrosUrl({ estado: '', mes: '', unidade: '', pagina: '1' })
 *   useDialogos(cid, { estado: filtros.estado || undefined, pagina: Number(filtros.pagina) })
 *   mudar({ estado: 'ENCERRADO_COM_ACORDO' })   // mudar qualquer filtro volta para a página 1
 *
 * Valores iguais ao padrão saem da URL. Os valores são sempre texto.
 *
 * Os valores devolvidos mudam na hora (o campo controlado não espera a navegação: digitar rápido não
 * perde letras); a URL segue logo depois, e a digitação vai para ela de uma vez, ao fim de uma pausa
 * curta. Se a URL mudar por fora (voltar, link), ela manda.
 */
export function useFiltrosUrl<T extends Record<string, string>>(
  padroes: T,
): [T, (mudancas: Partial<T>) => void, () => void] {
  const [parametros, setParametros] = useSearchParams()
  const texto = parametros.toString()
  const chavePadroes = JSON.stringify(padroes)

  const daUrl = useMemo(() => lerValores(texto, JSON.parse(chavePadroes) as T), [texto, chavePadroes])

  // O que a pessoa acabou de escolher e a URL ainda não mostra.
  const [pendente, setPendente] = useState<T | null>(null)
  const pendenteRef = useRef<T | null>(null)
  // Assinaturas (só as chaves deste filtro) do que foi escrito e do que a URL mostrava por último.
  const escritos = useRef(new Set<string>())
  const ultimaVista = useRef<string | null>(null)
  const espera = useRef<number | undefined>(undefined)
  const ultimaEscrita = useRef(0)

  const assinatura = (valores: T) => JSON.stringify(Object.keys(padroes).map((chave) => valores[chave]))

  const esquecerPendente = () => {
    if (espera.current !== undefined) window.clearTimeout(espera.current)
    espera.current = undefined
    pendenteRef.current = null
    escritos.current.clear()
    setPendente(null)
  }

  const escrever = () => {
    espera.current = undefined
    const valores = pendenteRef.current
    if (!valores) return
    // Parte da URL de agora (outros filtros da página continuam como estão) e troca só as chaves deste.
    const novo = new URLSearchParams(window.location.search)
    for (const [chave, padrao] of Object.entries(padroes)) {
      const valor = valores[chave]
      if (valor === undefined || valor === '' || valor === padrao) novo.delete(chave)
      else novo.set(chave, valor)
    }
    escritos.current.add(assinatura(valores))
    ultimaEscrita.current = Date.now()
    // Filtro, busca, ordem e aba mudam a lista na mesma página: o <ScrollRestoration> não volta ao topo
    // (quem precisa subir, como a troca de página dos Diálogos, rola por conta própria).
    setParametros(novo, { replace: true, preventScrollReset: true })
  }

  const agendar = () => {
    if (espera.current !== undefined) window.clearTimeout(espera.current)
    espera.current = undefined
    if (Date.now() - ultimaEscrita.current >= PAUSA_URL_MS) escrever()
    else espera.current = window.setTimeout(escrever, PAUSA_URL_MS)
  }

  // A URL mudou: confere se é a nossa escrita chegando ou uma mudança de fora.
  useEffect(() => {
    const vista = assinatura(daUrl)
    const anterior = ultimaVista.current
    ultimaVista.current = vista
    const atual = pendenteRef.current
    if (anterior === null || !atual) return
    if (vista === assinatura(atual)) {
      esquecerPendente() // a URL alcançou o que a pessoa escolheu
    } else if (vista !== anterior && !escritos.current.has(vista)) {
      esquecerPendente() // voltar, link ou outra tela mudou estes filtros: a URL manda
    } else if (vista === anterior && espera.current === undefined) {
      agendar() // outra navegação passou na frente da nossa escrita: manda de novo
    }
  }, [daUrl])

  useEffect(
    () => () => {
      if (espera.current !== undefined) window.clearTimeout(espera.current)
    },
    [],
  )

  const mudar = (mudancas: Partial<T>) => {
    const base = pendenteRef.current ?? lerValores(window.location.search, padroes)
    const novo: Record<string, string> = { ...base }
    for (const [chave, valor] of Object.entries(mudancas)) {
      novo[chave] = valor === undefined || valor === '' ? padroes[chave] : valor
    }
    if ('pagina' in padroes && !('pagina' in mudancas)) novo.pagina = padroes.pagina
    pendenteRef.current = novo as T
    setPendente(novo as T)
    agendar()
  }

  const limpar = () => {
    pendenteRef.current = { ...padroes }
    setPendente({ ...padroes })
    agendar()
  }

  return [pendente ?? daUrl, mudar, limpar]
}
