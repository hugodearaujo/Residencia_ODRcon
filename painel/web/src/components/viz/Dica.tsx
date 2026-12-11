// Dica: a caixinha que aparece no hover, no foco por teclado e no toque.
// Renderiza num portal com position: fixed, então escapa de molduras com rolagem.
// Some com Esc, fica aberta enquanto o ponteiro está sobre ela (WCAG 1.4.13) e
// no toque fecha no próximo toque fora do alvo.

import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type FocusEvent,
  type PointerEvent,
  type ReactNode,
} from 'react'
import { createPortal } from 'react-dom'
import './viz.css'

export type OrigemDica = 'ponteiro' | 'foco' | 'toque'

export interface DicaProps {
  /** Elemento ao qual a dica se prende (HTML ou SVG). `null` fecha. */
  ancora: Element | null
  children?: ReactNode
  id?: string
  aoEntrar?: () => void
  aoSair?: () => void
}

const MARGEM = 8
const DISTANCIA = 8

export function Dica({ ancora, children, id, aoEntrar, aoSair }: DicaProps) {
  const ref = useRef<HTMLDivElement>(null)
  const [posicao, setPosicao] = useState<{ x: number; y: number; lado: 'acima' | 'abaixo'; fora: boolean } | null>(null)

  useLayoutEffect(() => {
    if (!ancora) return
    let quadro = 0
    const posicionar = () => {
      const caixa = ref.current
      if (!caixa || !ancora.isConnected) return
      const alvo = ancora.getBoundingClientRect()
      const largura = caixa.offsetWidth
      const altura = caixa.offsetHeight
      const vw = document.documentElement.clientWidth
      const vh = document.documentElement.clientHeight
      let lado: 'acima' | 'abaixo' = 'acima'
      let y = alvo.top - DISTANCIA - altura
      if (y < MARGEM) {
        lado = 'abaixo'
        y = Math.min(alvo.bottom + DISTANCIA, Math.max(MARGEM, vh - MARGEM - altura))
      }
      const x = Math.max(MARGEM, Math.min(alvo.left + alvo.width / 2 - largura / 2, vw - MARGEM - largura))
      // Âncora fora da tela (a página rolou): a dica some em vez de ficar presa na borda.
      const fora = alvo.bottom < 0 || alvo.top > vh || alvo.right < 0 || alvo.left > vw
      setPosicao((p) => (p && p.x === x && p.y === y && p.lado === lado && p.fora === fora ? p : { x, y, lado, fora }))
    }
    posicionar()
    const agendar = () => {
      cancelAnimationFrame(quadro)
      quadro = requestAnimationFrame(posicionar)
    }
    window.addEventListener('scroll', agendar, true)
    window.addEventListener('resize', agendar)
    return () => {
      cancelAnimationFrame(quadro)
      window.removeEventListener('scroll', agendar, true)
      window.removeEventListener('resize', agendar)
    }
  }, [ancora, children])

  if (!ancora || typeof document === 'undefined') return null
  return createPortal(
    <div
      ref={ref}
      id={id}
      role="tooltip"
      className="vz-dica"
      data-lado={posicao?.lado}
      style={posicao && !posicao.fora ? { left: posicao.x, top: posicao.y } : { left: 0, top: 0, visibility: 'hidden' }}
      onPointerEnter={aoEntrar}
      onPointerLeave={aoSair}
    >
      {children}
    </div>,
    document.body,
  )
}

export interface EstadoDica<T> {
  ancora: Element
  dado: T
  origem: OrigemDica
}

export interface GatilhosDica {
  onPointerEnter: (e: PointerEvent<Element>) => void
  onPointerLeave: (e: PointerEvent<Element>) => void
  onFocus: (e: FocusEvent<Element>) => void
  onBlur: (e: FocusEvent<Element>) => void
}

export interface ControleDica<T> {
  /** Dica aberta agora (âncora, dado e de onde veio), ou null. */
  atual: EstadoDica<T> | null
  /** Eventos para espalhar no alvo: hover, foco por teclado e toque abrem a dica de `dado`. */
  gatilhos: (dado: T) => GatilhosDica
  mostrar: (ancora: Element, dado: T, origem?: OrigemDica) => void
  esconder: () => void
  /** Para espalhar em <Dica>: âncora atual e o "segura aberta" do ponteiro. */
  propsDica: Pick<DicaProps, 'ancora' | 'aoEntrar' | 'aoSair'>
}

