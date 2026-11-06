// Fachada: o prédio do síndico, unidade por unidade (layout "Prédio").
// Torres viram fachadas azul-placa com uma janela por unidade; casas viram uma planta de
// lotes; o resto vai para uma lista curta. Janela acesa = unidade com morador cadastrado.
// Marcas que não dependem de cor: anel (diálogo em andamento) e canto recortado com aro
// (caso com o síndico); tijolos = unidade desativada; hachura = não existe unidade ali.

import {
  Fragment,
  useId,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
  type ReactNode,
} from 'react'
import type { Area, BlocoPredio, Predio, UnidadePredio } from '@/api/tipos'
import { formatarNumero, pluralizar } from '@/lib/formato'
import { cx } from '@/lib/cx'
import { Dica, useDica, type ControleDica } from './Dica'
import {
  estadoUnidade,
  limitar,
  moverNaGrade,
  numeroCasa,
  rotuloAcessivelUnidade,
  rotuloUnidade,
  teclaDeGrade,
  useAcender,
  useLargura,
  type EstadoJanela,
  type Posicao,
} from './util'
import './viz.css'

export interface FachadaProps {
  predio: Predio
  /** Clique, Enter ou Espaço numa unidade. Sem ele, as unidades só mostram a dica. */
  aoSelecionarUnidade?: (u: UnidadePredio) => void
  /** `nome` da unidade selecionada: as outras luzes baixam e ela ganha a marca de seleção. */
  unidadeSelecionada?: string
  /** Janelas menores e fachada mais baixa (topo do detalhe do condomínio, coluna estreita). */
  compacta?: boolean
  /** Quem olha. Na ODRCon "Com você" vira "Aguardando o síndico". */
  area?: Area
  className?: string
}

interface Contexto {
  dica: ControleDica<UnidadePredio>
  area: Area
  selecionada: string | undefined
  aoSelecionar: ((u: UnidadePredio) => void) | undefined
}

export function Fachada({
  predio,
  aoSelecionarUnidade,
  unidadeSelecionada,
  compacta = false,
  area = 'sindico',
  className,
}: FachadaProps) {
  const dica = useDica<UnidadePredio>()
  const acesa = useAcender()
  const nomes = useMemo(() => nomesDasUnidades(predio), [predio])
  const temSelecao = unidadeSelecionada !== undefined && nomes.has(unidadeSelecionada)
  const contexto: Contexto = { dica, area, selecionada: unidadeSelecionada, aoSelecionar: aoSelecionarUnidade }

  const temTorres = predio.blocos.some((b) => b.andares.length > 0 && b.finais.length > 0)
  const temCasas = predio.casas.length > 0
  const vazio = !temTorres && !temCasas && predio.outras.length === 0
  const titulos = temTorres && temCasas

  return (
    <div
      className={cx('vz-fachada', className)}
      data-compacta={compacta || undefined}
      data-acesa={acesa || undefined}
      data-com-selecao={temSelecao || undefined}
      data-selecionavel={aoSelecionarUnidade ? true : undefined}
    >
      {temTorres && (
        <div>
          {titulos && <p className="vz-secao-titulo">Torres</p>}
          <Torres blocos={predio.blocos} compacta={compacta} contexto={contexto} />
        </div>
      )}
      {temCasas && (
        <div>
          {titulos && <p className="vz-secao-titulo">Casas</p>}
          <Lotes casas={predio.casas} compacta={compacta} contexto={contexto} />
        </div>
      )}
      {predio.outras.length > 0 && <Outras outras={predio.outras} contexto={contexto} />}
      {vazio ? (
        <p className="vz-vazio-texto">Nenhuma unidade cadastrada neste condomínio.</p>
      ) : (
        <LegendaFachada predio={predio} area={area} amostra={temTorres || !temCasas ? 'janela' : 'casa'} />
      )}
      <Dica {...dica.propsDica}>{dica.atual && <ConteudoUnidade u={dica.atual.dado} area={area} />}</Dica>
    </div>
  )
}

// ───────────── Torres ─────────────

