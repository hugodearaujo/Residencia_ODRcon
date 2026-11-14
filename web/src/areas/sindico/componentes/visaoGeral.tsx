// Peças da visão geral do síndico, usadas nos dois visuais (Prédio e Padrão).

import type { UseQueryResult } from '@tanstack/react-query'
import { ArrowDownRight, ArrowUpRight, CircleCheck, Equal, MessagesSquare, Sparkle } from 'lucide-react'
import { useEffect, useRef, type ReactNode, type RefObject } from 'react'
import { useDialogos } from '@/api/sindico'
import type { Comparacao, Contagens, DialogoLinha, ItemComVoce, Pagina, ResumoSindico, UnidadePredio } from '@/api/tipos'
import {
  Badge,
  DescriptionList,
  EmptyState,
  ErrorState,
  Select,
  Skeleton,
  SkeletonTexto,
  StatusBadge,
  Table,
  TextLink,
  useAgora,
  type ItemDescricao,
} from '@/components/ui'
import { calcularVariacao } from '@/components/viz'
import { cx } from '@/lib/cx'
import {
  deslocarMes,
  diaNoFuso,
  formatarMesExtenso,
  formatarNumero,
  formatarPercentual,
  formatarRelativo,
  mesAtual,
  pluralizar,
} from '@/lib/formato'
import { ESTADOS_ABERTOS, rotuloOrigem } from '@/lib/rotulos'
import { CartaoPainel } from './CartaoPainel'
import { colunasDialogos, rotuloLinkDialogo } from './colunasDialogos'
import type { FormaPredio } from './lembranca'
import { CLASSE_LINHA_COM_SETA, Idade, SetaDaLinha } from './marcas'
import { ComVoceEmOutros, useTemComVoceEmOutros } from './outrosCondominios'
import { nomeUnidade, ParDeUnidades, PlacaUnidade } from './Unidades'
import { estadoVolta } from './voltar'

/** "outubro" (sem o ano) */
export function nomeDoMes(mes: string): string {
  return formatarMesExtenso(mes).split(' de ')[0]
}

function maiuscula(texto: string): string {
  return texto.charAt(0).toUpperCase() + texto.slice(1)
}

// ───────────── Mês ─────────────

/**
 * Com que trecho o servidor vai comparar o mês, antes de o resumo chegar (a mesma regra do
 * TrechoAnterior da API): no mês em curso, do dia 1 ao dia de hoje no mês anterior ("1 a 13 de
 * outubro", "1º de outubro"), sem passar do fim dele; num mês fechado, o anterior inteiro. Serve
 * para a frase que descreve os números já nascer com o tamanho certo; quando o resumo chega, vale
 * o que ele diz.
 */
export function comparacaoPrevista(mes: string, agora: Date = new Date()): Comparacao {
  const anterior = deslocarMes(mes, -1)
  const nome = nomeDoMes(anterior)
  const hoje = diaNoFuso(agora) ?? ''
  if (hoje.slice(0, 7) !== mes) return { parcial: false, rotulo: nome }
  const [ano, m] = anterior.split('-').map(Number)
  const diasNoAnterior = new Date(Date.UTC(ano, m, 0)).getUTCDate()
  const ultimo = Math.min(Number(hoje.slice(8, 10)) || 1, diasNoAnterior)
  return { parcial: true, rotulo: ultimo === 1 ? `1º de ${nome}` : `1 a ${ultimo} de ${nome}` }
}

export function SeletorMes({ mes, aoMudar, className }: { mes: string; aoMudar: (mes: string) => void; className?: string }) {
  const atual = mesAtual()
  const meses = Array.from({ length: 12 }, (_, i) => deslocarMes(atual, -i))
  if (!meses.includes(mes)) meses.push(mes)
  // No celular o seletor fica com a largura do texto (com letra grande, desce para baixo de
  // "Mês" em vez de passar da tela); a partir de 640 px, a largura fixa de sempre.
  return (
    <label className={cx('flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-muted-foreground', className)}>
      <span>Mês</span>
      <Select value={mes} onChange={(e) => aoMudar(e.target.value)} className="w-auto sm:w-52">
        {meses.map((m) => (
          <option key={m} value={m}>
            {maiuscula(formatarMesExtenso(m))}
          </option>
        ))}
      </Select>
    </label>
  )
}

