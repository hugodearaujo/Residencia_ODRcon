// Rua de prédios: a carteira da ODRCon (layout "Prédio"). Cada condomínio é um prédio na
// mesma linha de rua: altura pela raiz do número de unidades (com mínimo), janelas acesas na
// fração da adesão, bandeira quando há motivo de atenção. A ordem é a da lista recebida.
// Embaixo de cada prédio, o nome curto (sem "Condomínio Residencial") em até duas linhas,
// sem cortar palavra, com o frasco tracejado da demonstração colado à última palavra; o nome
// inteiro fica na dica e no rótulo acessível (que começa pelo que está escrito embaixo).
// A largura dos prédios conta com a dos nomes: a rua só rola quando nem com os prédios mais
// estreitos ela cabe, e aí a borda esfuma do lado em que há mais e a moldura recebe o foco
// (as setas rolam) com um nome que diz isso.
// Com `linkPara`, cada prédio é um link de verdade (abre em outra aba).

import { FlaskConical } from 'lucide-react'
import { Fragment, memo, useCallback, useLayoutEffect, useMemo, useRef, type CSSProperties, type ReactNode } from 'react'
import { Link } from 'react-router'
import type { CondominioLinha } from '@/api/tipos'
import { formatarNumero, formatarPercentual, nomeCurto, pluralizar } from '@/lib/formato'
import { cx } from '@/lib/cx'
import { Dica, useDica, type GatilhosDica } from './Dica'
import {
  juntarRefs,
  limitar,
  marcarRolagem,
  medirTexto,
  mostrarFocado,
  pxDeRem,
  useAcender,
  useFontesProntas,
  useLargura,
  useRolagemLateral,
} from './util'
import './viz.css'

