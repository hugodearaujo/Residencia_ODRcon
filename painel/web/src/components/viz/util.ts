// Utilitários das visualizações: medida do contêiner, "acender" na chegada dos dados,
// medida de texto para gráficos em SVG e rótulos de unidade.

import { useCallback, useEffect, useState, type RefCallback, type RefObject } from 'react'
import type { Area, UnidadePredio } from '@/api/tipos'
import { formatarNumero, pluralizar } from '@/lib/formato'

/** Largura do conteúdo do elemento, atualizada com ResizeObserver (0 antes da primeira medida). */
export function useLargura<T extends HTMLElement>(): [RefCallback<T>, number] {
  const [largura, setLargura] = useState(0)
  const ref = useCallback<RefCallback<T>>((el) => {
    if (!el) return
    const medir = (w: number) => setLargura((antes) => (Math.abs(antes - w) < 0.5 ? antes : w))
    medir(el.clientWidth)
    const observador = new ResizeObserver((entradas) => {
      const entrada = entradas[0]
      if (entrada) medir(entrada.contentRect.width)
    })
    observador.observe(el)
    return () => observador.disconnect()
  }, [])
  return [ref, largura]
}

/**
 * Falso no primeiro quadro e verdadeiro logo depois: as luzes nascem apagadas e acendem
 * com a transição de 200 ms do CSS (sem transição para quem prefere menos movimento).
 */
export function useAcender(): boolean {
  const [acesa, setAcesa] = useState(false)
  useEffect(() => {
    let segundo = 0
    const primeiro = requestAnimationFrame(() => {
      segundo = requestAnimationFrame(() => setAcesa(true))
    })
    return () => {
      cancelAnimationFrame(primeiro)
      cancelAnimationFrame(segundo)
    }
  }, [])
  return acesa
}

// ───────────── Molduras que rolam de lado (fachada, rua) ─────────────

/**
 * Marca na moldura de que lado ainda há o que ver: data-rolada (há mais à esquerda) e data-fim
 * (não há mais à direita). O viz.css usa as marcas para apagar o esfumado do lado vazio.
 */
export function marcarRolagem(el: HTMLElement): void {
  el.toggleAttribute('data-rolada', el.scrollLeft > 0.5)
  el.toggleAttribute('data-fim', el.scrollLeft + el.clientWidth >= el.scrollWidth - 1)
}

/**
 * Ref para a moldura e se o conteúdo dela passa da largura (rola de lado). Remede quando a
 * moldura ou o conteúdo mudam de tamanho (tela, letra, dados) e mantém as marcas de marcarRolagem.
 */
export function useRolagemLateral<T extends HTMLElement>(): [RefCallback<T>, boolean] {
  const [rola, setRola] = useState(false)
  const ref = useCallback<RefCallback<T>>((el) => {
    if (!el) return
    const medir = () => {
      setRola(el.scrollWidth > el.clientWidth + 1)
      marcarRolagem(el)
    }
    medir()
    const observador = new ResizeObserver(medir)
    observador.observe(el)
    if (el.firstElementChild) observador.observe(el.firstElementChild)
    return () => observador.disconnect()
  }, [])
  return [ref, rola]
}

/** Um ref só para vários (callbacks com limpeza e objetos). Memorize o resultado (useMemo). */
export function juntarRefs<T>(...refs: (RefCallback<T> | RefObject<T | null> | undefined)[]): RefCallback<T> {
  return (el) => {
    const limpezas: (() => void)[] = []
    for (const r of refs) {
      if (typeof r === 'function') {
        const limpar = r(el)
        if (typeof limpar === 'function') limpezas.push(limpar)
      } else if (r) r.current = el
    }
    return () => {
      for (const r of refs) if (r && typeof r !== 'function') r.current = null
      for (const limpar of limpezas) limpar()
    }
  }
}

/**
 * Com o foco num item de uma moldura que rola de lado: se ele ficou cortado, sob o esfumado ou
 * sob o que fica preso à esquerda (`inicio` e `fim`, em px), rola só o bastante para ele aparecer
 * inteiro. O Chrome centraliza o item escondido, mas não mexe no que está só em parte fora.
 */
export function mostrarFocado(moldura: HTMLElement, alvo: Element, inicio: number, fim: number): void {
  if (moldura.scrollWidth <= moldura.clientWidth + 1) return
  const caixa = moldura.getBoundingClientRect()
  const item = alvo.getBoundingClientRect()
  let delta = 0
  if (item.left < caixa.left + inicio) delta = item.left - caixa.left - inicio
  else if (item.right > caixa.right - fim) delta = Math.min(item.right - caixa.right + fim, item.left - caixa.left - inicio)
  if (Math.abs(delta) >= 1) moldura.scrollBy({ left: delta, behavior: comportamentoDeRolagem() })
}