// ───────────── Desde a última visita ─────────────

/** Há algo novo desde a última visita? (para não deixar um espaço vazio no cabeçalho) */
export function temNovidades(resumo: ResumoSindico | undefined): boolean {
  const n = resumo?.novidades
  return Boolean(n && n.desde && n.dialogosNovos + n.encerradosDesde + n.respostasSuporte > 0)
}

export function Novidades({ cid, resumo }: { cid: string; resumo: ResumoSindico | undefined }) {
  const n = resumo?.novidades
  if (!n || !temNovidades(resumo)) return null
  const partes: ReactNode[] = []
  if (n.dialogosNovos > 0) {
    partes.push(
      <TextLink key="novos" to={`/sindico/${cid}/dialogos`}>
        {pluralizar(n.dialogosNovos, 'diálogo novo', 'diálogos novos')}
      </TextLink>,
    )
  }
  if (n.encerradosDesde > 0) {
    partes.push(<span key="encerrados">{pluralizar(n.encerradosDesde, 'encerrado', 'encerrados')}</span>)
  }
  if (n.respostasSuporte > 0) {
    partes.push(
      <TextLink key="suporte" to={`/sindico/${cid}/suporte`}>
        {pluralizar(n.respostasSuporte, 'resposta do suporte', 'respostas do suporte')}
      </TextLink>,
    )
  }
  return (
    <p className="flex items-start gap-2 text-base text-foreground">
      <Sparkle className="mt-1 size-4 shrink-0 text-primary" aria-hidden />
      <span>
        Desde a sua última visita ({formatarRelativo(n.desde ?? '')}):{' '}
        {partes.map((p, i) => (
          <span key={i}>
            {i > 0 && (i === partes.length - 1 ? ' e ' : ', ')}
            {p}
          </span>
        ))}
        .
      </span>
    </p>
  )
}

// ───────────── Com você agora ─────────────

/** Quantos casos "Com você agora" lista antes do "E mais N esperando você". */
export const LIMITE_COM_VOCE = 5

/** Linhas que a lista vai mostrar (para o esqueleto da próxima visita). */
export function linhasComVoce(itens: ItemComVoce[] | undefined, limite = LIMITE_COM_VOCE): number {
  return Math.min((itens ?? []).filter((i) => i.vezDe === 'SINDICO').length, limite)
}

// Listas dentro do cartão: de ponta a ponta, separadas só pelos fios entre as linhas, com o texto
// alinhado ao do cartão (como as linhas de uma tabela).
const LISTA_NO_CARTAO = '-mx-(--card-spacing) divide-y'
const LINHA_NO_CARTAO = 'px-(--card-spacing)'

/** Esqueleto com a forma da lista: uma linha por caso que estava com você na última visita. */
function EsqueletoComVoce({ linhas }: { linhas: number }) {
  return (
    <div role="status" className="flex flex-col gap-3">
      <span className="sr-only">Carregando o que está com você…</span>
      {linhas === 0 ? (
        <p aria-hidden className="flex h-6 items-center">
          <Skeleton className="h-4 w-56" />
        </p>
      ) : (
        <ul aria-hidden className={LISTA_NO_CARTAO}>
          {Array.from({ length: linhas }, (_, i) => (
            <li key={i} className={cx('flex items-start gap-3 py-3', LINHA_NO_CARTAO)}>
              <Skeleton className="h-6 w-14" />
              <span className="flex flex-1 flex-col">
                <span className="flex h-6 items-center">
                  <Skeleton className="h-4 w-40 max-w-full" />
                </span>
                <span className="flex h-5 items-center">
                  <Skeleton className="h-3.5 w-52 max-w-full" />
                </span>
              </span>
            </li>
          ))}
        </ul>
      )}
      <p aria-hidden className="flex h-5 items-center">
        <Skeleton className="h-3.5 w-48" />
      </p>
    </div>
  )
}

