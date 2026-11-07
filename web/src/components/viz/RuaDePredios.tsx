// Rua de prédios: a carteira da ODRCon (layout "Prédio"). Cada condomínio é um prédio na
// mesma linha de rua: altura pela raiz do número de unidades (com mínimo), janelas acesas na
// fração da adesão, bandeira quando há motivo de atenção. A ordem é a da lista recebida.
// Embaixo de cada prédio, o nome curto (sem "Condomínio Residencial") em até duas linhas,
// sem cortar palavra; o nome inteiro fica na dica e no rótulo acessível.

import { Fragment, useMemo, type CSSProperties } from 'react'
import type { CondominioLinha } from '@/api/tipos'
import { formatarNumero, formatarPercentual, nomeCurto, pluralizar } from '@/lib/formato'
import { cx } from '@/lib/cx'
import { Dica, useDica, type ControleDica } from './Dica'
import { limitar, medirTexto, pxDeRem, useAcender, useFontesProntas, useLargura } from './util'
import './viz.css'

export interface RuaDePrediosProps {
  condominios: CondominioLinha[]
  /** Clique, Enter ou Espaço num prédio (ex.: abrir o detalhe do condomínio). */
  aoSelecionar?: (id: string) => void
  className?: string
}

interface Geometria {
  larguraPredio: number
  alturaMaxima: number
  alturaMinima: number
  maiorCondominio: number
  alturaSvg: number
  larguraTexto: number
}

const MASTRO = 22
/** Corpo do nome do prédio em rem (o mesmo de .vz-predio-nome no viz.css). */
const CORPO_NOME = 0.8125

/**
 * Menor largura em que o nome cabe em duas linhas sem quebrar palavra: a melhor divisão
 * entre as palavras (a mesma que o text-wrap: balance escolhe).
 */
function larguraEmDuasLinhas(nome: string, tamanho: number): number {
  const palavras = nome.split(' ')
  if (palavras.length === 1) return medirTexto(nome, tamanho)
  let melhor = Infinity
  for (let i = 1; i < palavras.length; i++) {
    const linha1 = medirTexto(palavras.slice(0, i).join(' '), tamanho)
    const linha2 = medirTexto(palavras.slice(i).join(' '), tamanho)
    melhor = Math.min(melhor, Math.max(linha1, linha2))
  }
  return melhor
}

function calcularGeometria(lista: CondominioLinha[], largura: number): Geometria {
  const n = Math.max(1, lista.length)
  const medida = largura > 0 ? largura : 960
  const larguraPredio = limitar(Math.floor((medida - 12) / n) - 24, 46, 76)
  const alturaMaxima = medida < 640 ? 148 : 188
  return {
    larguraPredio,
    alturaMaxima,
    alturaMinima: 46,
    maiorCondominio: Math.max(1, ...lista.map((c) => c.unidades)),
    alturaSvg: alturaMaxima + MASTRO,
    larguraTexto: Math.max(larguraPredio + 10, 76),
  }
}

export function RuaDePredios({ condominios, aoSelecionar, className }: RuaDePrediosProps) {
  const [medir, largura] = useLargura<HTMLDivElement>()
  const dica = useDica<CondominioLinha>()
  const acesa = useAcender()
  const fontes = useFontesProntas()
  const geometria = useMemo(() => calcularGeometria(condominios, largura), [condominios, largura])
  // Largura do nome de cada prédio: a da rua ou, se o nome curto não couber em duas linhas
  // nela, a menor que caiba (remedida quando a Archivo termina de carregar).
  const nomes = useMemo(() => {
    void fontes
    const tamanho = pxDeRem(CORPO_NOME)
    return new Map(
      condominios.map((c) => {
        const curto = nomeCurto(c.nome)
        const largura = Math.max(geometria.larguraTexto, Math.ceil(larguraEmDuasLinhas(curto, tamanho)) + 2)
        return [c.id, { curto, largura }]
      }),
    )
  }, [condominios, geometria.larguraTexto, fontes])

  if (condominios.length === 0) {
    return <p className={cx('vz-vazio-texto', className)}>Nenhum condomínio na carteira ainda.</p>
  }

  const estilo = {
    '--rua-chao': `${geometria.alturaSvg}px`,
    '--predio-texto': `${geometria.larguraTexto}px`,
  } as CSSProperties

  return (
    <div className={cx('vz-rua-bloco', className)} data-acesa={acesa || undefined}>
      <div className="vz-rua" ref={medir}>
        <ul className="vz-rua-lista" style={estilo} aria-label="Condomínios da carteira">
          {condominios.map((c) => (
            <li key={c.id}>
              <PredioDaRua
                condominio={c}
                nome={nomes.get(c.id) ?? { curto: c.nome, largura: geometria.larguraTexto }}
                geometria={geometria}
                dica={dica}
                aoSelecionar={aoSelecionar}
              />
            </li>
          ))}
        </ul>
      </div>
      <LegendaRua />
      <Dica {...dica.propsDica}>{dica.atual && <ConteudoCondominio c={dica.atual.dado} />}</Dica>
    </div>
  )
}