/** "smooth", ou "auto" para quem pediu menos movimento ao sistema. */
export function comportamentoDeRolagem(): ScrollBehavior {
  return typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ? 'auto'
    : 'smooth'
}

/** Muda de valor quando as fontes da página terminam de carregar (para remedir textos). */
export function useFontesProntas(): boolean {
  const [prontas, setProntas] = useState(() => typeof document === 'undefined' || document.fonts?.status === 'loaded')
  useEffect(() => {
    if (prontas || typeof document === 'undefined' || !document.fonts) return
    let vivo = true
    document.fonts.ready.then(() => {
      if (vivo) setProntas(true)
    })
    return () => {
      vivo = false
    }
  }, [prontas])
  return prontas
}

/** Px de um tamanho em rem, seguindo o tamanho de letra que a pessoa escolheu no navegador. */
export function pxDeRem(rem: number): number {
  if (typeof document === 'undefined') return 16 * rem
  const raiz = parseFloat(getComputedStyle(document.documentElement).fontSize)
  return (Number.isFinite(raiz) && raiz > 0 ? raiz : 16) * rem
}

let contexto: CanvasRenderingContext2D | null | undefined

/** Largura aproximada de um texto em Archivo (px). Sem canvas, estima pela contagem de letras. */
export function medirTexto(texto: string, tamanho = 13, peso = 400): number {
  if (contexto === undefined) {
    contexto = typeof document === 'undefined' ? null : document.createElement('canvas').getContext('2d')
  }
  if (!contexto) return texto.length * tamanho * 0.56
  contexto.font = `${peso} ${tamanho}px "Archivo Variable", Archivo, system-ui, sans-serif`
  return contexto.measureText(texto).width
}

/** Corta o texto com reticências para caber em `largura` px. */
export function caberTexto(texto: string, largura: number, tamanho = 13, peso = 400): string {
  if (medirTexto(texto, tamanho, peso) <= largura) return texto
  let fim = texto.length
  while (fim > 1 && medirTexto(`${texto.slice(0, fim).trimEnd()}…`, tamanho, peso) > largura) fim--
  return `${texto.slice(0, fim).trimEnd()}…`
}

export function limitar(valor: number, minimo: number, maximo: number): number {
  return Math.min(maximo, Math.max(minimo, valor))
}

/** Teto "bonito" do eixo e o passo das marcas (passos 1, 2, 2,5 e 5 × 10ⁿ; no máximo `intervalos`). */
export function escalaBonita(maximo: number, intervalos = 5): { teto: number; passo: number } {
  if (!(maximo > 0)) return { teto: 4, passo: 1 }
  for (let potencia = 1; potencia < 1e12; potencia *= 10) {
    for (const m of [1, 2, 2.5, 5]) {
      const passo = m * potencia
      if (!Number.isInteger(passo)) continue
      const n = Math.ceil(maximo / passo)
      if (n <= intervalos) return { teto: n * passo, passo }
    }
  }
  return { teto: maximo, passo: maximo }
}

/** Caminho de uma barra com a ponta arredondada (4 px) e a base reta, em qualquer direção. */
export function caminhoBarra(
  x: number,
  y: number,
  largura: number,
  altura: number,
  ponta: 'cima' | 'direita',
  raio = 4,
): string {
  if (largura <= 0 || altura <= 0) return ''
  if (ponta === 'cima') {
    const r = Math.min(raio, largura / 2, altura)
    return `M${x},${y + altura}V${y + r}A${r},${r} 0 0 1 ${x + r},${y}H${x + largura - r}A${r},${r} 0 0 1 ${x + largura},${y + r}V${y + altura}Z`
  }
  const r = Math.min(raio, altura / 2, largura)
  return `M${x},${y}H${x + largura - r}A${r},${r} 0 0 1 ${x + largura},${y + r}V${y + altura - r}A${r},${r} 0 0 1 ${x + largura - r},${y + altura}H${x}Z`
}

// ───────────── Navegação por setas (grade com foco itinerante) ─────────────

export type Posicao = [linha: number, coluna: number]

const TECLAS_DA_GRADE = new Set(['ArrowRight', 'ArrowLeft', 'ArrowDown', 'ArrowUp', 'Home', 'End'])