export function ComVoceAgora({
  cid,
  consulta,
  limite = LIMITE_COM_VOCE,
  linhasEsqueleto,
}: {
  cid: string
  consulta: UseQueryResult<ItemComVoce[]>
  limite?: number
  /** Linhas da última visita: o esqueleto desenha a lista com elas. */
  linhasEsqueleto?: number
}) {
  if (consulta.isPending) {
    return linhasEsqueleto === undefined ? (
      <SkeletonTexto linhas={3} rotulo="Carregando o que está com você…" />
    ) : (
      <EsqueletoComVoce linhas={linhasEsqueleto} />
    )
  }
  if (consulta.isError) return <ErrorState erro={consulta.error} aoTentarDeNovo={() => void consulta.refetch()} />
  return <ListaComVoceAgora cid={cid} itens={consulta.data} limite={limite} />
}

function ListaComVoceAgora({ cid, itens, limite }: { cid: string; itens: ItemComVoce[]; limite: number }) {
  const agora = useAgora()
  const temOutros = useTemComVoceEmOutros(cid)
  const suaVez = itens.filter((i) => i.vezDe === 'SINDICO')
  const doMorador = itens.filter((i) => i.vezDe === 'MORADOR').length
  const volta = estadoVolta(`/sindico/${cid}`, 'Visão geral')

  return (
    <div className="flex flex-col gap-3">
      {suaVez.length === 0 ? (
        // Vazio aqui não é "tudo certo" quando há caso parado em outro condomínio da conta: ele vem
        // logo abaixo, com o caminho para lá.
        <div className="flex flex-col gap-2">
          <p className="flex items-center gap-2 text-base text-foreground">
            <CircleCheck className="size-5 shrink-0 text-acordo" aria-hidden />
            {temOutros ? 'Nada esperando por você neste condomínio.' : 'Nada esperando por você agora.'}
          </p>
          <ComVoceEmOutros cid={cid} />
        </div>
      ) : (
        // Com lugar no cartão (16rem), as placas formam uma coluna só (subgrade) e os nomes começam
        // todos no mesmo ponto; sem lugar (coluna estreita, letra grande), o nome desce para baixo
        // da placa em vez de se espremer ao lado dela. A lista sobe 8 px para perto do título: a
        // folga da primeira linha já separa os dois. A linha inteira abre o diálogo (o link do nome
        // se estica sobre ela), e a seta à direita mostra isso no toque.
        <div className="-my-2 @container">
          <ul className={cx(LISTA_NO_CARTAO, 'grid @3xs:grid-cols-[auto_minmax(0,1fr)] @3xs:gap-x-3')}>
            {suaVez.slice(0, limite).map((item) => (
              <li
                key={item.id}
                className={cx(
                  'group/linha relative flex flex-wrap items-start gap-x-3 gap-y-1 py-3 transition-colors duration-150 hover:bg-muted/50 active:bg-muted',
                  '@3xs:col-span-2 @3xs:grid @3xs:grid-cols-subgrid',
                  CLASSE_LINHA_COM_SETA,
                )}
              >
                <PlacaUnidade nome={item.unidadeRequerente} className="justify-self-start" />
                <div className="min-w-0 flex-[1_1_12rem]">
                  <TextLink
                    variante="linha"
                    to={`/sindico/${cid}/dialogos/${item.id}`}
                    state={volta}
                    aria-label={`${item.nomeRequerente}, ${nomeUnidade(item.unidadeRequerente)}, ${rotuloOrigem(item.origem)}, esperando ${formatarRelativo(item.atualizadoEm, agora)}`}
                  >
                    {item.nomeRequerente}
                  </TextLink>
                  <p className="text-sm text-muted-foreground">
                    {rotuloOrigem(item.origem)} · <Idade desde={item.atualizadoEm} prefixo="esperando" />
                  </p>
                </div>
                <SetaDaLinha />
              </li>
            ))}
          </ul>
        </div>
      )}
      <p className="flex flex-wrap gap-x-3 gap-y-1 text-sm text-muted-foreground">
        {suaVez.length > limite && <span>E mais {formatarNumero(suaVez.length - limite)} esperando você.</span>}
        {doMorador > 0 && <span>{pluralizar(doMorador, 'caso aguarda', 'casos aguardam')} o morador.</span>}
        <TextLink to={`/sindico/${cid}/com-voce`}>Abrir Com você</TextLink>
      </p>
    </div>
  )
}

