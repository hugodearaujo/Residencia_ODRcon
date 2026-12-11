// Motor das barras horizontais (Funil e BarrasCategoria): rótulo à esquerda e valor na
// ponta quando cabe; no estreito o rótulo sobe para cima da barra. Barras de até 18 px,
// ponta arredondada e base reta, uma dica por linha (hover, toque ou setas no foco).
// Com `trilho`, cada barra vira um medidor: corre num trilho claro do mesmo tom, do tamanho da
// escala (a mesma base para todas), e o valor fica numa coluna depois do trilho.

import { useRef, type CSSProperties, type KeyboardEvent, type ReactNode } from 'react'
import { Dica, useDica } from './Dica'
import { caberTexto, caminhoBarra, medirTexto, pxDeRem, useFontesProntas, useLargura } from './util'

export interface LinhaBarra {
  chave: string
  rotulo: string
  valor: number
  /** Cor da marca: var(--vz-…) */
  cor: string
  /** Texto do valor na ponta da barra (ex.: "38"). */
  textoValor: string
  /** Complemento em tinta secundária (ex.: " · 76%"). */
  complemento?: string
  dica: ReactNode
}

interface Props {
  linhas: LinhaBarra[]
  rotuloAcessivel: string
  /** Escala comum (ex.: o total, ou um mínimo para valores pequenos não virarem barra cheia). Padrão: o maior valor. */
  maximo?: number
  /** Medidor: cada barra num trilho do tamanho da escala, com o valor depois do trilho. */
  trilho?: boolean
}

const ESPESSURA = 18
/** Corpo do rótulo e do valor em rem (.vz-rotulo-barra e .vz-valor-barra): 13 px na raiz de 16 px. */
const CORPO = 0.8125

export function BarrasHorizontais({ linhas, rotuloAcessivel, maximo, trilho = false }: Props) {
  const [medir, largura] = useLargura<HTMLDivElement>()
  useFontesProntas()
  const dica = useDica<number>()
  const alvos = useRef<(SVGRectElement | null)[]>([])
  const W = largura > 0 ? largura : 480
  const n = linhas.length

  // O texto segue o tamanho de letra do navegador; linhas e recuos crescem junto.
  const corpo = pxDeRem(CORPO)
  const escala = corpo / 13
  const maiorRotulo = Math.max(0, ...linhas.map((l) => medirTexto(l.rotulo, corpo)))
  const maiorValor = Math.max(
    0,
    ...linhas.map((l) => medirTexto(l.textoValor, corpo, 600) + (l.complemento ? medirTexto(l.complemento, corpo) : 0)),
  )
  const largo = W >= 400 && maiorRotulo <= W * 0.4
  const xBarra = largo ? Math.ceil(maiorRotulo) + 16 : 0
  const espacoValor = Math.ceil(maiorValor) + 10
  const barraMax = Math.max(24, Math.min(560, W - xBarra - espacoValor))
  const passo = Math.round((largo ? 34 : 50) * Math.max(1, escala))
  const H = n * passo - (largo ? 8 : 6)
  const teto = Math.max(maximo ?? 0, ...linhas.map((l) => l.valor)) || 1
  const ativo = dica.atual?.dado ?? null

  const teclar = (e: KeyboardEvent<SVGSVGElement>) => {
    if (n === 0) return
    const atual = ativo ?? 0
    let proximo: number
    if (e.key === 'ArrowDown' || e.key === 'ArrowRight') proximo = Math.min(n - 1, atual + (ativo === null ? 0 : 1))
    else if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') proximo = Math.max(0, atual - 1)
    else if (e.key === 'Home') proximo = 0
    else if (e.key === 'End') proximo = n - 1
    else return
    e.preventDefault()
    const alvo = alvos.current[proximo]
    if (alvo) dica.mostrar(alvo, proximo, 'foco')
  }

  return (
    <div className="vz-grafico-area" ref={medir}>
      <svg
        viewBox={`0 0 ${W} ${Math.max(H, 1)}`}
        role="img"
        aria-label={rotuloAcessivel}
        tabIndex={0}
        onKeyDown={teclar}
        onFocus={(e) => {
          const alvo = alvos.current[0]
          if (alvo && e.currentTarget.matches(':focus-visible')) dica.mostrar(alvo, 0, 'foco')
        }}
        onBlur={() => dica.esconder()}
      >
        {linhas.map((linha, i) => {
          const topo = i * passo
          const yBarra = largo ? topo + (passo - 8 - ESPESSURA) / 2 : topo + 20 * escala
          const comprimento = linha.valor > 0 ? Math.max(2, (linha.valor / teto) * barraMax) : 0
          const yTexto = yBarra + ESPESSURA / 2
          return (
            <g key={linha.chave}>
              {ativo === i && (
                <rect
                  className="vz-faixa"
                  x={largo ? -6 : -6}
                  y={topo - 4}
                  width={W + 12}
                  height={passo - (largo ? 0 : 2)}
                  rx="4"
                />
              )}
              <text className="vz-rotulo-barra" x={0} y={largo ? yTexto : topo + 9 * escala} dy="0.35em">
                {largo ? linha.rotulo : caberTexto(linha.rotulo, W, corpo)}
              </text>
              {trilho && (
                <path
                  className="vz-trilho"
                  style={{ '--_cor': linha.cor } as CSSProperties}
                  d={caminhoBarra(xBarra, yBarra, barraMax, ESPESSURA, 'direita')}
                />
              )}
              {comprimento > 0 && (
                <path d={caminhoBarra(xBarra, yBarra, comprimento, ESPESSURA, 'direita')} fill={linha.cor} />
              )}
              <text className="vz-valor-barra" x={xBarra + (trilho ? barraMax : comprimento) + 6} y={yTexto} dy="0.35em">
                {linha.textoValor}
                {linha.complemento && <tspan className="vz-valor-secundario">{linha.complemento}</tspan>}
              </text>
              <rect
                ref={(el) => {
                  alvos.current[i] = el
                }}
                className="vz-alvo"
                x={-6}
                y={topo - 4}
                width={W + 12}
                height={passo}
                {...dica.gatilhos(i)}
              />
            </g>
          )
        })}
      </svg>
      <Dica {...dica.propsDica}>{ativo !== null && linhas[ativo]?.dica}</Dica>
    </div>
  )
}
