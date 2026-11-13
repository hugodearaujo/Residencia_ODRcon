// Diálogos por mês. Em cada mês, duas colunas lado a lado: os abertos no mês e os
// encerrados no mês, empilhados em acordo (embaixo) e sem acordo (em cima). Uma escala só.
// Dica por mês com as três séries; setas no foco percorrem os meses; tabela oculta.
// O mês em curso (parcial) leva "em curso" no eixo, na dica, na tabela e no resumo falado.

import { Fragment, useRef, type CSSProperties, type KeyboardEvent } from 'react'
import type { PontoSerie } from '@/api/tipos'
import { formatarMesCurto, formatarMesExtenso, formatarNumero, formatarPercentual, pluralizar } from '@/lib/formato'
import { cx } from '@/lib/cx'
import { Dica, useDica } from './Dica'
import { TabelaDados } from './TabelaDados'
import { caminhoBarra, escalaBonita, limitar, medirTexto, pxDeRem, useFontesProntas, useLargura } from './util'
import './viz.css'

export interface SerieMensalProps {
  /** Meses em ordem ("AAAA-MM"), como em ResumoSindico.serie e VisaoGeral.serie. */
  serie: PontoSerie[]
  /** Nome do gráfico para o leitor de tela e a tabela. */
  titulo?: string
  /** Altura da área das colunas, em px (o eixo dos meses fica abaixo dela). */
  altura?: number
  className?: string
}

const SERIES = [
  { chave: 'abertos', rotulo: 'Abertos', cor: 'var(--vz-serie-1)' },
  { chave: 'acordos', rotulo: 'Acordos', cor: 'var(--vz-acordo)' },
  { chave: 'semAcordo', rotulo: 'Sem acordo', cor: 'var(--vz-sem-acordo)' },
] as const

const VAO = 2
/** Corpo do eixo em rem (.vz-eixo e .vz-eixo-ano no viz.css): 12 px na raiz de 16 px, nas duas linhas. */
const CORPO_EIXO = 0.75
const CORPO_ANO = 0.75

function maiuscula(texto: string): string {
  return texto.charAt(0).toUpperCase() + texto.slice(1)
}