export interface RuaDePrediosProps {
  condominios: CondominioLinha[]
  /**
   * Endereço do condomínio (ex.: `/odrcon/condominios/${id}`): cada prédio vira um link, que
   * abre com clique, Enter ou em outra aba. Tem precedência sobre `aoSelecionar`.
   */
  linkPara?: (id: string) => string
  /** Clique, Enter ou Espaço num prédio, quando não há `linkPara` (vira um botão). */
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
/** Corpo da linha da adesão em rem (.vz-predio-adesao), que não quebra. */
const CORPO_ADESAO = 0.75
/** Frasco da demonstração e o vão até a palavra, em px (.vz-marca-demo: 4 + 1 + 4 + 12 + 4 + 1). */
const MARCA_DEMO = 26
/** Folga lateral de cada prédio (.vz-predio: 7 px de cada lado) e da rua (.vz-rua-lista: 6 px). */
const FOLGA_PREDIO = 14
const FOLGA_RUA = 12
const LARGURA_MIN = 46
const LARGURA_MAX = 76
/** O texto embaixo do prédio nunca fica mais estreito que isto. */
const TEXTO_MIN = 76
/** O prédio focado fica a esta distância das bordas da rua que rola (o esfumado tem até 40 px). */
const FOCO_BORDA = 40

/**
 * Menor largura em que o nome cabe em duas linhas sem quebrar palavra: a melhor divisão
 * entre as palavras (a mesma que o text-wrap: balance escolhe). `extra` vai colado à última
 * palavra (o frasco da demonstração).
 */
function larguraEmDuasLinhas(nome: string, tamanho: number, extra = 0): number {
  const palavras = nome.split(' ')
  if (palavras.length === 1) return medirTexto(nome, tamanho) + extra
  let melhor = Infinity
  for (let i = 1; i < palavras.length; i++) {
    const linha1 = medirTexto(palavras.slice(0, i).join(' '), tamanho)
    const linha2 = medirTexto(palavras.slice(i).join(' '), tamanho) + extra
    melhor = Math.min(melhor, Math.max(linha1, linha2))
  }
  return melhor
}

/**
 * Largura dos prédios: a maior (até 76 px) em que a rua inteira cabe na moldura, contando o
 * texto embaixo de cada prédio, que pode pedir mais que o prédio (o nome em duas linhas sem
 * cortar palavra, a adesão numa linha). Se nem com 46 px ela cabe, a rua rola de lado.
 */
function calcularGeometria(
  lista: CondominioLinha[],
  largura: number,
  textos: Map<string, { minima: number }>,
): Geometria {
  const medida = largura > 0 ? largura : 960
  const alturaMaxima = medida < 640 ? 148 : 188
  const larguraDaRua = (predio: number) => {
    const texto = Math.max(predio + 10, TEXTO_MIN)
    return lista.reduce((soma, c) => soma + FOLGA_PREDIO + Math.max(texto, textos.get(c.id)?.minima ?? 0), FOLGA_RUA)
  }
  let larguraPredio = LARGURA_MIN
  for (let l = LARGURA_MAX; l > LARGURA_MIN; l--) {
    if (larguraDaRua(l) <= medida) {
      larguraPredio = l
      break
    }
  }
  return {
    larguraPredio,
    alturaMaxima,
    alturaMinima: 46,
    maiorCondominio: Math.max(1, ...lista.map((c) => c.unidades)),
    alturaSvg: alturaMaxima + MASTRO,
    larguraTexto: Math.max(larguraPredio + 10, TEXTO_MIN),
  }
}

export function RuaDePredios({ condominios, linkPara, aoSelecionar, className }: RuaDePrediosProps) {
  const [medir, largura] = useLargura<HTMLDivElement>()
  const [medirRolagem, rola] = useRolagemLateral<HTMLDivElement>()
  const refRua = useMemo(() => juntarRefs(medir, medirRolagem), [medir, medirRolagem])
  const dica = useDica<CondominioLinha>()
  const acesa = useAcender()
  const fontes = useFontesProntas()
  // O texto de cada prédio: o nome curto e a menor largura em que ele cabe em duas linhas (com o
  // frasco) e a adesão numa linha só, remedidos quando a Archivo termina de carregar.
  const textos = useMemo(() => {
    void fontes
    const nome = pxDeRem(CORPO_NOME)
    const adesao = pxDeRem(CORPO_ADESAO)
    return new Map(
      condominios.map((c) => {
        const curto = nomeCurto(c.nome)
        const minima = Math.max(
          Math.ceil(larguraEmDuasLinhas(curto, nome, c.demo ? MARCA_DEMO : 0)) + 2,
          Math.ceil(medirTexto(textoAdesao(c), adesao)) + 2,
        )
        return [c.id, { curto, minima }]
      }),
    )
  }, [condominios, fontes])
  const geometria = useMemo(() => calcularGeometria(condominios, largura, textos), [condominios, largura, textos])
  // Os prédios são memorizados (abrir a dica não redesenha a rua): recebem só valores estáveis.
  const { gatilhos } = dica
  const aoSelecionarRef = useRef(aoSelecionar)
  useLayoutEffect(() => {
    aoSelecionarRef.current = aoSelecionar
  })
  const selecionar = useCallback((id: string) => aoSelecionarRef.current?.(id), [])
  // Largura do texto de cada prédio: a da rua ou, se o texto não couber nela, a menor que caiba.
  const nomes = useMemo(
    () =>
      new Map(
        [...textos].map(([id, t]) => [id, { curto: t.curto, largura: Math.max(geometria.larguraTexto, t.minima) }]),
      ),
    [textos, geometria.larguraTexto],
  )

  if (condominios.length === 0) {
    return <p className={cx('vz-vazio-texto', className)}>Nenhum condomínio na carteira ainda.</p>
  }

  const estilo = {
    '--rua-chao': `${geometria.alturaSvg}px`,
    '--predio-texto': `${geometria.larguraTexto}px`,
  } as CSSProperties

  return (
    <div className={cx('vz-rua-bloco', className)} data-acesa={acesa || undefined}>
      {/* Mais larga que a moldura, a rua vira uma região com nome que recebe o foco (as setas rolam). */}
      <div
        className={cx('vz-rua', rola && 'scroll-fade-x')}
        ref={refRua}
        onScroll={(e) => marcarRolagem(e.currentTarget)}
        onFocus={(e) => {
          // O prédio focado aparece inteiro, fora do esfumado das bordas.
          const predio = e.target !== e.currentTarget ? e.target.closest('.vz-predio') : null
          if (predio) mostrarFocado(e.currentTarget, predio, FOCO_BORDA, FOCO_BORDA)
        }}
        {...(rola
          ? {
              role: 'region',
              tabIndex: 0,
              'aria-label': `Rua de prédios, ${pluralizar(condominios.length, 'condomínio', 'condomínios')}: role para o lado para ver todos`,
            }
          : {})}
      >
        <ul className="vz-rua-lista" style={estilo} aria-label="Condomínios da carteira">
          {condominios.map((c) => (
            <li key={c.id}>
              <PredioDaRua
                condominio={c}
                nome={nomes.get(c.id) ?? { curto: c.nome, largura: geometria.larguraTexto }}
                geometria={geometria}
                gatilhos={gatilhos}
                href={linkPara?.(c.id)}
                aoSelecionar={aoSelecionar ? selecionar : undefined}
              />
            </li>
          ))}
        </ul>
      </div>
      <LegendaRua demo={condominios.some((c) => c.demo)} />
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

/** A linha de baixo do prédio: "58% de adesão" (ou "sem unidades"). */
function textoAdesao(c: CondominioLinha): string {
  return c.adesao === null ? 'sem unidades' : `${formatarPercentual(c.adesao)} de adesão`
}

/**
 * Começa pelo que está escrito embaixo do prédio ("Costa Serena, 58% de adesão", WCAG 2.5.3)
 * e segue com o nome inteiro e os números da dica.
 */
function rotuloCondominio(c: CondominioLinha, curto: string): string {
  const partes = [
    pluralizar(c.unidades, 'unidade', 'unidades'),
    `${pluralizar(c.dialogos30d, 'diálogo', 'diálogos')} em 30 dias`,
    `acordo em 90 dias ${pct(c.taxaAcordo90d)}`,
    `${formatarNumero(c.aguardandoSindico)} aguardando o síndico`,
  ]
  const atencao = c.motivosAtencao.length > 0 ? `. Precisa de atenção: ${c.motivosAtencao.join('; ')}` : ''
  return `${curto}, ${textoAdesao(c)}. ${c.nome}${c.demo ? ' (demonstração)' : ''}: ${partes.join(', ')}${atencao}`
}

/** Frasco no fio tracejado: a etiqueta "demonstração" em versão de ícone (explicada na legenda). */
function MarcaDemo() {
  return (
    <span className="vz-marca-demo" aria-hidden="true">
      <FlaskConical size={12} strokeWidth={2} />
    </span>
  )
}

/** Nome curto com o frasco colado à última palavra: se o nome quebra, o frasco desce junto. */
function NomePredio({ curto, demo }: { curto: string; demo: boolean }) {
  if (!demo) return <>{curto}</>
  const corte = curto.lastIndexOf(' ') + 1
  return (
    <>
      {curto.slice(0, corte)}
      <span className="vz-nome-fim">
        {curto.slice(corte)}
        <MarcaDemo />
      </span>
    </>
  )
}

const PredioDaRua = memo(function PredioDaRua({
  condominio: c,
  nome,
  geometria: g,
  gatilhos,
  href,
  aoSelecionar,
}: {
  condominio: CondominioLinha
  nome: { curto: string; largura: number }
  geometria: Geometria
  gatilhos: (c: CondominioLinha) => GatilhosDica
  href: string | undefined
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

  const conteudo: ReactNode = (
    <>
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
        <NomePredio curto={nome.curto} demo={c.demo} />
      </span>
      <span className="vz-predio-adesao">{textoAdesao(c)}</span>
    </>
  )
  const comum = { className: 'vz-predio', 'aria-label': rotuloCondominio(c, nome.curto), ...gatilhos(c) }

  if (href !== undefined) {
    return (
      <Link to={href} data-clicavel {...comum}>
        {conteudo}
      </Link>
    )
  }
  if (aoSelecionar) {
    return (
      <button type="button" data-clicavel onClick={() => aoSelecionar(c.id)} {...comum}>
        {conteudo}
      </button>
    )
  }
  // Sem destino: um desenho com rótulo, focável só para a dica (nada de botão que não faz nada).
  return (
    <div role="img" tabIndex={0} {...comum}>
      {conteudo}
    </div>
  )
})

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
      {c.demo && (
        <span className="vz-dica-etiqueta">
          <FlaskConical size={12} strokeWidth={2} aria-hidden="true" />
          Demonstração
        </span>
      )}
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

function LegendaRua({ demo }: { demo: boolean }) {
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
      {demo && (
        <li>
          <span className="vz-amostra-clara" aria-hidden="true">
            <MarcaDemo />
          </span>
          <span>Frasco: condomínio de demonstração</span>
        </li>
      )}
    </ul>
  )
}
