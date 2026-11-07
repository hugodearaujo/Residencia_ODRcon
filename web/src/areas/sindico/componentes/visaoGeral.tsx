// Peças da visão geral do síndico, usadas nos dois visuais (Prédio e Padrão).

import type { UseQueryResult } from '@tanstack/react-query'
import { ArrowDownRight, ArrowUpRight, CircleCheck, Equal, MessagesSquare, Sparkle, X } from 'lucide-react'
import { useEffect, useRef, type ReactNode } from 'react'
import { Link } from 'react-router'
import { useDialogos } from '@/api/sindico'
import type { DialogoLinha, ItemComVoce, Pagina, ResumoSindico, UnidadePredio } from '@/api/tipos'
import {
  Badge,
  DescriptionList,
  EmptyState,
  ErrorState,
  IconButton,
  Select,
  SkeletonTexto,
  StatusBadge,
  Table,
  TextLink,
  type ItemDescricao,
} from '@/components/ui'
import { calcularVariacao } from '@/components/viz'
import { cx } from '@/lib/cx'
import {
  deslocarMes,
  formatarHoras,
  formatarMesExtenso,
  formatarNumero,
  formatarPercentual,
  formatarRelativo,
  mesAtual,
  pluralizar,
} from '@/lib/formato'
import { ESTADOS_ABERTOS, rotuloOrigem } from '@/lib/rotulos'
import { colunasDialogos, rotuloLinkDialogo } from './colunasDialogos'
import { Idade } from './marcas'
import { ParDeUnidades, PlacaUnidade } from './Unidades'
import { estadoVolta } from './voltar'

/** "outubro" (sem o ano) */
export function nomeDoMes(mes: string): string {
  return formatarMesExtenso(mes).split(' de ')[0]
}

function maiuscula(texto: string): string {
  return texto.charAt(0).toUpperCase() + texto.slice(1)
}

// ───────────── Mês ─────────────

export function SeletorMes({ mes, aoMudar, className }: { mes: string; aoMudar: (mes: string) => void; className?: string }) {
  const atual = mesAtual()
  const meses = Array.from({ length: 12 }, (_, i) => deslocarMes(atual, -i))
  if (!meses.includes(mes)) meses.push(mes)
  return (
    <label className={cx('flex items-center gap-2 text-sm text-tinta-2', className)}>
      <span>Mês</span>
      <Select value={mes} onChange={(e) => aoMudar(e.target.value)} className="w-52">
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
    <p className="flex items-start gap-2 text-base text-tinta">
      <Sparkle className="mt-1 size-4 shrink-0 text-marca" aria-hidden />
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

export function ComVoceAgora({
  cid,
  consulta,
  limite = 5,
}: {
  cid: string
  consulta: UseQueryResult<ItemComVoce[]>
  limite?: number
}) {
  if (consulta.isPending) return <SkeletonTexto linhas={3} rotulo="Carregando o que está com você…" />
  if (consulta.isError) return <ErrorState erro={consulta.error} aoTentarDeNovo={() => void consulta.refetch()} />
  const itens = consulta.data
  const suaVez = itens.filter((i) => i.vezDe === 'SINDICO')
  const doMorador = itens.filter((i) => i.vezDe === 'MORADOR').length
  const volta = estadoVolta(`/sindico/${cid}`, 'Visão geral')

  return (
    <div className="flex flex-col gap-3">
      {suaVez.length === 0 ? (
        <p className="flex items-center gap-2 text-base text-tinta">
          <CircleCheck className="size-5 shrink-0 text-acordo" aria-hidden />
          Nada esperando por você agora.
        </p>
      ) : (
        <ul className="divide-y divide-fio border-y border-fio">
          {suaVez.slice(0, limite).map((item) => (
            <li key={item.id} className="relative flex items-start gap-3 py-3 transition-colors duration-150 hover:bg-superficie-2/60">
              <PlacaUnidade nome={item.unidadeRequerente} />
              <div className="min-w-0 flex-1">
                <Link
                  to={`/sindico/${cid}/dialogos/${item.id}`}
                  state={volta}
                  className="font-semibold text-tinta decoration-marca/50 underline-offset-4 after:absolute after:inset-0 after:content-[''] hover:underline focus-visible:outline-none focus-visible:after:outline-2 focus-visible:after:outline-offset-[-2px] focus-visible:after:outline-anel"
                >
                  {item.nomeRequerente}
                </Link>
                <p className="text-sm text-tinta-2">
                  {rotuloOrigem(item.origem)} · <Idade desde={item.atualizadoEm} prefixo="esperando" />
                </p>
              </div>
            </li>
          ))}
        </ul>
      )}
      <p className="flex flex-wrap gap-x-3 gap-y-1 text-sm text-tinta-2">
        {suaVez.length > limite && <span>E mais {formatarNumero(suaVez.length - limite)} esperando você.</span>}
        {doMorador > 0 && <span>{pluralizar(doMorador, 'caso aguarda', 'casos aguardam')} o morador.</span>}
        <TextLink to={`/sindico/${cid}/com-voce`}>Abrir Com você</TextLink>
      </p>
    </div>
  )
}

// ───────────── O mês em números ─────────────

/**
 * Variação da taxa contra o trecho comparado (`comparacao.rotulo`): "1 a 6 de outubro" no mês em
 * curso, em que o anterior foi contado só até o mesmo dia e hora; "outubro" num mês fechado.
 */
function VariacaoTaxa({ atual, anterior, contra }: { atual: number | null; anterior: number | null; contra: string }) {
  if (atual === null) {
    return <span className="text-sm font-normal text-tinta-2">nenhum encerrado no mês</span>
  }
  if (anterior === null) {
    return (
      <span className="text-sm font-normal text-tinta-2">
        <span aria-hidden>sem encerrados em {contra}</span>
        <span className="sr-only">sem diálogos encerrados em {contra} para comparar</span>
      </span>
    )
  }
  // Mesmo cálculo e mesmas palavras do Indicador ("igual aos dias 1 a 6 de outubro").
  const variacao = calcularVariacao(atual, anterior, { formato: 'percentual', rotuloAnterior: contra })
  if (!variacao) return null
  const Icone = variacao.sentido === 'subiu' ? ArrowUpRight : variacao.sentido === 'caiu' ? ArrowDownRight : Equal
  const cor =
    variacao.avaliacao === 'bom' ? 'text-acordo' : variacao.avaliacao === 'ruim' ? 'text-sem-acordo' : 'text-tinta-2'
  return (
    <span className={cx('inline-flex items-center gap-1 text-sm font-normal', cor)}>
      <Icone className="size-4 shrink-0" strokeWidth={2.25} aria-hidden />
      <span aria-hidden>{variacao.texto}</span>
      <span className="sr-only">{variacao.falado}</span>
    </span>
  )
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
        <span className="flex flex-col items-end">
          <span>{formatarPercentual(m.taxaAcordo)}</span>
          <VariacaoTaxa atual={m.taxaAcordo} anterior={resumo.mesAnterior.taxaAcordo} contra={resumo.comparacao.rotulo} />
        </span>
      ),
    },
  ]
  if (m.tempoMedianoAcordoHoras !== null) {
    itens.push({ id: 'tempo', termo: 'Tempo até o acordo (mediana)', valor: formatarHoras(m.tempoMedianoAcordoHoras) })
  }
  if (resumo.criticos.mes > 0) {
    itens.push({ id: 'criticos', termo: 'Situações graves, fora da mediação', valor: formatarNumero(resumo.criticos.mes) })
  }
  return (
    <div className="flex flex-col gap-2">
      <DescriptionList variante="pontilhada" itens={itens} />
      <p className="text-sm text-tinta-2">A taxa de acordo conta os diálogos encerrados no mês.</p>
    </div>
  )
}