/**
 * Medidas em variáveis CSS: a largura da janela sai de 100cqi da moldura (container query),
 * entre 22 px (celular, mínimo de toque) e 44 px, e também é limitada pela altura total
 * para uma torre alta não engolir a página. Abaixo de 22 px a moldura rola na horizontal.
 */
function medidasTorres(blocos: BlocoPredio[], compacta: boolean): CSSProperties {
  const rotulo = compacta ? 22 : 28
  const recuo = compacta ? 6 : 10
  const entreBlocos = compacta ? 10 : 18
  const margem = 6
  const b = blocos.length
  const colunas = Math.max(
    1,
    blocos.reduce((s, bl) => s + bl.finais.length, 0),
  )
  const andares = Math.max(1, ...blocos.map((bl) => bl.andares.length))
  const fixo = b * (rotulo + recuo) + 2 * colunas + (b - 1) * entreBlocos + 2 * margem
  const alturaMaxima = compacta ? 330 : 500
  const porAltura = Math.max(22, (alturaMaxima / andares - 2) / 1.08)
  return {
    '--fa-f': `${fixo}px`,
    '--fa-k': String(1.3 * colunas),
    '--fa-h': `${porAltura.toFixed(2)}px`,
    '--fa-max': compacta ? '30px' : '44px',
    '--fa-r': `${rotulo}px`,
    '--fa-p': `${recuo}px`,
    '--fa-g': `${entreBlocos}px`,
    '--fa-m': `${margem}px`,
  } as CSSProperties
}

function Torres({ blocos, compacta, contexto }: { blocos: BlocoPredio[]; compacta: boolean; contexto: Contexto }) {
  const estilo = useMemo(() => medidasTorres(blocos, compacta), [blocos, compacta])
  return (
    <div
      className="vz-fachada-moldura"
      onScroll={(e) => e.currentTarget.toggleAttribute('data-rolada', e.currentTarget.scrollLeft > 0)}
    >
      <div className="vz-fachada-rua" style={estilo}>
        {blocos.map((bloco, i) =>
          bloco.andares.length > 0 && bloco.finais.length > 0 ? (
            <Bloco key={bloco.nome ?? `bloco-${i}`} bloco={bloco} contexto={contexto} />
          ) : null,
        )}
      </div>
    </div>
  )
}

function posicaoInicial(bloco: BlocoPredio, selecionada: string | undefined): Posicao | null {
  let primeira: Posicao | null = null
  for (let l = 0; l < bloco.andares.length; l++) {
    for (let c = 0; c < bloco.finais.length; c++) {
      const u = bloco.andares[l].unidades[c]
      if (!u) continue
      if (u.nome === selecionada) return [l, c]
      primeira ??= [l, c]
    }
  }
  return primeira
}

function rotuloAndar(numero: number): { curto: string; longo: string } {
  if (numero === 0) return { curto: 'T', longo: 'Térreo' }
  if (numero < 0) return { curto: `S${-numero}`, longo: `${-numero}º subsolo` }
  return { curto: String(numero), longo: `${numero}º andar` }
}