/** Ordem pseudoaleatória estável por condomínio: as luzes acesas se espalham pela fachada. */
function embaralhar(id: string, total: number): number[] {
  const peso = (i: number) => {
    let h = 2166136261
    const texto = `${id}:${i}`
    for (let k = 0; k < texto.length; k++) {
      h ^= texto.charCodeAt(k)
      h = Math.imul(h, 16777619)
    }
    return h >>> 0
  }
  return Array.from({ length: total }, (_, i) => i).sort((a, b) => peso(a) - peso(b))
}

interface JanelaDesenho {
  x: number
  y: number
  w: number
  h: number
  acesa: boolean
}

function desenharJanelas(id: string, largura: number, altura: number, adesao: number | null) {
  const colunas = largura >= 62 ? 4 : 3
  const margem = Math.round(largura * 0.14)
  const vaoX = largura >= 62 ? 4 : 3
  const w = (largura - 2 * margem - (colunas - 1) * vaoX) / colunas
  const h = Math.max(4, w * 0.72)
  const vaoY = vaoX + 2
  const topoLivre = 10
  const baseLivre = 17
  const linhas = Math.max(1, Math.floor((altura - topoLivre - baseLivre + vaoY) / (h + vaoY)))
  const total = linhas * colunas
  let acesas = 0
  if (adesao !== null && adesao > 0) {
    acesas = Math.round(limitar(adesao, 0, 1) * total)
    // Nenhuma adesão some, e adesão incompleta nunca aparece como prédio todo aceso.
    acesas = adesao < 1 ? limitar(acesas, 1, total - 1) : total
  }
  const ligadas = new Set(embaralhar(id, total).slice(0, acesas))
  const janelas: JanelaDesenho[] = []
  for (let l = 0; l < linhas; l++) {
    for (let c = 0; c < colunas; c++) {
      janelas.push({
        x: margem + c * (w + vaoX),
        y: topoLivre + l * (h + vaoY),
        w,
        h,
        acesa: ligadas.has(l * colunas + c),
      })
    }
  }
  return { janelas, porta: { w: Math.min(12, w * 1.15), h: 11 } }
}

function pct(valor: number | null): string {
  return valor === null ? 'sem dados' : formatarPercentual(valor)
}

function rotuloCondominio(c: CondominioLinha): string {
  const partes = [
    pluralizar(c.unidades, 'unidade', 'unidades'),
    `adesão ${pct(c.adesao)}`,
    `${pluralizar(c.dialogos30d, 'diálogo', 'diálogos')} em 30 dias`,
    `acordo em 90 dias ${pct(c.taxaAcordo90d)}`,
    `${formatarNumero(c.aguardandoSindico)} aguardando o síndico`,
  ]
  const atencao = c.motivosAtencao.length > 0 ? `. Precisa de atenção: ${c.motivosAtencao.join('; ')}` : ''
  return `${c.nome}${c.demo ? ' (demonstração)' : ''}: ${partes.join(', ')}${atencao}`
}

