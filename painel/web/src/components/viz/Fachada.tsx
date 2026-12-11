// Fachada: o prédio do síndico, unidade por unidade (layout "Prédio").
// Torres viram fachadas azul-placa com uma janela por unidade; casas viram uma planta de
// lotes; o resto vai para uma lista curta. Janela acesa = unidade com morador cadastrado.
// Marcas que não dependem de cor: anel (unidade em diálogo) e a ficha, uma placa clara de
// canto dobrado (caso com o síndico, "com você"); tijolos = unidade desativada; hachura = não
// existe unidade ali. Cada bloco diz na plaqueta quantos casos estão com o síndico.
// Unidade selecionada: cantoneiras em volta da janela (ou do lote) e o número do andar e o
// final dela acesos na placa.
// Em moldura estreita (rola de lado), a fachada já abre no primeiro bloco com caso com o
// síndico (ou no da unidade escolhida), sem mexer no foco, e a borda esfuma onde há mais.
// Com aoSelecionarUnidade, cada unidade é um botão dentro da célula da grade (aria-selected na
// célula); sem ele (só para olhar), a própria célula é que recebe o foco, sem papel de botão.
// Janelas, blocos e lotes são memorizados: abrir e fechar a dica não redesenha o prédio.

import {
  Fragment,
  memo,
  useCallback,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type FocusEvent,
  type KeyboardEvent,
  type ReactNode,
} from 'react'
import type { Area, BlocoPredio, Predio, UnidadePredio } from '@/api/tipos'
import { formatarNumero, pluralizar } from '@/lib/formato'
import { cx } from '@/lib/cx'
import { Dica, useDica, type GatilhosDica } from './Dica'
import {
  comportamentoDeRolagem,
  estadoUnidade,
  juntarRefs,
  limitar,
  marcarRolagem,
  mostrarFocado,
  moverNaGrade,
  numeroCasa,
  rotuloAcessivelUnidade,
  rotuloUnidade,
  teclaDeGrade,
  textoCasosComVoce,
  useAcender,
  useLargura,
  useRolagemLateral,
  type EstadoJanela,
  type Posicao,
} from './util'
import './viz.css'

export interface FachadaProps {
  predio: Predio
  /**
   * Clique, Enter ou Espaço numa unidade. Sem ele, as unidades não são botões: só recebem o
   * foco (setas) e mostram a dica.
   */
  aoSelecionarUnidade?: (u: UnidadePredio) => void
  /** `nome` da unidade selecionada: as outras luzes baixam e ela ganha a marca de seleção. */
  unidadeSelecionada?: string
  /**
   * `id` do painel que mostra a unidade escolhida (com aoSelecionarUnidade). Cada unidade diz
   * se o painel está aberto para ela (aria-expanded) e a escolhida aponta para ele (aria-controls).
   */
  idPainelUnidade?: string
  /** Janelas menores e fachada mais baixa (topo do detalhe do condomínio, coluna estreita). */
  compacta?: boolean
  /** Quem olha. Na ODRCon "Com você" vira "Aguardando o síndico". */
  area?: Area
  className?: string
}

/** O que toda unidade precisa saber. Estável entre renderizações (só muda com a seleção). */
interface Contexto {
  gatilhos: (u: UnidadePredio) => GatilhosDica
  area: Area
  selecionada: string | undefined
  /** null: a fachada é só para olhar (sem botões). */
  aoSelecionar: ((u: UnidadePredio) => void) | null
  idPainel: string | undefined
}

/** Atributos de seleção de uma unidade escolhível: estado no botão, ligação com o painel. */
function ariaDaEscolha(contexto: Contexto, selecionada: boolean) {
  if (!contexto.idPainel) return {}
  return {
    'aria-expanded': selecionada,
    'aria-controls': selecionada ? contexto.idPainel : undefined,
  }
}