function Bloco({ bloco, contexto }: { bloco: BlocoPredio; contexto: Contexto }) {
  const gradeRef = useRef<HTMLDivElement>(null)
  const [ativo, setAtivo] = useState<Posicao | null>(null)
  const linhas = bloco.andares.length
  const colunas = bloco.finais.length
  const unidade = (l: number, c: number) => bloco.andares[l]?.unidades[c] ?? null
  const inicial = useMemo(() => posicaoInicial(bloco, contexto.selecionada), [bloco, contexto.selecionada])
  const foco = ativo && unidade(ativo[0], ativo[1]) ? ativo : inicial
  const nome = bloco.nome ? `Bloco ${bloco.nome}` : null

  const aoTeclar = (e: KeyboardEvent<HTMLDivElement>) => {
    if (!foco || !teclaDeGrade(e.key)) return
    e.preventDefault()
    const destino = moverNaGrade((l, c) => unidade(l, c) !== null, linhas, colunas, foco, e.key, e.ctrlKey || e.metaKey)
    if (!destino) return
    setAtivo(destino)
    gradeRef.current?.querySelector<HTMLElement>(`[data-pos="${destino[0]}-${destino[1]}"]`)?.focus()
  }

  return (
    <div className="vz-bloco">
      <div className="vz-bloco-topo">{nome && <span className="vz-placa-bloco">{nome}</span>}</div>
      <div
        ref={gradeRef}
        role="grid"
        aria-label={`${nome ?? 'Fachada'}: ${pluralizar(linhas, 'andar', 'andares')}, ${pluralizar(colunas, 'unidade', 'unidades')} por andar. Use as setas para andar entre as unidades.`}
        className="vz-bloco-grade"
        onKeyDown={aoTeclar}
      >
        {bloco.andares.map((andar, l) => {
          const rotulo = rotuloAndar(andar.numero)
          return (
            <div role="row" className="vz-andar" key={`${andar.numero}-${l}`}>
              <div role="rowheader" className="vz-andar-num">
                <span aria-hidden="true">{rotulo.curto}</span>
                <span className="vz-oculto">{rotulo.longo}</span>
              </div>
              {bloco.finais.map((final, c) => {
                const u = andar.unidades[c] ?? null
                return (
                  <div role="gridcell" className="vz-celula" key={`${final}-${c}`}>
                    {u ? (
                      <Janela
                        u={u}
                        pos={[l, c]}
                        focavel={foco !== null && foco[0] === l && foco[1] === c}
                        contexto={contexto}
                        aoFocar={() => setAtivo([l, c])}
                      />
                    ) : (
                      <span className="vz-sem-unidade">
                        <span className="vz-oculto">Sem unidade</span>
                      </span>
                    )}
                  </div>
                )
              })}
            </div>
          )
        })}
      </div>
      <div className="vz-bloco-base" aria-hidden="true">
        <span className="vz-base-vao" />
        {bloco.finais.map((final, c) => (
          <span className="vz-final" key={`${final}-${c}`}>
            {final}
          </span>
        ))}
      </div>
    </div>
  )
}

function Janela({
  u,
  pos,
  focavel,
  contexto,
  aoFocar,
}: {
  u: UnidadePredio
  pos: Posicao
  focavel: boolean
  contexto: Contexto
  aoFocar: () => void
}) {
  const g = contexto.dica.gatilhos(u)
  const selecionada = contexto.selecionada === u.nome
  const aoSelecionar = contexto.aoSelecionar
  return (
    <button
      type="button"
      className="vz-janela"
      data-estado={estadoUnidade(u)}
      data-com-voce={u.comVoce || undefined}
      data-pos={`${pos[0]}-${pos[1]}`}
      tabIndex={focavel ? 0 : -1}
      aria-label={rotuloAcessivelUnidade(u, contexto.area)}
      aria-current={selecionada || undefined}
      onClick={aoSelecionar ? () => aoSelecionar(u) : undefined}
      onPointerEnter={g.onPointerEnter}
      onPointerLeave={g.onPointerLeave}
      onFocus={(e) => {
        aoFocar()
        g.onFocus(e)
      }}
      onBlur={g.onBlur}
    >
      {u.dialogosAtivos > 0 && <span className="vz-marca-dialogo" aria-hidden="true" />}
    </button>
  )
}

// ───────────── Casas (planta de lotes) ─────────────

const CASA = 'M2,10L13,2L24,10V22H2Z'
const CASA_ARO = 'M-1,8.47L13,-1.71L27,8.47V25H-1Z'
const CASA_TIJOLOS =
  'M2,13H24M2,16H24M2,19H24M8,10V13M14,10V13M20,10V13M5,13V16M11,13V16M17,13V16M23,13V16M8,16V19M14,16V19M20,16V19M5,19V22M11,19V22M17,19V22M23,19V22'