function PredioDaRua({
  condominio: c,
  nome,
  geometria: g,
  dica,
  aoSelecionar,
}: {
  condominio: CondominioLinha
  nome: { curto: string; largura: number }
  geometria: Geometria
  dica: ControleDica<CondominioLinha>
  aoSelecionar: ((id: string) => void) | undefined
}) {
  const largura = g.larguraPredio
  const altura = Math.round(
    Math.max(g.alturaMinima, g.alturaMaxima * Math.sqrt(Math.max(0, c.unidades) / g.maiorCondominio)),
  )
  const topo = g.alturaSvg - altura
  const desenho = useMemo(() => desenharJanelas(c.id, largura, altura, c.adesao), [c.id, largura, altura, c.adesao])
  const atencao = c.motivosAtencao.length > 0
  const mastroX = largura - 7

  return (
    <button
      type="button"
      className="vz-predio"
      data-clicavel={aoSelecionar ? true : undefined}
      aria-label={rotuloCondominio(c)}
      onClick={aoSelecionar ? () => aoSelecionar(c.id) : undefined}
      {...dica.gatilhos(c)}
    >
      <svg
        width={largura}
        height={g.alturaSvg}
        viewBox={`0 0 ${largura} ${g.alturaSvg}`}
        aria-hidden="true"
        focusable="false"
      >
        <rect className="vz-predio-corpo" x="0" y={topo} width={largura} height={altura} rx="1.5" />
        <rect className="vz-predio-cornija" x="-2" y={topo} width={largura + 4} height="4" rx="1" />
        {desenho.janelas.map((j, i) => (
          <rect
            key={i}
            className="vz-predio-janela"
            data-acesa={j.acesa || undefined}
            x={j.x}
            y={topo + j.y}
            width={j.w}
            height={j.h}
            rx="1"
          />
        ))}
        <rect
          className="vz-predio-porta"
          x={(largura - desenho.porta.w) / 2}
          y={g.alturaSvg - desenho.porta.h}
          width={desenho.porta.w}
          height={desenho.porta.h}
        />
        {atencao && (
          <>
            <path className="vz-predio-mastro" d={`M${mastroX},${topo}V${topo - 19}`} />
            <path
              className="vz-predio-bandeira"
              d={`M${mastroX + 0.75},${topo - 19}L${mastroX + 12},${topo - 15}L${mastroX + 0.75},${topo - 11}Z`}
            />
          </>
        )}
      </svg>
      <span
        className="vz-predio-nome"
        style={nome.largura > g.larguraTexto ? ({ '--predio-texto': `${nome.largura}px` } as CSSProperties) : undefined}
      >
        {nome.curto}
      </span>
      <span className="vz-predio-adesao">
        {c.adesao === null ? 'sem unidades' : `${formatarPercentual(c.adesao)} de adesão`}
      </span>
    </button>
  )
}

function ConteudoCondominio({ c }: { c: CondominioLinha }) {
  const local = [c.cidade, c.uf].filter(Boolean).join(' – ')
  const linhas: [string, string][] = [
    ['Unidades', formatarNumero(c.unidades)],
    ['Adesão', formatarPercentual(c.adesao)],
    ['Diálogos em 30 dias', formatarNumero(c.dialogos30d)],
    ['Acordo em 90 dias', formatarPercentual(c.taxaAcordo90d)],
    ['Aguardando o síndico', formatarNumero(c.aguardandoSindico)],
  ]
  return (
    <>
      <p className="vz-dica-titulo">{c.nome}</p>
      {local && <p className="vz-dica-sub">{local}</p>}
      {c.demo && <span className="vz-dica-etiqueta">Demonstração</span>}
      <div className="vz-dica-tabela vz-sem-chave">
        {linhas.map(([rotulo, valor]) => (
          <Fragment key={rotulo}>
            <span className="vz-dica-rotulo">{rotulo}</span>
            <span className="vz-dica-valor">{valor}</span>
          </Fragment>
        ))}
      </div>
      {c.motivosAtencao.length > 0 && (
        <div className="vz-dica-atencao">
          <p className="vz-dica-destaque">Precisa de atenção</p>
          <ul>
            {c.motivosAtencao.map((m) => (
              <li key={m}>{m}</li>
            ))}
          </ul>
        </div>
      )}
    </>
  )
}

function LegendaRua() {
  return (
    <ul className="vz-legenda" aria-label="Legenda">
      <li>
        <span className="vz-amostra-clara" aria-hidden="true">
          <svg width="16" height="22" viewBox="0 0 16 22">
            <rect className="vz-predio-corpo" x="0" y="4" width="16" height="18" rx="1" />
            <rect className="vz-predio-cornija" x="-1" y="4" width="18" height="2.5" rx="0.5" />
            <rect className="vz-predio-janela" x="3" y="9" width="4" height="3" />
            <rect className="vz-predio-janela" x="9" y="9" width="4" height="3" />
            <rect className="vz-predio-janela" x="3" y="15" width="4" height="3" />
            <rect className="vz-predio-janela" x="9" y="15" width="4" height="3" />
          </svg>
        </span>
        <span>Altura: número de unidades</span>
      </li>
      <li>
        <span className="vz-amostra" aria-hidden="true">
          <span className="vz-janela" data-estado="acesa" />
        </span>
        <span>Janelas acesas: adesão</span>
      </li>
      <li>
        <span className="vz-amostra-clara" aria-hidden="true">
          <svg width="16" height="22" viewBox="0 0 16 22">
            <path className="vz-predio-mastro" d="M3,22V3" />
            <path className="vz-predio-bandeira" d="M3.75,3L15,7L3.75,11Z" />
          </svg>
        </span>
        <span>Bandeira: precisa de atenção</span>
      </li>
    </ul>
  )
}