// ───────────── O mês em números ─────────────

const CLASSE_VARIACAO_SEM_DADO =
  'block max-w-full text-sm font-normal text-pretty text-muted-foreground hyphens-auto [overflow-wrap:anywhere]'

/**
 * Abaixo de tantos encerrados (no mês ou no trecho comparado) a taxa não vira "melhora" nem
 * "piora": com 2 casos, 100% contra 87% é sorte, não tendência. O mesmo mínimo do Indicador.
 */
export const AMOSTRA_MINIMA = 5

/** Diálogos encerrados (com e sem acordo): a base da taxa de acordo. */
export function encerrados(c: Contagens): number {
  return c.acordos + c.semAcordo
}

/** A base da taxa por extenso: "2 de 2 encerrados com acordo" · "1 de 3 encerrados com acordo". */
export function contagemDeAcordos(c: Contagens): string {
  return `${formatarNumero(c.acordos)} de ${pluralizar(encerrados(c), 'encerrado', 'encerrados')} com acordo`
}

/** Poucos casos de um lado ou do outro para comparar as taxas. */
export function poucosParaComparar(atual: Contagens, anterior: Contagens): boolean {
  return encerrados(atual) < AMOSTRA_MINIMA || encerrados(anterior) < AMOSTRA_MINIMA
}

/** Variação de taxa na língua do síndico: "+13 p.p." vira "+13 pontos" ("+1 ponto"). */
export function emPontos(texto: string): string {
  return texto.replace(/(\d+) p\.p\./g, (_, n: string) => `${n} ${n === '1' ? 'ponto' : 'pontos'}`)
}

/**
 * Variação da taxa contra o trecho comparado (`comparacao.rotulo`): "1 a 6 de outubro" no mês em
 * curso, em que o anterior foi contado só até o mesmo dia e hora; "outubro" num mês fechado. Com
 * poucos encerrados (de um lado ou do outro), a base da taxa e "poucos casos para comparar" no
 * lugar da variação.
 */
function VariacaoTaxa({ atual, anterior, contra }: { atual: Contagens; anterior: Contagens; contra: string }) {
  if (atual.taxaAcordo === null || encerrados(atual) === 0) {
    return <span className={CLASSE_VARIACAO_SEM_DADO}>nenhum encerrado no mês</span>
  }
  const poucos = encerrados(atual) < AMOSTRA_MINIMA
  if (anterior.taxaAcordo === null) {
    return (
      <span className={CLASSE_VARIACAO_SEM_DADO}>
        {poucos && <span className="block">{contagemDeAcordos(atual)}</span>}
        <span aria-hidden>sem encerrados em {contra}</span>
        <span className="sr-only">sem diálogos encerrados em {contra} para comparar</span>
      </span>
    )
  }
  if (poucosParaComparar(atual, anterior)) {
    return (
      <span className={CLASSE_VARIACAO_SEM_DADO}>
        {poucos && <span className="block">{contagemDeAcordos(atual)}</span>}
        <span className="block">poucos casos para comparar</span>
      </span>
    )
  }
  // Mesmo cálculo do Indicador ("igual aos dias 1 a 6 de outubro"), com "pontos" no lugar de "p.p.".
  const variacao = calcularVariacao(atual.taxaAcordo, anterior.taxaAcordo, { formato: 'percentual', rotuloAnterior: contra })
  if (!variacao) return null
  const Icone = variacao.sentido === 'subiu' ? ArrowUpRight : variacao.sentido === 'caiu' ? ArrowDownRight : Equal
  const cor =
    variacao.avaliacao === 'bom' ? 'text-acordo' : variacao.avaliacao === 'ruim' ? 'text-sem-acordo' : 'text-muted-foreground'
  // A seta diz o sentido e a palavra diz se é bom ou ruim ("· melhora"), não só a cor. Em
  // coluna estreita a frase quebra em linhas alinhadas à direita; a seta vai dentro do texto,
  // junto da primeira palavra (só se separa dela se nem as duas couberem numa linha). Com letra
  // muito grande, a palavra que não cabe é hifenizada em vez de passar da tela.
  return (
    <span className={cx('block max-w-full text-sm font-normal text-pretty hyphens-auto [overflow-wrap:anywhere]', cor)}>
      <span aria-hidden>
        <Icone className="mr-1 inline-block size-4 align-[-0.1875em]" strokeWidth={2.25} />
        {emPontos(variacao.texto)}
        {/* o ponto fica preso à palavra (espaço sem quebra); a linha pode quebrar antes dele */}
        {variacao.julgamento && `\u00a0· ${variacao.julgamento}`}
      </span>
      <span className="sr-only">
        {variacao.julgamento ? `${variacao.falado}, ${variacao.julgamento}` : variacao.falado}
      </span>
    </span>
  )
}