function DesenhoCasa({ estado, dialogo, comVoce }: { estado: EstadoJanela; dialogo: boolean; comVoce: boolean }) {
  return (
    <svg className="vz-casa-svg" data-estado={estado} viewBox="-3 -11 32 37" aria-hidden="true" focusable="false">
      {comVoce && <path className="vz-casa-aro" d={CASA_ARO} />}
      <path className="vz-casa-corpo" d={CASA} />
      {estado === 'desativada' && <path className="vz-casa-tijolo" d={CASA_TIJOLOS} />}
      {dialogo && <circle className="vz-casa-anel" cx="13" cy="16" r="3.4" />}
      {comVoce && (
        <>
          <path className="vz-casa-mastro" d="M13,-1.7V-10.2" />
          <path className="vz-casa-bandeira" d="M13.7,-10.2L20.8,-7.8L13.7,-5.4Z" />
        </>
      )}
    </svg>
  )
}

function compararCasas(a: UnidadePredio, b: UnidadePredio): number {
  const na = Number(numeroCasa(a.nome))
  const nb = Number(numeroCasa(b.nome))
  if (Number.isFinite(na) && Number.isFinite(nb) && na !== nb) return na - nb
  return a.nome.localeCompare(b.nome, 'pt-BR', { numeric: true })
}

function Lotes({ casas, compacta, contexto }: { casas: UnidadePredio[]; compacta: boolean; contexto: Contexto }) {
  const [medir, largura] = useLargura<HTMLDivElement>()
  const gradeRef = useRef<HTMLDivElement>(null)
  const [ativo, setAtivo] = useState<number | null>(null)
  const ordenadas = useMemo(() => [...casas].sort(compararCasas), [casas])
  const total = ordenadas.length
  const lote = compacta ? 44 : 52
  const disponivel = largura > 0 ? largura - 22 : 640
  const porLinhaMax = limitar(Math.floor((disponivel + 1) / (lote + 1)), 3, 14)
  // Linhas em pares (cada quadra tem duas fileiras de lotes), distribuídas por igual.
  const linhasMinimas = Math.max(1, Math.ceil(total / porLinhaMax))
  const nLinhasPar = linhasMinimas > 1 && linhasMinimas % 2 === 1 ? linhasMinimas + 1 : linhasMinimas
  const porLinha = Math.max(1, Math.ceil(total / nLinhasPar))
  const nLinhas = Math.max(1, Math.ceil(total / porLinha))
  const quadras: number[][] = []
  for (let l = 0; l < nLinhas; l += 2) quadras.push(l + 1 < nLinhas ? [l, l + 1] : [l])

  const selecionada = ordenadas.findIndex((u) => u.nome === contexto.selecionada)
  const foco = ativo !== null && ativo < total ? ativo : Math.max(0, selecionada)

  const aoTeclar = (e: KeyboardEvent<HTMLDivElement>) => {
    if (!teclaDeGrade(e.key)) return
    e.preventDefault()
    const existe = (l: number, c: number) => c < porLinha && l * porLinha + c < total
    const destino = moverNaGrade(
      existe,
      nLinhas,
      porLinha,
      [Math.floor(foco / porLinha), foco % porLinha],
      e.key,
      e.ctrlKey || e.metaKey,
    )
    if (!destino) return
    const indice = destino[0] * porLinha + destino[1]
    setAtivo(indice)
    gradeRef.current?.querySelector<HTMLElement>(`[data-indice="${indice}"]`)?.focus()
  }

  const estilo = {
    '--lote-l': `${lote}px`,
    '--lote-a': `${Math.round(lote * 1.12)}px`,
    '--casa-l': compacta ? '25px' : '30px',
  } as CSSProperties

  return (
    <div className="vz-lotes-moldura" ref={medir}>
      <div
        ref={gradeRef}
        role="grid"
        aria-label={`Planta das casas: ${pluralizar(total, 'casa', 'casas')}. Use as setas para andar entre os lotes.`}
        className="vz-lotes"
        style={estilo}
        onKeyDown={aoTeclar}
      >
        {quadras.map((linhasDaQuadra, q) => (
          <Fragment key={q}>
            {q > 0 && <div className="vz-rua-interna" aria-hidden="true" />}
            <div role="rowgroup" className="vz-quadra">
              {linhasDaQuadra.map((l) => (
                <div role="row" className="vz-quadra-linha" key={l}>
                  {Array.from({ length: porLinha }, (_, c) => {
                    const indice = l * porLinha + c
                    const u = ordenadas[indice]
                    if (!u) return <div className="vz-lote vz-lote-vazio" aria-hidden="true" key={`vazio-${c}`} />
                    return (
                      <div role="gridcell" className="vz-lote" key={u.nome}>
                        <Casa
                          u={u}
                          indice={indice}
                          focavel={indice === foco}
                          contexto={contexto}
                          aoFocar={() => setAtivo(indice)}
                        />
                      </div>
                    )
                  })}
                </div>
              ))}
            </div>
          </Fragment>
        ))}
      </div>
    </div>
  )
}