// Uma dica por vez na página: abrir uma fecha a que estiver aberta em outra visualização.
let fecharAberta: (() => void) | null = null

/** Um controle de dica por visualização: guarda qual alvo está com a dica aberta. */
export function useDica<T>(): ControleDica<T> {
  const [atual, setAtual] = useState<EstadoDica<T> | null>(null)
  const atualRef = useRef<EstadoDica<T> | null>(null)
  const timer = useRef<number | undefined>(undefined)

  const cancelar = useCallback(() => {
    if (timer.current !== undefined) {
      window.clearTimeout(timer.current)
      timer.current = undefined
    }
  }, [])

  const definir = useCallback((estado: EstadoDica<T> | null) => {
    atualRef.current = estado
    setAtual(estado)
  }, [])

  const esconder = useCallback(() => {
    cancelar()
    if (fecharAberta === esconder) fecharAberta = null
    definir(null)
  }, [cancelar, definir])

  const mostrar = useCallback(
    (ancora: Element, dado: T, origem: OrigemDica = 'ponteiro') => {
      cancelar()
      if (fecharAberta && fecharAberta !== esconder) fecharAberta()
      fecharAberta = esconder
      definir({ ancora, dado, origem })
    },
    [cancelar, definir, esconder],
  )

  const esconderEmBreve = useCallback(() => {
    cancelar()
    timer.current = window.setTimeout(() => {
      timer.current = undefined
      esconder()
    }, 140)
  }, [cancelar, esconder])

  useEffect(() => {
    if (!atual) return
    const tecla = (e: KeyboardEvent) => {
      if (e.key === 'Escape') esconder()
    }
    const toque = (e: globalThis.PointerEvent) => {
      const aberta = atualRef.current
      if (!aberta || aberta.origem !== 'toque') return
      if (e.target instanceof Node && aberta.ancora.contains(e.target)) return
      esconder()
    }
    document.addEventListener('keydown', tecla)
    document.addEventListener('pointerdown', toque, true)
    return () => {
      document.removeEventListener('keydown', tecla)
      document.removeEventListener('pointerdown', toque, true)
    }
  }, [atual, esconder])

  useEffect(
    () => () => {
      cancelar()
      if (fecharAberta === esconder) fecharAberta = null
    },
    [cancelar, esconder],
  )

  const gatilhos = useCallback(
    (dado: T): GatilhosDica => ({
      onPointerEnter: (e) => mostrar(e.currentTarget, dado, e.pointerType === 'touch' ? 'toque' : 'ponteiro'),
      onPointerLeave: (e) => {
        if (e.pointerType === 'touch') return
        if (atualRef.current?.origem === 'foco') return
        esconderEmBreve()
      },
      onFocus: (e) => {
        if (e.currentTarget.matches(':focus-visible')) mostrar(e.currentTarget, dado, 'foco')
      },
      onBlur: (e) => {
        if (atualRef.current?.ancora === e.currentTarget) esconder()
      },
    }),
    [mostrar, esconder, esconderEmBreve],
  )

  return {
    atual,
    gatilhos,
    mostrar,
    esconder,
    propsDica: { ancora: atual?.ancora ?? null, aoEntrar: cancelar, aoSair: esconderEmBreve },
  }
}

export interface ComDicaProps {
  /** Conteúdo da dica. Complementa: o essencial precisa estar no rótulo do alvo. */
  dica: ReactNode
  children: ReactNode
  className?: string
}

/** Atalho para qualquer elemento: envolve o filho num <span> que abre a dica no hover/foco. */
export function ComDica({ dica, children, className }: ComDicaProps) {
  const controle = useDica<true>()
  const { onPointerEnter, onPointerLeave } = controle.gatilhos(true)
  return (
    <span
      className={className ? `vz-com-dica ${className}` : 'vz-com-dica'}
      onPointerEnter={onPointerEnter}
      onPointerLeave={onPointerLeave}
      onFocus={(e) => {
        if (e.target instanceof Element && e.target.matches(':focus-visible'))
          controle.mostrar(e.currentTarget, true, 'foco')
      }}
      onBlur={() => controle.esconder()}
    >
      {children}
      <Dica {...controle.propsDica}>{dica}</Dica>
    </span>
  )
}