/** Duração por extenso, para o síndico: "45 minutos" · "18 horas" · "1 dia" · "5 dias e 15 horas". */
export function duracaoPorExtenso(horas: number): string {
  if (!Number.isFinite(horas) || horas < 0) return '—'
  if (horas < 1) return pluralizar(Math.max(1, Math.round(horas * 60)), 'minuto', 'minutos')
  const total = Math.round(horas)
  if (total < 24) return pluralizar(total, 'hora', 'horas')
  const dias = pluralizar(Math.floor(total / 24), 'dia', 'dias')
  const resto = total % 24
  return resto ? `${dias} e ${pluralizar(resto, 'hora', 'horas')}` : dias
}

export function MesEmNumeros({ resumo }: { resumo: ResumoSindico }) {
  const m = resumo.mesAtual
  const itens: ItemDescricao[] = [
    { id: 'abertos', termo: 'Diálogos abertos', valor: formatarNumero(m.abertos) },
    { id: 'acordos', termo: 'Acordos', valor: formatarNumero(m.acordos) },
    { id: 'sem', termo: 'Sem acordo', valor: formatarNumero(m.semAcordo) },
    { id: 'direcionados', termo: 'Direcionados a você', valor: formatarNumero(m.direcionadosAoSindico) },
    { id: 'levados', termo: 'Levados a você', valor: formatarNumero(m.levadosAoSindico) },
    {
      id: 'taxa',
      termo: 'Taxa de acordo',
      valor: (
        <span className="flex min-w-0 flex-col items-end">
          <span>{formatarPercentual(m.taxaAcordo)}</span>
          <VariacaoTaxa atual={m} anterior={resumo.mesAnterior} contra={resumo.comparacao.rotulo} />
        </span>
      ),
    },
  ]
  if (m.tempoMedianoAcordoHoras !== null) {
    // A mediana dita como o síndico a usaria: metade dos acordos saiu em até esse tempo.
    itens.push({
      id: 'tempo',
      termo: m.acordos > 1 ? 'Metade dos acordos saiu em até' : 'Tempo até o acordo',
      valor: duracaoPorExtenso(m.tempoMedianoAcordoHoras),
    })
  }
  if (resumo.criticos.mes > 0) {
    itens.push({ id: 'criticos', termo: 'Situações graves, fora da mediação', valor: formatarNumero(resumo.criticos.mes) })
  }
  return (
    <div className="flex flex-col gap-2">
      <DescriptionList variante="pontilhada" itens={itens} />
      <p className="text-sm text-muted-foreground">A taxa de acordo conta os diálogos encerrados no mês.</p>
    </div>
  )
}