function Casa({
  u,
  indice,
  focavel,
  contexto,
  aoFocar,
}: {
  u: UnidadePredio
  indice: number
  focavel: boolean
  contexto: Contexto
  aoFocar: () => void
}) {
  const g = contexto.dica.gatilhos(u)
  const aoSelecionar = contexto.aoSelecionar
  return (
    <button
      type="button"
      className="vz-casa"
      data-indice={indice}
      tabIndex={focavel ? 0 : -1}
      aria-label={rotuloAcessivelUnidade(u, contexto.area)}
      aria-current={contexto.selecionada === u.nome || undefined}
      onClick={aoSelecionar ? () => aoSelecionar(u) : undefined}
      onPointerEnter={g.onPointerEnter}
      onPointerLeave={g.onPointerLeave}
      onFocus={(e) => {
        aoFocar()
        g.onFocus(e)
      }}
      onBlur={g.onBlur}
    >
      <DesenhoCasa estado={estadoUnidade(u)} dialogo={u.dialogosAtivos > 0} comVoce={u.comVoce} />
      <span className="vz-casa-num" aria-hidden="true">
        {numeroCasa(u.nome)}
      </span>
    </button>
  )
}

// ───────────── Outras unidades ─────────────

function Outras({ outras, contexto }: { outras: UnidadePredio[]; contexto: Contexto }) {
  const id = useId()
  const aoSelecionar = contexto.aoSelecionar
  return (
    <div>
      <p className="vz-secao-titulo" id={id}>
        Outras unidades
      </p>
      <ul className="vz-outras" aria-labelledby={id}>
        {outras.map((u) => {
          const g = contexto.dica.gatilhos(u)
          return (
            <li key={u.nome}>
              <button
                type="button"
                className="vz-outra"
                aria-label={rotuloAcessivelUnidade(u, contexto.area)}
                aria-current={contexto.selecionada === u.nome || undefined}
                onClick={aoSelecionar ? () => aoSelecionar(u) : undefined}
                {...g}
              >
                <AmostraJanela estado={estadoUnidade(u)} dialogo={u.dialogosAtivos > 0} comVoce={u.comVoce} />
                <span>{u.nome}</span>
              </button>
            </li>
          )
        })}
      </ul>
    </div>
  )
}

// ───────────── Legenda ─────────────

function AmostraJanela({
  estado,
  dialogo = false,
  comVoce = false,
}: {
  estado: EstadoJanela
  dialogo?: boolean
  comVoce?: boolean
}) {
  return (
    <span className="vz-amostra" aria-hidden="true">
      <span className="vz-janela" data-estado={estado} data-com-voce={comVoce || undefined}>
        {dialogo && <span className="vz-marca-dialogo" />}
      </span>
    </span>
  )
}

function AmostraCasa({
  estado,
  dialogo = false,
  comVoce = false,
}: {
  estado: EstadoJanela
  dialogo?: boolean
  comVoce?: boolean
}) {
  return (
    <span className="vz-amostra" aria-hidden="true">
      <DesenhoCasa estado={estado} dialogo={dialogo} comVoce={comVoce} />
    </span>
  )
}

function contarUnidades(predio: Predio) {
  let semMorador = 0
  let desativadas = 0
  let inexistentes = 0
  const visitar = (u: UnidadePredio | null) => {
    if (!u) inexistentes++
    else if (!u.ativa) desativadas++
    else if (u.moradores === 0) semMorador++
  }
  for (const bloco of predio.blocos) {
    for (const andar of bloco.andares) {
      for (let c = 0; c < bloco.finais.length; c++) visitar(andar.unidades[c] ?? null)
    }
  }
  predio.casas.forEach(visitar)
  predio.outras.forEach(visitar)
  return { semMorador, desativadas, inexistentes }
}