export function Fachada({
  predio,
  aoSelecionarUnidade,
  unidadeSelecionada,
  idPainelUnidade,
  compacta = false,
  area = 'sindico',
  className,
}: FachadaProps) {
  const dica = useDica<UnidadePredio>()
  const acesa = useAcender()
  const nomes = useMemo(() => nomesDasUnidades(predio), [predio])
  const temSelecao = unidadeSelecionada !== undefined && nomes.has(unidadeSelecionada)

  // A página costuma passar uma função nova a cada renderização: guardamos a última e
  // entregamos às unidades uma função estável, para a memorização valer.
  const aoSelecionarRef = useRef(aoSelecionarUnidade)
  useLayoutEffect(() => {
    aoSelecionarRef.current = aoSelecionarUnidade
  })
  const selecionarEstavel = useCallback((u: UnidadePredio) => aoSelecionarRef.current?.(u), [])
  const selecionavel = aoSelecionarUnidade !== undefined
  const { gatilhos } = dica
  const contexto = useMemo<Contexto>(
    () => ({
      gatilhos,
      area,
      selecionada: unidadeSelecionada,
      aoSelecionar: selecionavel ? selecionarEstavel : null,
      idPainel: idPainelUnidade,
    }),
    [gatilhos, area, unidadeSelecionada, selecionavel, selecionarEstavel, idPainelUnidade],
  )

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
          <Torres blocos={predio.blocos} contexto={contexto} />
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

function temFachada(bloco: BlocoPredio): boolean {
  return bloco.andares.length > 0 && bloco.finais.length > 0
}

/**
 * Contagens da fachada em variáveis CSS; as medidas saem do viz.css (.vz-fachada-rua): a
 * largura da janela enche a moldura (100cqi) até um teto, a altura sai da altura reservada
 * para a torre (janela mais larga que alta), de um andar ao outro há pelo menos 24 px e, em
 * moldura estreita ou no toque, cada andar tem pelo menos 32 px (44 px de passo no toque; a
 * torre pode passar da tela e a moldura rola de lado).
 */
function medidasTorres(blocos: BlocoPredio[]): CSSProperties {
  const visiveis = blocos.filter(temFachada)
  return {
    '--fa-blocos': String(Math.max(1, visiveis.length)),
    '--fa-colunas': String(Math.max(1, visiveis.reduce((s, bl) => s + bl.finais.length, 0))),
    '--fa-andares': String(Math.max(1, ...visiveis.map((bl) => bl.andares.length))),
  } as CSSProperties
}

/** Quantos casos do bloco estão com o síndico ("com você"). */
function casosDoBloco(bloco: BlocoPredio): number {
  let n = 0
  for (const andar of bloco.andares) for (const u of andar.unidades) if (u?.comVoce) n++
  return n
}

function temUnidade(bloco: BlocoPredio, nome: string | undefined): boolean {
  return nome !== undefined && bloco.andares.some((a) => a.unidades.some((u) => u?.nome === nome))
}

/** Onde a unidade focada não pode ficar (px): a coluna dos andares presa à esquerda, e o esfumado do fim. */
const FOCO_INICIO = 40
const FOCO_FIM = 40

const Torres = memo(function Torres({ blocos, contexto }: { blocos: BlocoPredio[]; contexto: Contexto }) {
  const estilo = useMemo(() => medidasTorres(blocos), [blocos])
  const visiveis = useMemo(() => blocos.filter(temFachada), [blocos])
  const casos = useMemo(() => visiveis.map(casosDoBloco), [visiveis])
  const comFichas = casos.some((n) => n > 0)
  const molduraRef = useRef<HTMLDivElement>(null)
  const [medirRolagem, rola] = useRolagemLateral<HTMLDivElement>()
  const refMoldura = useMemo(() => juntarRefs(molduraRef, medirRolagem), [medirRolagem])

  // Ao abrir (e ao trocar de prédio), numa moldura que rola de lado: traz para a vista o bloco
  // da unidade escolhida ou, sem escolha, o primeiro bloco com caso com o síndico. Só a moldura
  // rola (a página fica onde está) e o foco não sai do lugar; suave, ou de uma vez para quem
  // pediu menos movimento. Os dados que voltam do servidor não rolam de novo.
  const selecionada = contexto.selecionada
  const assinatura = visiveis.map((b) => `${b.nome ?? ''}:${b.finais.length}x${b.andares.length}`).join('|')
  const rolouPara = useRef<string | null>(null)
  useLayoutEffect(() => {
    const moldura = molduraRef.current
    if (!moldura || rolouPara.current === assinatura) return
    rolouPara.current = assinatura
    if (moldura.scrollWidth <= moldura.clientWidth + 1) return
    let indice = selecionada !== undefined ? visiveis.findIndex((b) => temUnidade(b, selecionada)) : -1
    if (indice < 0) indice = casos.findIndex((n) => n > 0)
    const alvo = indice >= 0 ? moldura.querySelectorAll<HTMLElement>('.vz-bloco')[indice] : undefined
    if (!alvo) return
    const caixa = moldura.getBoundingClientRect()
    const bloco = alvo.getBoundingClientRect()
    if (bloco.left >= caixa.left && bloco.right <= caixa.right) return
    // Fica à vista a beirada lisa do bloco anterior (o recuo à direita dele, sem janelas nem
    // números): o sinal de que há mais prédio à esquerda.
    const anterior = alvo.previousElementSibling
    const folga = anterior
      ? bloco.left - anterior.getBoundingClientRect().right + parseFloat(getComputedStyle(anterior).paddingRight)
      : 0
    const destino = moldura.scrollLeft + bloco.left - caixa.left - folga
    moldura.scrollTo({
      left: limitar(destino, 0, moldura.scrollWidth - moldura.clientWidth),
      behavior: comportamentoDeRolagem(),
    })
  }, [assinatura, visiveis, casos, selecionada])

  return (
    <div
      ref={refMoldura}
      className={cx('vz-fachada-moldura', rola && 'scroll-fade-x')}
      onScroll={(e) => marcarRolagem(e.currentTarget)}
      onFocus={(e) => {
        // A unidade focada aparece inteira: fora da coluna dos andares e do esfumado.
        if (e.target !== e.currentTarget) mostrarFocado(e.currentTarget, e.target, FOCO_INICIO, FOCO_FIM)
      }}
    >
      <div className="vz-fachada-rua" style={estilo}>
        {visiveis.map((bloco, i) => (
          <Bloco
            key={bloco.nome ?? `bloco-${i}`}
            bloco={bloco}
            casos={casos[i]}
            comFichas={comFichas}
            contexto={contexto}
          />
        ))}
      </div>
    </div>
  )
})

/** Onde está a unidade selecionada neste bloco (null se não estiver aqui) e a primeira unidade. */
function posicoes(bloco: BlocoPredio, selecionada: string | undefined): { selecionada: Posicao | null; primeira: Posicao | null } {
  let primeira: Posicao | null = null
  for (let l = 0; l < bloco.andares.length; l++) {
    for (let c = 0; c < bloco.finais.length; c++) {
      const u = bloco.andares[l].unidades[c]
      if (!u) continue
      if (u.nome === selecionada) return { selecionada: [l, c], primeira: primeira ?? [l, c] }
      primeira ??= [l, c]
    }
  }
  return { selecionada: null, primeira }
}

function rotuloAndar(numero: number): { curto: string; longo: string } {
  if (numero === 0) return { curto: 'T', longo: 'Térreo' }
  if (numero < 0) return { curto: `S${-numero}`, longo: `${-numero}º subsolo` }
  return { curto: String(numero), longo: `${numero}º andar` }
}

/** O que a ficha do bloco diz: "2 com você" (síndico) ou "2 com o síndico" (ODRCon). */
function textoFicha(n: number, area: Area): string {
  return `${formatarNumero(n)} ${area === 'sindico' ? 'com você' : 'com o síndico'}`
}

const Bloco = memo(function Bloco({
  bloco,
  casos,
  comFichas,
  contexto,
}: {
  bloco: BlocoPredio
  /** Casos do bloco com o síndico (a ficha da plaqueta). */
  casos: number
  /** Algum bloco da rua tem ficha: este reserva a linha dela, para os topos ficarem iguais. */
  comFichas: boolean
  contexto: Contexto
}) {
  const gradeRef = useRef<HTMLDivElement>(null)
  const [ativo, setAtivo] = useState<Posicao | null>(null)
  const linhas = bloco.andares.length
  const colunas = bloco.finais.length
  const unidade = (l: number, c: number) => bloco.andares[l]?.unidades[c] ?? null
  const { selecionada, primeira } = useMemo(() => posicoes(bloco, contexto.selecionada), [bloco, contexto.selecionada])
  const foco = ativo && unidade(ativo[0], ativo[1]) ? ativo : (selecionada ?? primeira)
  const nome = bloco.nome ? `Bloco ${bloco.nome}` : null
  const aoFocar = useCallback((l: number, c: number) => setAtivo((a) => (a && a[0] === l && a[1] === c ? a : [l, c])), [])
  const area = contexto.area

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
      <div className="vz-bloco-topo">
        {nome && <span className="vz-placa-bloco">{nome}</span>}
        {/* A ficha repete o que o rótulo da grade diz (fica fora da leitura); sem casos, ela só
            guarda o lugar, invisível, para este topo ficar da altura dos outros. */}
        {comFichas && (
          <span className="vz-etiqueta-ficha" data-vazia={casos === 0 || undefined} aria-hidden="true">
            {textoFicha(casos, area)}
          </span>
        )}
      </div>
      <div
        ref={gradeRef}
        role="grid"
        aria-label={`${nome ?? 'Fachada'}: ${pluralizar(linhas, 'andar', 'andares')}, ${pluralizar(colunas, 'unidade', 'unidades')} por andar${casos > 0 ? `, ${textoCasosComVoce(casos, area)}` : ''}. Use as setas para andar entre as unidades.`}
        className="vz-bloco-grade"
        onKeyDown={aoTeclar}
      >
        {bloco.andares.map((andar, l) => {
          const rotulo = rotuloAndar(andar.numero)
          return (
            <div role="row" className="vz-andar" key={`${andar.numero}-${l}`}>
              <div role="rowheader" className="vz-andar-num" data-selecionado={selecionada?.[0] === l || undefined}>
                <span aria-hidden="true">{rotulo.curto}</span>
                <span className="vz-oculto">{rotulo.longo}</span>
              </div>
              {bloco.finais.map((final, c) => {
                const u = andar.unidades[c] ?? null
                return u ? (
                  <Janela
                    key={`${final}-${c}`}
                    u={u}
                    l={l}
                    c={c}
                    focavel={foco !== null && foco[0] === l && foco[1] === c}
                    contexto={contexto}
                    aoFocar={aoFocar}
                  />
                ) : (
                  <div role="gridcell" className="vz-celula" key={`${final}-${c}`}>
                    <span className="vz-sem-unidade">
                      <span className="vz-oculto">Sem unidade</span>
                    </span>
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
          <span className="vz-final" data-selecionado={selecionada?.[1] === c || undefined} key={`${final}-${c}`}>
            <span>{final}</span>
          </span>
        ))}
      </div>
    </div>
  )
})

/**
 * Uma unidade da torre, já na sua célula da grade. Escolhível: um botão dentro da célula, e a
 * célula leva o aria-selected. Só para olhar: a célula recebe o foco e o rótulo, sem botão.
 */
const Janela = memo(function Janela({
  u,
  l,
  c,
  focavel,
  contexto,
  aoFocar,
}: {
  u: UnidadePredio
  l: number
  c: number
  focavel: boolean
  contexto: Contexto
  aoFocar: (l: number, c: number) => void
}) {
  const g = contexto.gatilhos(u)
  const selecionada = contexto.selecionada === u.nome
  const aoSelecionar = contexto.aoSelecionar
  const alvo = {
    'data-pos': `${l}-${c}`,
    tabIndex: focavel ? 0 : -1,
    'aria-label': rotuloAcessivelUnidade(u, contexto.area),
    onPointerEnter: g.onPointerEnter,
    onPointerLeave: g.onPointerLeave,
    onFocus: (e: FocusEvent<HTMLElement>) => {
      aoFocar(l, c)
      g.onFocus(e)
    },
    onBlur: g.onBlur,
  }
  const desenho = (
    <span
      className="vz-janela"
      data-estado={estadoUnidade(u)}
      data-com-voce={u.comVoce || undefined}
      data-selecionada={selecionada || undefined}
      aria-hidden="true"
    >
      {u.dialogosAtivos > 0 && <span className="vz-marca-dialogo" />}
    </span>
  )

  if (!aoSelecionar) {
    return (
      <div role="gridcell" className="vz-celula vz-alvo-unidade" {...alvo}>
        {desenho}
      </div>
    )
  }
  return (
    <div role="gridcell" className="vz-celula" aria-selected={selecionada}>
      <button
        type="button"
        className="vz-alvo-unidade vz-alvo-botao"
        {...alvo}
        {...ariaDaEscolha(contexto, selecionada)}
        onClick={() => aoSelecionar(u)}
      >
        {desenho}
      </button>
    </div>
  )
})

// ───────────── Casas (planta de lotes) ─────────────

const CASA = 'M2,10L13,2L24,10V22H2Z'
const CASA_TIJOLOS =
  'M2,13H24M2,16H24M2,19H24M8,10V13M14,10V13M20,10V13M5,13V16M11,13V16M17,13V16M23,13V16M8,16V19M14,16V19M20,16V19M5,19V22M11,19V22M17,19V22M23,19V22'

/** A casa no lote. "Com você": a casa vira a placa clara da ficha e levanta a flâmula no mastro. */
function DesenhoCasa({ estado, dialogo, comVoce }: { estado: EstadoJanela; dialogo: boolean; comVoce: boolean }) {
  return (
    <svg
      className="vz-casa-svg"
      data-estado={estado}
      data-com-voce={comVoce || undefined}
      viewBox="-3 -11 32 37"
      aria-hidden="true"
      focusable="false"
    >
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

const Lotes = memo(function Lotes({ casas, compacta, contexto }: { casas: UnidadePredio[]; compacta: boolean; contexto: Contexto }) {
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
  const aoFocar = useCallback((indice: number) => setAtivo(indice), [])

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
                      <Casa
                        key={u.nome}
                        u={u}
                        indice={indice}
                        focavel={indice === foco}
                        contexto={contexto}
                        aoFocar={aoFocar}
                      />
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
})

/** Um lote da planta, já na sua célula da grade (mesma regra da janela: botão só se escolhível). */
const Casa = memo(function Casa({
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
  aoFocar: (indice: number) => void
}) {
  const g = contexto.gatilhos(u)
  const selecionada = contexto.selecionada === u.nome
  const aoSelecionar = contexto.aoSelecionar
  const alvo = {
    'data-indice': indice,
    tabIndex: focavel ? 0 : -1,
    'aria-label': rotuloAcessivelUnidade(u, contexto.area),
    onPointerEnter: g.onPointerEnter,
    onPointerLeave: g.onPointerLeave,
    onFocus: (e: FocusEvent<HTMLElement>) => {
      aoFocar(indice)
      g.onFocus(e)
    },
    onBlur: g.onBlur,
  }
  const desenho = (
    <>
      <DesenhoCasa estado={estadoUnidade(u)} dialogo={u.dialogosAtivos > 0} comVoce={u.comVoce} />
      <span className="vz-casa-num" aria-hidden="true">
        {numeroCasa(u.nome)}
      </span>
    </>
  )

  if (!aoSelecionar) {
    return (
      <div role="gridcell" className="vz-lote vz-alvo-lote" {...alvo}>
        <span className="vz-casa" data-selecionada={selecionada || undefined}>
          {desenho}
        </span>
      </div>
    )
  }
  return (
    <div role="gridcell" className="vz-lote" aria-selected={selecionada}>
      <button
        type="button"
        className="vz-casa"
        data-selecionada={selecionada || undefined}
        {...alvo}
        {...ariaDaEscolha(contexto, selecionada)}
        onClick={() => aoSelecionar(u)}
      >
        {desenho}
      </button>
    </div>
  )
})

// ───────────── Outras unidades ─────────────

const Outras = memo(function Outras({ outras, contexto }: { outras: UnidadePredio[]; contexto: Contexto }) {
  const id = useId()
  const aoSelecionar = contexto.aoSelecionar
  return (
    <div>
      <p className="vz-secao-titulo" id={id}>
        Outras unidades
      </p>
      <ul className="vz-outras" aria-labelledby={id}>
        {outras.map((u) => {
          const g = contexto.gatilhos(u)
          const selecionada = contexto.selecionada === u.nome
          const conteudo = (
            <>
              <AmostraJanela estado={estadoUnidade(u)} dialogo={u.dialogosAtivos > 0} comVoce={u.comVoce} />
              <span>{u.nome}</span>
            </>
          )
          // Só para olhar: o item da lista recebe o foco (para a dica), sem papel de botão.
          if (!aoSelecionar) {
            return (
              <li
                key={u.nome}
                className="vz-outra"
                tabIndex={0}
                aria-label={rotuloAcessivelUnidade(u, contexto.area)}
                data-selecionada={selecionada || undefined}
                {...g}
              >
                {conteudo}
              </li>
            )
          }
          return (
            <li key={u.nome}>
              <button
                type="button"
                className="vz-outra"
                aria-label={rotuloAcessivelUnidade(u, contexto.area)}
                data-selecionada={selecionada || undefined}
                {...(contexto.idPainel ? ariaDaEscolha(contexto, selecionada) : { 'aria-pressed': selecionada })}
                onClick={() => aoSelecionar(u)}
                {...g}
              >
                {conteudo}
              </button>
            </li>
          )
        })}
      </ul>
    </div>
  )
})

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

const LegendaFachada = memo(function LegendaFachada({
  predio,
  area,
  amostra,
}: {
  predio: Predio
  area: Area
  amostra: 'janela' | 'casa'
}) {
  const contagem = useMemo(() => contarUnidades(predio), [predio])
  const Amostra = amostra === 'casa' ? AmostraCasa : AmostraJanela
  // O que pede ação vem primeiro: a ficha "com você", depois as luzes e o diálogo.
  const itens: { chave: string; rotulo: string; n: number | null; desenho: ReactNode }[] = [
    {
      chave: 'com-voce',
      rotulo: area === 'sindico' ? 'Com você' : 'Aguardando o síndico',
      n: predio.totais.comVoce,
      desenho: <Amostra estado="acesa" comVoce />,
    },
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
      rotulo: 'Unidade em diálogo',
      n: predio.totais.comDialogoAtivo,
      desenho: <Amostra estado="acesa" dialogo />,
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
})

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
              Em diálogo: <strong>{formatarNumero(u.dialogosAtivos)}</strong> em andamento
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