export function teclaDeGrade(tecla: string): boolean {
  return TECLAS_DA_GRADE.has(tecla)
}

/**
 * Próxima célula existente a partir de `de`, como no padrão de grade da WAI-ARIA:
 * setas andam pulando buracos, Home/End vão ao começo/fim da linha (com Ctrl, da grade).
 */
export function moverNaGrade(
  existe: (linha: number, coluna: number) => boolean,
  linhas: number,
  colunas: number,
  [l, c]: Posicao,
  tecla: string,
  ctrl: boolean,
): Posicao | null {
  const buscar = (dl: number, dc: number): Posicao | null => {
    for (let i = l + dl, j = c + dc; i >= 0 && i < linhas && j >= 0 && j < colunas; i += dl, j += dc) {
      if (existe(i, j)) return [i, j]
    }
    return null
  }
  const naLinha = (i: number, doFim: boolean): Posicao | null => {
    for (let k = 0; k < colunas; k++) {
      const j = doFim ? colunas - 1 - k : k
      if (existe(i, j)) return [i, j]
    }
    return null
  }
  const naGrade = (doFim: boolean): Posicao | null => {
    for (let k = 0; k < linhas; k++) {
      const achou = naLinha(doFim ? linhas - 1 - k : k, doFim)
      if (achou) return achou
    }
    return null
  }
  switch (tecla) {
    case 'ArrowRight':
      return buscar(0, 1)
    case 'ArrowLeft':
      return buscar(0, -1)
    case 'ArrowDown':
      return buscar(1, 0)
    case 'ArrowUp':
      return buscar(-1, 0)
    case 'Home':
      return ctrl ? naGrade(false) : naLinha(l, false)
    case 'End':
      return ctrl ? naGrade(true) : naLinha(l, true)
    default:
      return null
  }
}

// ───────────── Unidades ─────────────

export type EstadoJanela = 'acesa' | 'apagada' | 'desativada'

export function estadoUnidade(u: UnidadePredio): EstadoJanela {
  if (!u.ativa) return 'desativada'
  return u.moradores > 0 ? 'acesa' : 'apagada'
}

/** "1203" → "Apto 1203" · "B-304" → "Apto B-304" · "casa 12" → "Casa 12" · "Loja 2" fica igual. */
export function rotuloUnidade(nome: string): string {
  const t = nome.trim()
  if (/^(apto?\.?|apartamento)\s*/i.test(t)) return t.replace(/^(apto?\.?|apartamento)\s*/i, 'Apto ')
  if (/^\d/.test(t) || /^[a-z0-9]{1,3}\s*[-/ ]\s*\d{3,4}$/i.test(t)) return `Apto ${t}`
  return t.charAt(0).toUpperCase() + t.slice(1)
}

/** Número da casa ou lote ("Casa 12" → "12"); sem número, o nome inteiro. */
export function numeroCasa(nome: string): string {
  const m = /(\d+)/.exec(nome)
  return m ? m[1] : nome
}

export function textoComVoce(area: Area): string {
  return area === 'sindico' ? 'caso aguardando você' : 'caso aguardando o síndico'
}

/** "2 casos aguardando você" (síndico) · "1 caso aguardando o síndico" (ODRCon). */
export function textoCasosComVoce(n: number, area: Area): string {
  return `${pluralizar(n, 'caso aguardando', 'casos aguardando')} ${area === 'sindico' ? 'você' : 'o síndico'}`
}

/** "Apto 1203: 2 moradores, em diálogo (1 em andamento)" */
export function rotuloAcessivelUnidade(u: UnidadePredio, area: Area): string {
  const partes: string[] = []
  if (!u.ativa) partes.push('unidade desativada')
  partes.push(u.moradores === 0 ? 'nenhum morador cadastrado' : pluralizar(u.moradores, 'morador', 'moradores'))
  if (u.dialogosAtivos > 0) partes.push(`em diálogo (${formatarNumero(u.dialogosAtivos)} em andamento)`)
  if (u.comVoce) partes.push(textoComVoce(area))
  return `${rotuloUnidade(u.nome)}: ${partes.join(', ')}`
}

export function textoMoradores(u: UnidadePredio): string {
  if (u.moradores === 0) return 'Nenhum morador cadastrado'
  const base = pluralizar(u.moradores, 'morador', 'moradores')
  return u.comWhatsapp > 0 ? `${base} · ${formatarNumero(u.comWhatsapp)} com WhatsApp` : base
}
