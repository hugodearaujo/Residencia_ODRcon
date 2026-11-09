// Memória da visão geral, por condomínio, para nada pular quando os dados chegam: a altura que
// "Com você agora" e o prédio tiveram na última visita neste mesmo jeito de tela (largura da
// janela, toque, tamanho da letra e versão do painel) e o contorno do prédio. Só medidas e
// contagens, nunca dados de morador ou de diálogo. Sem armazenamento, vale a primeira visita.

import { useCallback, useMemo, useSyncExternalStore, type RefCallback } from 'react'
import type { Predio } from '@/api/tipos'
import { gravarArmazenado, lerArmazenado } from '@/lib/armazenamento'
import { VERSAO } from '@/lib/versao'

/** Contorno do prédio: o tipo (título e legenda) e quantos finais tem cada torre. */
export interface FormaPredio {
  tipo: Predio['tipo']
  torres: number[]
}

interface Medidas {
  /** Altura do bloco "Com você agora" e quantas linhas ele mostrava. */
  comVoce?: { altura: number; linhas: number }
  /** Altura da fachada (torres, lotes, lista e legenda). */
  predio?: number
}

interface Guardado {
  forma?: FormaPredio
  /** Medidas por jeito de tela; ficam só as três mais recentes. */
  telas?: Record<string, Medidas>
}

export interface Lembranca {
  forma?: FormaPredio
  comVoce?: { altura: number; linhas: number }
  predio?: number
}

const MAX_TELAS = 3
const chave = (cid: string) => `sindico:visao:${cid}`

/** O que muda a altura dos blocos: largura da janela, toque, tamanho da letra e a versão. */
function jeitoDaTela(): string {
  const letra = parseFloat(getComputedStyle(document.documentElement).fontSize) || 16
  const toque = window.matchMedia('(pointer: coarse)').matches ? 't' : 'p'
  return `${VERSAO}|${window.innerWidth}|${toque}|${letra}`
}

function ler(cid: string): Guardado {
  try {
    const bruto = lerArmazenado(chave(cid))
    const valor: unknown = bruto ? JSON.parse(bruto) : null
    return valor && typeof valor === 'object' ? (valor as Guardado) : {}
  } catch {
    return {}
  }
}

function gravar(cid: string, mudar: (g: Guardado) => Guardado) {
  gravarArmazenado(chave(cid), JSON.stringify(mudar(ler(cid))))
}

function gravarMedidas(cid: string, mudar: (m: Medidas) => Medidas) {
  const tela = jeitoDaTela()
  gravar(cid, (g) => {
    const telas = { ...g.telas }
    const atual = mudar(telas[tela] ?? {})
    delete telas[tela]
    // a tela de agora vai para o fim (a mais recente) e as mais antigas saem
    const ordem = [...Object.entries(telas), [tela, atual] as const].slice(-MAX_TELAS)
    return { ...g, telas: Object.fromEntries(ordem) }
  })
}

/** Observa a altura de um elemento enquanto ele estiver na tela. */
function observarAltura(el: HTMLElement, aoMedir: (altura: number) => void) {
  let anterior = -1
  const medir = (altura: number) => {
    const arredondada = Math.round(altura)
    if (arredondada > 0 && arredondada !== anterior) {
      anterior = arredondada
      aoMedir(arredondada)
    }
  }
  const observador = new ResizeObserver((entradas) => {
    const caixa = entradas[0]?.borderBoxSize?.[0]
    medir(caixa ? caixa.blockSize : el.getBoundingClientRect().height)
  })
  observador.observe(el)
  return () => observador.disconnect()
}

/**
 * Lê o que ficou da última visita a este condomínio (neste jeito de tela) e devolve os
 * medidores para guardar a desta: ligue `medirComVoce` e `medirPredio` só no conteúdo de
 * verdade, nunca no esqueleto.
 */
export function useLembrancaVisao(cid: string) {
  const lembrada = useMemo<Lembranca>(() => {
    const g = ler(cid)
    const medidas = g.telas?.[jeitoDaTela()]
    return { forma: g.forma, comVoce: medidas?.comVoce, predio: medidas?.predio }
  }, [cid])

  const medirComVoce = useCallback(
    (linhas: number): RefCallback<HTMLElement> =>
      (el) => {
        if (!el) return
        return observarAltura(el, (altura) => gravarMedidas(cid, (m) => ({ ...m, comVoce: { altura, linhas } })))
      },
    [cid],
  )

  const medirPredio = useCallback<RefCallback<HTMLElement>>(
    (el) => {
      if (!el) return
      return observarAltura(el, (altura) => gravarMedidas(cid, (m) => ({ ...m, predio: altura })))
    },
    [cid],
  )

  const lembrarForma = useCallback(
    (predio: Predio) => {
      const torres = predio.blocos.filter((b) => b.andares.length > 0 && b.finais.length > 0).map((b) => b.finais.length)
      gravar(cid, (g) => ({ ...g, forma: { tipo: predio.tipo, torres } }))
    },
    [cid],
  )

  return { lembrada, medirComVoce, medirPredio, lembrarForma }
}

/** Verdadeiro enquanto a consulta de mídia vale (reage a girar o celular, redimensionar). */
export function useMidia(consulta: string): boolean {
  return useSyncExternalStore(
    (avisar) => {
      const m = window.matchMedia(consulta)
      m.addEventListener('change', avisar)
      return () => m.removeEventListener('change', avisar)
    },
    () => window.matchMedia(consulta).matches,
    () => false,
  )
}