// ───────────── Unidade escolhida na fachada ─────────────

/** "smooth", ou "auto" para quem pediu menos movimento ao sistema. */
export function rolagemSuave(): ScrollBehavior {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth'
}

const MAX_ATIVOS_NO_PAINEL = 5

/** Lista "Em andamento" do painel enquanto carrega, já com o número de linhas que virá. */
function EsqueletoAtivos({ quantos }: { quantos: number }) {
  if (quantos === 0) {
    return (
      <p aria-hidden className="flex h-6 items-center">
        <Skeleton className="h-4 w-64 max-w-full" />
      </p>
    )
  }
  return (
    <>
      <p aria-hidden className="mb-2 flex h-5 items-center">
        <Skeleton className="h-3.5 w-24" />
      </p>
      <ul aria-hidden className={LISTA_NO_CARTAO}>
        {Array.from({ length: quantos }, (_, i) => (
          <li key={i} className={cx('flex items-center justify-between gap-3 py-2.5', LINHA_NO_CARTAO)}>
            <Skeleton className="h-6 w-32" />
            <Skeleton className="h-6 w-28" />
          </li>
        ))}
      </ul>
    </>
  )
}

export function UnidadeNaFachada({
  id,
  cid,
  unidade,
  aoFechar,
  pedidoDeFoco,
  className,
}: {
  /** Para a fachada apontar a unidade escolhida para este painel (aria-controls). */
  id?: string
  cid: string
  unidade: UnidadePredio
  aoFechar: () => void
  /**
   * Ligado quando a pessoa acabou de escolher a unidade: no celular, onde o painel fica abaixo
   * do prédio, o foco vai para ele (o painel é desligado depois de usado).
   */
  pedidoDeFoco?: RefObject<boolean>
  className?: string
}) {
  const ref = useRef<HTMLElement>(null)
  const tituloRef = useRef<HTMLHeadingElement>(null)
  // No celular o painel nasce abaixo do prédio: traz para a vista e, se veio de uma escolha,
  // leva o foco junto (a janela escolhida sairia da tela com o foco nela).
  useEffect(() => {
    const pedido = pedidoDeFoco?.current ?? false
    if (pedidoDeFoco) pedidoDeFoco.current = false
    if (!window.matchMedia('(max-width: 1023.98px)').matches) return
    if (pedido) tituloRef.current?.focus({ preventScroll: true })
    ref.current?.scrollIntoView({ block: 'nearest', behavior: rolagemSuave() })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  const ativos = useDialogos(cid, { unidade: unidade.nome, estado: ESTADOS_ABERTOS, tamanho: MAX_ATIVOS_NO_PAINEL })
  const volta = estadoVolta(`/sindico/${cid}?unidade=${encodeURIComponent(unidade.nome)}`, 'Visão geral')
  const lista = ativos.data?.itens ?? []
  const nome = encodeURIComponent(unidade.nome)
  return (
    <CartaoPainel
      id={id}
      refSecao={ref}
      refTitulo={tituloRef}
      className={className}
      titulo={<PlacaUnidade nome={unidade.nome} tamanho="lg" />}
      descricao={
        <>
          <p>
            {unidade.moradores === 0
              ? 'Nenhum morador cadastrado'
              : `${pluralizar(unidade.moradores, 'morador', 'moradores')}, ${formatarNumero(unidade.comWhatsapp)} com WhatsApp`}
          </p>
          {!unidade.ativa && <Badge className="mt-1">Unidade desativada</Badge>}
        </>
      }
      fechar={{ rotulo: 'Fechar a unidade', aoFechar }}
      rodape={
        <p className="flex flex-wrap gap-x-4 gap-y-1 text-sm">
          <TextLink to={`/sindico/${cid}/dialogos?unidade=${nome}`}>Todos os diálogos da unidade</TextLink>
          <TextLink to={`/sindico/${cid}/moradores?unidade=${nome}`}>Moradores da unidade</TextLink>
        </p>
      }
    >
      {ativos.isPending ? (
        <div role="status">
          <span className="sr-only">Carregando os diálogos da unidade…</span>
          <EsqueletoAtivos quantos={Math.min(unidade.dialogosAtivos, MAX_ATIVOS_NO_PAINEL)} />
        </div>
      ) : ativos.isError ? (
        <ErrorState erro={ativos.error} aoTentarDeNovo={() => void ativos.refetch()} />
      ) : lista.length === 0 ? (
        <p className="text-base text-muted-foreground">Nenhum diálogo em andamento envolvendo esta unidade.</p>
      ) : (
        <>
          <p className="mb-2 text-sm font-medium text-foreground">Em andamento</p>
          <ul className={LISTA_NO_CARTAO}>
            {lista.map((d) => (
              <li
                key={d.id}
                className={cx(
                  'relative flex flex-wrap items-center justify-between gap-x-3 gap-y-1 py-2.5 transition-colors duration-150 hover:bg-muted/50',
                  LINHA_NO_CARTAO,
                )}
              >
                <TextLink variante="linha" to={`/sindico/${cid}/dialogos/${d.id}`} state={volta} aria-label={rotuloLinkDialogo(d)}>
                  <ParDeUnidades dialogo={d} tamanho="sm" />
                </TextLink>
                <StatusBadge estado={d.estado} />
              </li>
            ))}
          </ul>
        </>
      )}
    </CartaoPainel>
  )
}

// ───────────── O prédio enquanto carrega ─────────────

/**
 * Esqueleto da fachada. Com a medida da última visita (mesma tela), reserva a altura exata e
 * desenha as torres na proporção dos finais; sem ela, um bloco do tamanho de um prédio baixo.
 */
export function EsqueletoPredio({ altura, forma }: { altura?: number; forma?: FormaPredio }) {
  const torres = altura !== undefined && forma && forma.torres.length > 0 ? forma.torres : null
  return (
    <div role="status" className="flex flex-col items-center gap-3" style={altura !== undefined ? { height: altura } : undefined}>
      <span className="sr-only">Carregando o prédio…</span>
      {torres ? (
        <span aria-hidden className="flex min-h-0 w-full max-w-xl flex-1 items-stretch justify-center gap-[18px]">
          {torres.map((finais, i) => (
            <span key={i} className="block min-w-12" style={{ flex: `${finais} 1 0`, maxWidth: `${finais * 4}rem` }}>
              <Skeleton className="h-full w-full" />
            </span>
          ))}
        </span>
      ) : (
        <Skeleton className={altura !== undefined ? 'min-h-0 w-56 flex-1' : 'h-80 w-56'} />
      )}
      <Skeleton className="h-4 w-3/4 shrink-0" />
    </div>
  )
}

// ───────────── Diálogos recentes ─────────────

export function DialogosRecentes({
  cid,
  consulta,
}: {
  cid: string
  consulta: UseQueryResult<Pagina<DialogoLinha>>
}) {
  if (consulta.isError && !consulta.data) {
    return <ErrorState erro={consulta.error} aoTentarDeNovo={() => void consulta.refetch()} />
  }
  return (
    <Table
      colunas={colunasDialogos({ comAceite: false })}
      linhas={consulta.data?.itens ?? []}
      chave={(d) => d.id}
      legenda="Diálogos mais recentes do condomínio"
      larguraMinima={35}
      linkLinha={(d) => `/sindico/${cid}/dialogos/${d.id}`}
      estadoLink={() => estadoVolta(`/sindico/${cid}`, 'Visão geral')}
      rotuloLink={rotuloLinkDialogo}
      destacar={(d) => d.novo}
      carregando={consulta.isPending}
      linhasEsqueleto={4}
      vazio={
        <EmptyState
          icone={MessagesSquare}
          titulo="Nenhum diálogo ainda"
          descricao="Quando um morador abrir um diálogo com a SophIA pelo WhatsApp, ele aparece aqui. Moradores com WhatsApp cadastrado já podem começar."
        />
      }
    />
  )
}