// ───────────── Unidade escolhida na fachada ─────────────

export function UnidadeNaFachada({
  cid,
  unidade,
  aoFechar,
  className,
}: {
  cid: string
  unidade: UnidadePredio
  aoFechar: () => void
  className?: string
}) {
  const ref = useRef<HTMLElement>(null)
  // No celular o painel nasce abaixo do prédio: traz para a vista sem tirar o foco da janela.
  useEffect(() => {
    if (window.matchMedia('(max-width: 1023.98px)').matches) {
      ref.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' })
    }
  }, [])
  const ativos = useDialogos(cid, { unidade: unidade.nome, estado: ESTADOS_ABERTOS, tamanho: 5 })
  const volta = estadoVolta(`/sindico/${cid}?unidade=${encodeURIComponent(unidade.nome)}`, 'Visão geral')
  const lista = ativos.data?.itens ?? []
  const nome = encodeURIComponent(unidade.nome)
  return (
    <section
      ref={ref}
      aria-label={`Unidade ${unidade.nome}`}
      className={cx('min-w-0 rounded-md border border-fio bg-superficie p-4 sm:p-5', className)}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <PlacaUnidade nome={unidade.nome} tamanho="lg" />
          <div className="text-sm text-tinta-2">
            <p>
              {unidade.moradores === 0
                ? 'Nenhum morador cadastrado'
                : `${pluralizar(unidade.moradores, 'morador', 'moradores')}, ${formatarNumero(unidade.comWhatsapp)} com WhatsApp`}
            </p>
            {!unidade.ativa && <Badge className="mt-1">Unidade desativada</Badge>}
          </div>
        </div>
        <IconButton icone={X} rotulo="Fechar a unidade" onClick={aoFechar} className="-mt-1 -mr-1" />
      </div>
      <div className="mt-4">
        {ativos.isPending ? (
          <SkeletonTexto linhas={2} />
        ) : ativos.isError ? (
          <ErrorState erro={ativos.error} aoTentarDeNovo={() => void ativos.refetch()} />
        ) : lista.length === 0 ? (
          <p className="text-base text-tinta-2">Nenhum diálogo em andamento envolvendo esta unidade.</p>
        ) : (
          <>
            <p className="mb-2 text-sm font-medium text-tinta">Em andamento</p>
            <ul className="divide-y divide-fio border-y border-fio">
              {lista.map((d) => (
                <li key={d.id} className="relative flex flex-wrap items-center justify-between gap-x-3 gap-y-1 py-2.5">
                  <Link
                    to={`/sindico/${cid}/dialogos/${d.id}`}
                    state={volta}
                    aria-label={rotuloLinkDialogo(d)}
                    className="rounded-xs after:absolute after:inset-0 after:content-[''] focus-visible:outline-none focus-visible:after:outline-2 focus-visible:after:outline-offset-[-2px] focus-visible:after:outline-anel"
                  >
                    <ParDeUnidades dialogo={d} tamanho="sm" />
                  </Link>
                  <StatusBadge estado={d.estado} />
                </li>
              ))}
            </ul>
          </>
        )}
      </div>
      <p className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-sm">
        <TextLink to={`/sindico/${cid}/dialogos?unidade=${nome}`}>Todos os diálogos da unidade</TextLink>
        <TextLink to={`/sindico/${cid}/moradores?unidade=${nome}`}>Moradores da unidade</TextLink>
      </p>
    </section>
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
