// Arte quieta dos painéis de login, desenhada para ficar sobre a placa azul:
// síndico → a fachada de um prédio; ODRCon → uma rua de prédios. Decorativa (aria-hidden).
// As luzes acendem em sequência curta quando a tela abre (sem movimento para quem prefere).

import type { CSSProperties } from 'react'
import type { Area } from '@/api/tipos'
import { cx } from '@/lib/cx'
import { useAcender } from './util'
import './viz.css'

export interface ArteLoginProps {
  area: Area
  /** A linha da rua atravessa a caixa inteira, passando das bordas do desenho (a caixa corta). */
  chao?: boolean
  className?: string
}

// Quanto a linha da rua passa do desenho para cada lado, em unidades do viewBox, quando `chao`.
const ALEM = 2000

// Padrão fixo de luzes (1 = acesa), para a arte ser sempre a mesma.
const LUZES_FACHADA = ['0110', '1011', '0100', '1101', '0010', '1110', '0101', '1001', '0111', '1100']

function atraso(i: number): CSSProperties {
  return { transitionDelay: `${(i * 37) % 520}ms` }
}

function ArteFachada({ acesa, chao }: { acesa: boolean; chao?: boolean }) {
  const andares = LUZES_FACHADA.length
  const x0 = 96
  const largura = 176
  const topo = 72
  const base = 392
  const janelaL = 28
  const janelaA = 18
  const vaoX = (largura - 24 - 4 * janelaL) / 3
  const passoY = (base - topo - 64) / andares
  let indice = 0
  return (
    <svg
      className="vz-arte"
      viewBox="0 0 360 400"
      preserveAspectRatio="xMidYMax meet"
      aria-hidden="true"
      focusable="false"
      overflow={chao ? 'visible' : undefined}
      data-acesa={acesa || undefined}
    >
      <rect className="vz-arte-fio" x="18" y="236" width="70" height="156" />
      {[0, 1, 2, 3, 4].map((l) =>
        [0, 1].map((c) => (
          <rect key={`v${l}-${c}`} className="vz-arte-fio" x={30 + c * 26} y={252 + l * 27} width="16" height="12" />
        )),
      )}
      <rect className="vz-arte-predio" x={x0} y={topo} width={largura} height={base - topo} rx="2" />
      <rect className="vz-arte-placa" x={x0 + largura / 2 - 34} y={topo + 14} width="68" height="16" rx="2" />
      <circle className="vz-arte-janela" cx={x0 + largura / 2 - 27} cy={topo + 22} r="1.5" />
      <circle className="vz-arte-janela" cx={x0 + largura / 2 + 27} cy={topo + 22} r="1.5" />
      {LUZES_FACHADA.map((linha, l) =>
        linha.split('').map((luz, c) => {
          const i = indice++
          return (
            <rect
              key={`${l}-${c}`}
              className="vz-arte-janela"
              data-luz={luz === '1' || undefined}
              style={atraso(i)}
              x={x0 + 12 + c * (janelaL + vaoX)}
              y={topo + 46 + l * passoY}
              width={janelaL}
              height={janelaA}
              rx="1.5"
            />
          )
        }),
      )}
      <rect className="vz-arte-fio" x={x0 + largura / 2 - 14} y={base - 26} width="28" height="26" />
      <rect className="vz-arte-fio" x="290" y="300" width="52" height="92" />
      <line className="vz-arte-chao" x1={chao ? -ALEM : 0} x2={chao ? 360 + ALEM : 360} y1={base + 1} y2={base + 1} />
    </svg>
  )
}

const RUA = [
  { x: 14, l: 52, a: 128, luzes: 0.35 },
  { x: 76, l: 64, a: 196, luzes: 0.7, bandeira: false },
  { x: 150, l: 48, a: 96, luzes: 0.15 },
  { x: 208, l: 72, a: 236, luzes: 0.55, bandeira: true },
  { x: 290, l: 56, a: 150, luzes: 0.8 },
  { x: 356, l: 50, a: 112, luzes: 0 },
  { x: 416, l: 60, a: 176, luzes: 0.45 },
]

function ArteRua({ acesa, chao: atravessa }: { acesa: boolean; chao?: boolean }) {
  const chao = 292
  let indice = 0
  return (
    <svg
      className="vz-arte"
      viewBox="0 0 490 300"
      preserveAspectRatio="xMidYMax meet"
      aria-hidden="true"
      focusable="false"
      overflow={atravessa ? 'visible' : undefined}
      data-acesa={acesa || undefined}
    >
      {RUA.map((p, k) => {
        const topo = chao - p.a
        const colunas = p.l >= 60 ? 4 : 3
        const margem = 8
        const vao = 4
        const w = (p.l - 2 * margem - (colunas - 1) * vao) / colunas
        const h = w * 0.72
        const linhas = Math.floor((p.a - 28) / (h + 6))
        const total = linhas * colunas
        const acesas = Math.round(p.luzes * total)
        return (
          <g key={k}>
            <rect className="vz-arte-predio" x={p.x} y={topo} width={p.l} height={p.a} rx="1.5" />
            {Array.from({ length: total }, (_, j) => {
              const i = indice++
              const l = Math.floor(j / colunas)
              const c = j % colunas
              const ligada = (j * 7 + k * 3) % total < acesas
              return (
                <rect
                  key={j}
                  className="vz-arte-janela"
                  data-luz={ligada || undefined}
                  style={atraso(i)}
                  x={p.x + margem + c * (w + vao)}
                  y={topo + 10 + l * (h + 6)}
                  width={w}
                  height={h}
                  rx="1"
                />
              )
            })}
            {p.bandeira && (
              <>
                <path className="vz-arte-chao" d={`M${p.x + p.l - 8},${topo}V${topo - 22}`} strokeWidth="1.5" />
                <path
                  className="vz-arte-bandeira"
                  d={`M${p.x + p.l - 7},${topo - 22}L${p.x + p.l + 6},${topo - 17.5}L${p.x + p.l - 7},${topo - 13}Z`}
                />
              </>
            )}
          </g>
        )
      })}
      <line className="vz-arte-chao" x1={atravessa ? -ALEM : 0} x2={atravessa ? 490 + ALEM : 490} y1={chao + 1} y2={chao + 1} />
    </svg>
  )
}

/** Arte decorativa do painel de login (área do síndico ou da ODRCon). */
export function ArteLogin({ area, chao, className }: ArteLoginProps) {
  const acesa = useAcender()
  return (
    <div className={cx('vz-arte-moldura', className)}>
      {area === 'sindico' ? <ArteFachada acesa={acesa} chao={chao} /> : <ArteRua acesa={acesa} chao={chao} />}
    </div>
  )
}