export function SerieMensal({ serie, titulo = 'Diálogos por mês', altura = 176, className }: SerieMensalProps) {
  const [medir, largura] = useLargura<HTMLDivElement>()
  useFontesProntas()
  const dica = useDica<number>()
  const alvos = useRef<(SVGRectElement | null)[]>([])
  const n = serie.length

  if (n === 0) {
    return (
      <figure className={cx('vz-grafico', className)}>
        <p className="vz-grafico-vazio">Ainda não há meses com dados.</p>
      </figure>
    )
  }

  const W = largura > 0 ? largura : 560
  const maior = Math.max(0, ...serie.map((p) => Math.max(p.abertos, p.acordos + p.semAcordo)))
  const { teto, passo } = escalaBonita(Math.max(maior, 4))
  const marcas: number[] = []
  for (let v = 0; v <= teto; v += passo) marcas.push(v)

  // O texto do eixo segue o tamanho de letra do navegador; as medidas do eixo vão junto.
  const corpoEixo = pxDeRem(CORPO_EIXO)
  const escala = corpoEixo / 12
  const esquerda = Math.ceil(medirTexto(formatarNumero(teto), corpoEixo)) + 10
  const topo = 6
  const baixo = Math.round(40 * escala)
  const plotW = Math.max(40, W - esquerda - 2)
  const H = topo + altura + baixo
  const faixa = plotW / n
  const coluna = limitar(Math.floor(faixa * 0.27), 5, 24)
  const grupo = coluna * 2 + VAO
  const base = topo + altura
  const y = (v: number) => base - (v / teto) * altura
  const alturaDe = (v: number) => (v > 0 ? Math.max(2, (v / teto) * altura) : 0)
  // Um rótulo de mês a cada `pularRotulo` meses, contando do último: o salto sai da largura do
  // maior rótulo, para os meses nunca encostarem (letra grande numa coluna estreita).
  const maiorMes = Math.max(0, ...serie.map((p) => medirTexto(formatarMesCurto(p.mes), corpoEixo, 600)))
  const pularRotulo = Math.max(1, Math.ceil((maiorMes + 8 * escala) / faixa))
  const ativo = dica.atual?.dado ?? null

  // Segunda linha do eixo: o ano quando ele muda e, no mês em curso, "em curso" (sem passar da
  // borda). Da direita para a esquerda, a que encostaria na seguinte some (o ano continua na dica
  // e na tabela); a do mês em curso fica sempre.
  const corpoAno = pxDeRem(CORPO_ANO)
  const rotulos = serie.flatMap((p, i) => {
    if ((n - 1 - i) % pularRotulo !== 0) return []
    const centro = esquerda + (i + 0.5) * faixa
    const ano = p.mes.slice(0, 4)
    const anterior = i - pularRotulo >= 0 ? serie[i - pularRotulo].mes.slice(0, 4) : null
    const mostrarAno = anterior !== ano
    const linha2: string | null = p.parcial ? (mostrarAno ? `${ano} · em curso` : 'em curso') : mostrarAno ? ano : null
    const meia = linha2 ? medirTexto(linha2, corpoAno) / 2 : 0
    return [{ p, i, centro, linha2, meia, x2: limitar(centro, esquerda + meia, W - meia) }]
  })
  let livreAte = Infinity
  for (let k = rotulos.length - 1; k >= 0; k--) {
    const r = rotulos[k]
    if (!r.linha2) continue
    if (r.x2 + r.meia + 6 * escala > livreAte) r.linha2 = null
    else livreAte = r.x2 - r.meia
  }

  const ultimo = serie[n - 1]
  const periodo =
    n === 1
      ? `em ${formatarMesExtenso(ultimo.mes)}`
      : `de ${formatarMesExtenso(serie[0].mes)} a ${formatarMesExtenso(ultimo.mes)}`
  const resumo = `${titulo}, ${periodo}. Em ${formatarMesExtenso(ultimo.mes)}${
    ultimo.parcial ? ' (em curso, até agora)' : ''
  }: ${pluralizar(
    ultimo.abertos,
    'aberto',
    'abertos',
  )}, ${pluralizar(ultimo.acordos, 'acordo', 'acordos')} e ${formatarNumero(ultimo.semAcordo)} sem acordo.`

  const mostrar = (i: number) => {
    const alvo = alvos.current[i]
    if (alvo) dica.mostrar(alvo, i, 'foco')
  }

  const teclar = (e: KeyboardEvent<SVGSVGElement>) => {
    const atual = ativo ?? n - 1
    let proximo: number
    if (e.key === 'ArrowRight') proximo = Math.min(n - 1, atual + 1)
    else if (e.key === 'ArrowLeft') proximo = Math.max(0, atual - 1)
    else if (e.key === 'Home') proximo = 0
    else if (e.key === 'End') proximo = n - 1
    else return
    e.preventDefault()
    mostrar(proximo)
  }

  return (
    <figure className={cx('vz-grafico', className)}>
      <ul className="vz-grafico-legenda">
        {SERIES.map((s) => (
          <li key={s.chave}>
            <i className="vz-grafico-amostra" style={{ '--_cor': s.cor } as CSSProperties} aria-hidden="true" />
            {s.rotulo}
          </li>
        ))}
      </ul>
      <div className="vz-grafico-area" ref={medir}>
        <svg
          viewBox={`0 0 ${W} ${H}`}
          role="img"
          aria-label={resumo}
          tabIndex={0}
          onKeyDown={teclar}
          onFocus={(e) => {
            if (e.currentTarget.matches(':focus-visible')) mostrar(n - 1)
          }}
          onBlur={() => dica.esconder()}
        >
          {marcas.map((v) => (
            <g key={v}>
              {v > 0 && (
                <line
                  className="vz-grade"
                  x1={esquerda}
                  x2={W}
                  y1={Math.round(y(v)) + 0.5}
                  y2={Math.round(y(v)) + 0.5}
                />
              )}
              <text className="vz-eixo" x={esquerda - 8} y={y(v)} dy="0.35em" textAnchor="end">
                {formatarNumero(v)}
              </text>
            </g>
          ))}

          {ativo !== null && (
            <rect
              className="vz-faixa"
              x={esquerda + ativo * faixa + 1}
              y={topo}
              width={faixa - 2}
              height={altura}
              rx="4"
            />
          )}

          {serie.map((p, i) => {
            const x = esquerda + i * faixa + (faixa - grupo) / 2
            const xEnc = x + coluna + VAO
            const hAbertos = alturaDe(p.abertos)
            const hAcordo = alturaDe(p.acordos)
            const hSem = alturaDe(p.semAcordo)
            const vao = hAcordo > 0 && hSem > 0 ? VAO : 0
            return (
              <g key={p.mes}>
                {hAbertos > 0 && (
                  <path d={caminhoBarra(x, base - hAbertos, coluna, hAbertos, 'cima')} fill={SERIES[0].cor} />
                )}
                {hAcordo > 0 &&
                  (hSem > 0 ? (
                    <rect x={xEnc} y={base - hAcordo} width={coluna} height={hAcordo} fill={SERIES[1].cor} />
                  ) : (
                    <path d={caminhoBarra(xEnc, base - hAcordo, coluna, hAcordo, 'cima')} fill={SERIES[1].cor} />
                  ))}
                {hSem > 0 && (
                  <path
                    d={caminhoBarra(xEnc, base - hAcordo - hSem, coluna, Math.max(1, hSem - vao), 'cima')}
                    fill={SERIES[2].cor}
                  />
                )}
              </g>
            )
          })}

          <line className="vz-base" x1={esquerda} x2={W} y1={base + 0.5} y2={base + 0.5} />

          {rotulos.map(({ p, i, centro, linha2, x2 }) => {
            return (
              <Fragment key={p.mes}>
                <text
                  className={cx('vz-eixo', i === n - 1 && 'vz-eixo-forte')}
                  x={centro}
                  y={base + 17 * escala}
                  textAnchor="middle"
                >
                  {formatarMesCurto(p.mes)}
                </text>
                {linha2 && (
                  <text className="vz-eixo-ano" x={x2} y={base + 32 * escala} textAnchor="middle">
                    {linha2}
                  </text>
                )}
              </Fragment>
            )
          })}

          {serie.map((p, i) => (
            <rect
              key={p.mes}
              ref={(el) => {
                alvos.current[i] = el
              }}
              className="vz-alvo"
              x={esquerda + i * faixa}
              y={topo}
              width={faixa}
              height={altura + baixo}
              {...dica.gatilhos(i)}
            />
          ))}
        </svg>
      </div>
      <figcaption className="vz-grafico-nota">
        Em cada mês: diálogos abertos (coluna da esquerda) e encerrados, com e sem acordo (coluna da direita).
      </figcaption>
      <TabelaDados
        legenda={titulo}
        colunas={['Mês', 'Abertos', 'Acordos', 'Sem acordo']}
        linhas={serie.map((p) => [
          `${maiuscula(formatarMesExtenso(p.mes))}${p.parcial ? ' (em curso)' : ''}`,
          formatarNumero(p.abertos),
          formatarNumero(p.acordos),
          formatarNumero(p.semAcordo),
        ])}
      />
      <Dica {...dica.propsDica}>{ativo !== null && serie[ativo] && <ConteudoMes ponto={serie[ativo]} />}</Dica>
    </figure>
  )
}

function ConteudoMes({ ponto }: { ponto: PontoSerie }) {
  const encerrados = ponto.acordos + ponto.semAcordo
  return (
    <>
      <p className="vz-dica-titulo">
        {maiuscula(formatarMesExtenso(ponto.mes))}
        {ponto.parcial && ' (em curso)'}
      </p>
      <div className="vz-dica-tabela">
        {SERIES.map((s) => (
          <Fragment key={s.chave}>
            <i className="vz-dica-chave" style={{ '--_cor': s.cor } as CSSProperties} aria-hidden="true" />
            <span className="vz-dica-rotulo">{s.rotulo}</span>
            <span className="vz-dica-valor">{formatarNumero(ponto[s.chave])}</span>
          </Fragment>
        ))}
      </div>
      {(ponto.parcial || encerrados > 0) && (
        <div className="vz-dica-nota">
          {ponto.parcial && <p>Contado até agora.</p>}
          {encerrados > 0 && <p>Acordo em {formatarPercentual(ponto.acordos / encerrados)} dos encerrados no mês</p>}
        </div>
      )}
    </>
  )
}