function LegendaFachada({ predio, area, amostra }: { predio: Predio; area: Area; amostra: 'janela' | 'casa' }) {
  const contagem = useMemo(() => contarUnidades(predio), [predio])
  const Amostra = amostra === 'casa' ? AmostraCasa : AmostraJanela
  const itens: { chave: string; rotulo: string; n: number | null; desenho: ReactNode }[] = [
    {
      chave: 'acesa',
      rotulo: 'Com morador cadastrado',
      n: predio.totais.comMorador,
      desenho: <Amostra estado="acesa" />,
    },
    {
      chave: 'apagada',
      rotulo: 'Sem morador cadastrado',
      n: contagem.semMorador,
      desenho: <Amostra estado="apagada" />,
    },
    {
      chave: 'dialogo',
      rotulo: 'Diálogo em andamento',
      n: predio.totais.comDialogoAtivo,
      desenho: <Amostra estado="acesa" dialogo />,
    },
    {
      chave: 'com-voce',
      rotulo: area === 'sindico' ? 'Com você' : 'Aguardando o síndico',
      n: predio.totais.comVoce,
      desenho: <Amostra estado="acesa" comVoce />,
    },
  ]
  if (contagem.desativadas > 0) {
    itens.push({
      chave: 'desativada',
      rotulo: 'Desativada',
      n: contagem.desativadas,
      desenho: <Amostra estado="desativada" />,
    })
  }
  if (contagem.inexistentes > 0 && amostra === 'janela') {
    itens.push({
      chave: 'sem-unidade',
      rotulo: 'Sem unidade',
      n: null,
      desenho: (
        <span className="vz-amostra" aria-hidden="true">
          <span className="vz-sem-unidade" />
        </span>
      ),
    })
  }
  return (
    <ul className="vz-legenda" aria-label="Legenda">
      {itens.map((item) => (
        <li key={item.chave}>
          {item.desenho}
          <span>{item.rotulo}</span>
          {item.n !== null && <span className="vz-legenda-n">{formatarNumero(item.n)}</span>}
        </li>
      ))}
    </ul>
  )
}

// ───────────── Dica da unidade ─────────────

function ConteudoUnidade({ u, area }: { u: UnidadePredio; area: Area }) {
  return (
    <>
      <p className="vz-dica-titulo vz-numero-placa">{rotuloUnidade(u.nome)}</p>
      <ul className="vz-dica-lista">
        {!u.ativa && <li className="vz-dica-destaque">Unidade desativada</li>}
        <li>
          {u.moradores === 0 ? (
            'Nenhum morador cadastrado'
          ) : (
            <span>
              <strong>{formatarNumero(u.moradores)}</strong> {u.moradores === 1 ? 'morador' : 'moradores'}
              {u.comWhatsapp > 0 && (
                <>
                  {' · '}
                  <strong>{formatarNumero(u.comWhatsapp)}</strong> com WhatsApp
                </>
              )}
            </span>
          )}
        </li>
        {u.dialogosAtivos > 0 && (
          <li>
            <span>
              <strong>{formatarNumero(u.dialogosAtivos)}</strong>{' '}
              {u.dialogosAtivos === 1 ? 'diálogo em andamento' : 'diálogos em andamento'}
            </span>
          </li>
        )}
        {u.comVoce && (
          <li className="vz-dica-destaque">
            {area === 'sindico' ? 'Caso aguardando você' : 'Caso aguardando o síndico'}
          </li>
        )}
      </ul>
    </>
  )
}

function nomesDasUnidades(predio: Predio): Set<string> {
  const nomes = new Set<string>()
  for (const bloco of predio.blocos) {
    for (const andar of bloco.andares) for (const u of andar.unidades) if (u) nomes.add(u.nome)
  }
  for (const u of predio.casas) nomes.add(u.nome)
  for (const u of predio.outras) nomes.add(u.nome)
  return nomes
}
