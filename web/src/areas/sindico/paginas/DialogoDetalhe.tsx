// Detalhe do diálogo. Privacidade é do servidor: sem ser parte, `conteudo` vem nulo e a tela
// não pede nem mostra nada da conversa; só situação, aceites, linha do tempo e o termo de acordo.
import type { LucideIcon } from 'lucide-react'
import {
  ArrowUpRight,
  Ban,
  BookOpenText,
  ChevronRight,
  CircleCheck,
  CircleX,
  FileClock,
  FileX2,
  Handshake,
  Lock,
  MessageSquarePlus,
  MessageSquareReply,
  MessagesSquare,
  Scale,
  SearchX,
  ShieldAlert,
  Smartphone,
  UserRound,
} from 'lucide-react'
import { useParams } from 'react-router'
import { cn } from 'cn'
import { eApiError } from '@/api/http'
import { useDialogo } from '@/api/sindico'
import type { AceiteRequerido, DialogoDetalhe as Dialogo, TipoEventoLinhaDoTempo } from '@/api/tipos'
import { Card, CardContent, CardHeader } from '@/components/shadcn/card'
import {
  AceiteBadge,
  ButtonLink,
  Callout,
  DocumentoTexto,
  EmptyState,
  ErrorState,
  PageHeader,
  Section,
  Skeleton,
  SkeletonTexto,
  StatusBadge,
  TextLink,
  Timeline,
  type ItemTimeline,
} from '@/components/ui'
import { cx } from '@/lib/cx'
import { formatarData, formatarDataHora } from '@/lib/formato'
import { estaAberto, ROTULO_EVENTO, ROTULO_TIPO_DIALOGO, TOM_EVENTO } from '@/lib/rotulos'
import { CLASSE_CARTAO } from '../componentes/CartaoPainel'
import { MarcaNovo, OrigemBadge } from '../componentes/marcas'
import { Transcricao, type EntradaTranscricao } from '../componentes/Transcricao'
import { nomeUnidade, ParDeUnidades, PlacaSindico, PlacaUnidade, textoPar } from '../componentes/Unidades'
import { buscaLembrada, estadoVolta, useVolta, type Volta } from '../componentes/voltar'
import { useCondominioAtual } from '../condominio'

const ICONE_EVENTO: Record<TipoEventoLinhaDoTempo, LucideIcon> = {
  ABERTO: MessageSquarePlus,
  ACEITE: CircleCheck,
  RESPOSTA: MessageSquareReply,
  PROPOSTA: Scale,
  ACORDO: Handshake,
  SEM_ACORDO: CircleX,
  RECUSADO: Ban,
  ENCERRADO_PELA_SOPHIA: ShieldAlert,
  LEVADO_AO_SINDICO: ArrowUpRight,
}

const TEXTO_PRIVACIDADE =
  'A conversa é privada entre os moradores e a SophIA. Você acompanha o andamento, o termo de aceite e, quando há acordo, o termo de acordo.'

export default function DialogoDetalhe() {
  const { cid } = useCondominioAtual()
  const { id } = useParams()
  const consulta = useDialogo(cid, id)
  const volta = useVolta({ para: `/sindico/${cid}/dialogos${buscaLembrada(`dialogos:${cid}`)}`, rotulo: 'Diálogos' })

  if (consulta.isPending) return <Carregando volta={volta} />

  if (consulta.isError) {
    if (eApiError(consulta.error) && consulta.error.status === 404) {
      return (
        <>
          <PageHeader titulo="Diálogo não encontrado" voltar={volta} />
          <EmptyState
            icone={SearchX}
            titulo="Não encontramos este diálogo"
            descricao="O endereço pode estar incompleto ou o diálogo é de outro condomínio. Volte para a lista e abra o diálogo por lá."
            acao={
              <ButtonLink to={`/sindico/${cid}/dialogos`} variante="primario">
                Ver os diálogos
              </ButtonLink>
            }
          />
        </>
      )
    }
    return (
      <>
        <PageHeader titulo="Diálogo" voltar={volta} />
        <ErrorState erro={consulta.error} aoTentarDeNovo={() => void consulta.refetch()} />
      </>
    )
  }

  const d = consulta.data
  const parte = d.sindicoEParte && d.conteudo !== null
  const comVoce = d.tipo === 'SINDICO'

  return (
    <>
      <PageHeader
        voltar={volta}
        tituloDocumento={`Diálogo ${textoPar(d)}`}
        titulo={
          <span className="inline-flex flex-wrap items-center gap-x-3 gap-y-2">
            <span>Diálogo</span>
            <ParDeUnidades dialogo={d} tamanho="lg" />
          </span>
        }
        descricao={descricaoCabecalho(d)}
      >
        <StatusBadge estado={d.estado} />
        {d.origem && <OrigemBadge origem={d.origem} />}
        {d.novo && <MarcaNovo />}
      </PageHeader>

      {!d.sindicoEParte && (
        <Callout tom="info" icone={Lock} className="mb-4 max-w-[72ch] md:mb-6">
          {TEXTO_PRIVACIDADE}
        </Callout>
      )}

      {comVoce && estaAberto(d.estado) && <AvisoDaVez d={d} />}

      <div className="flex flex-col gap-4 md:gap-6 xl:grid xl:grid-cols-[minmax(0,72ch)_minmax(20rem,1fr)] xl:items-start">
        <aside
          aria-label="Andamento do diálogo"
          className="flex max-w-[72ch] min-w-0 flex-col gap-4 md:gap-6 xl:col-start-2 xl:row-start-1 xl:max-w-[30rem]"
        >
          <TermoDeAceite d={d} />
          <Section titulo="Linha do tempo" descricao="Só os passos e os horários, sem o que foi dito.">
            <Timeline itens={itensLinhaDoTempo(d)} />
          </Section>
          <Ligados d={d} cid={cid} />
        </aside>

        <div
          className={cx(
            'flex max-w-[72ch] min-w-0 flex-col gap-4 md:gap-6 xl:col-start-1 xl:row-start-1',
            parte && 'order-first xl:order-none',
          )}
        >
          {parte && d.conteudo && <Conteudo d={d} />}
          {d.termoAcordo ? (
            <DocumentoTexto
              titulo="Termo de acordo"
              subtitulo={d.encerradoEm ? `Acordo registrado em ${formatarDataHora(d.encerradoEm)}` : undefined}
              texto={d.termoAcordo}
            />
          ) : (
            !parte && <SemTermo d={d} cid={cid} />
          )}
        </div>
      </div>
    </>
  )
}

function descricaoCabecalho(d: Dialogo): string {
  const tipo = d.tipo === 'SINDICO' ? 'Com você, como síndico' : ROTULO_TIPO_DIALOGO.VIZINHO
  const aberto = `aberto em ${formatarDataHora(d.abertoEm)}`
  const fim = d.encerradoEm ? `encerrado em ${formatarDataHora(d.encerradoEm)}` : `última movimentação em ${formatarDataHora(d.atualizadoEm)}`
  return `${tipo} · ${aberto} · ${fim}`
}

// ───────────── Vez de quem ─────────────

function AvisoDaVez({ d }: { d: Dialogo }) {
  // Diálogo com o síndico: ele é o requerido. Nos AGUARDANDO_REQUERIDO_* a vez é dele.
  const suaVez = d.estado === 'AGUARDANDO_REQUERIDO_ACEITAR' || d.estado === 'AGUARDANDO_REQUERIDO_PROPOSTA'
  return suaVez ? (
    <Callout tom="aviso" icone={Smartphone} titulo="É a sua vez de responder" className="mb-4 max-w-[72ch] md:mb-6">
      Responda pela SophIA, no WhatsApp: ela reescreve sua mensagem com cuidado e você confirma o texto antes do envio.
      O painel é só para acompanhar.
    </Callout>
  ) : (
    <Callout tom="info" icone={Smartphone} titulo="O morador está avaliando sua resposta" className="mb-4 max-w-[72ch] md:mb-6">
      Quando ele responder, a SophIA avisa você pelo WhatsApp.
    </Callout>
  )
}

// ───────────── Termo de aceite ─────────────

function textoAceiteRequerido(aceite: AceiteRequerido, em: string | null): string {
  switch (aceite) {
    case 'ACEITO':
      return em ? `Aceitou o termo e respondeu em ${formatarDataHora(em)}` : 'Aceitou o termo e respondeu'
    case 'RECUSADO':
      return em ? `Não aceitou; o diálogo foi encerrado em ${formatarDataHora(em)}` : 'Não aceitou o convite'
    case 'ENCERRADO_PELA_SOPHIA':
      return em ? `A SophIA encerrou o diálogo em ${formatarDataHora(em)}` : 'A SophIA encerrou o diálogo'
    default:
      return 'Ainda não respondeu ao convite'
  }
}

function TermoDeAceite({ d }: { d: Dialogo }) {
  const voce = d.tipo === 'SINDICO'
  return (
    <Section titulo="Termo de aceite" descricao={`Versão ${d.termoAceite.versao}, o mesmo texto que a SophIA mostra no WhatsApp.`}>
      {/* As duas partes separadas por um fio, sem moldura própria (o cartão já é a moldura); outro
          fio separa as partes do texto do termo. */}
      <ul className="divide-y">
        <li className="flex flex-col gap-2 pb-3.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="inline-flex flex-wrap items-center gap-2">
              <PlacaUnidade nome={d.unidadeRequerente} />
              <span className="text-sm text-muted-foreground">abriu o diálogo</span>
            </span>
            <AceiteBadge aceite={d.aceite.requerente} />
          </div>
          <p className="text-sm text-muted-foreground">Aceitou o termo ao abrir, em {formatarDataHora(d.aceite.requerenteEm)}</p>
        </li>
        <li className="flex flex-col gap-2 py-3.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="inline-flex flex-wrap items-center gap-2">
              {d.unidadeRequerida ? <PlacaUnidade nome={d.unidadeRequerida} /> : <PlacaSindico voce />}
              <span className="text-sm text-muted-foreground">{voce ? 'recebeu o convite, como síndico' : 'recebeu o convite'}</span>
            </span>
            <AceiteBadge aceite={d.aceite.requerido} />
          </div>
          <p className="text-sm text-muted-foreground">{textoAceiteRequerido(d.aceite.requerido, d.aceite.requeridoEm)}</p>
        </li>
      </ul>
      <details className="group border-t pt-2">
        <summary className="inline-flex min-h-9 cursor-pointer list-none items-center gap-1.5 rounded-xs text-base font-medium text-primary select-none hover:underline pointer-coarse:min-h-11 [&::-webkit-details-marker]:hidden">
          <ChevronRight className="size-4 transition-transform duration-150 group-open:rotate-90" aria-hidden />
          Ler os {d.termoAceite.texto.length} itens do termo
        </summary>
        <ol className="mt-2 flex list-decimal flex-col gap-2 pl-10 text-base text-tinta marker:font-semibold marker:text-tinta-2">
          {d.termoAceite.texto.map((item, i) => (
            <li key={i} className="pl-1">
              {item}
            </li>
          ))}
        </ol>
      </details>
    </Section>
  )
}

// ───────────── Linha do tempo ─────────────

function itensLinhaDoTempo(d: Dialogo): ItemTimeline[] {
  return d.linhaDoTempo.map((e, i) => ({
    id: `${e.tipo}-${e.em}-${i}`,
    titulo: ROTULO_EVENTO[e.tipo],
    descricao: e.texto,
    em: e.em,
    icone: ICONE_EVENTO[e.tipo],
    tom: TOM_EVENTO[e.tipo],
  }))
}

// ───────────── Diálogos ligados ─────────────

function Ligados({ d, cid }: { d: Dialogo; cid: string }) {
  if (!d.casoOrigemId && !d.levadoAoSindicoId) return null
  const aqui = estadoVolta(`/sindico/${cid}/dialogos/${d.id}`, `Diálogo ${textoPar(d)}`)
  return (
    <Section titulo="Diálogos ligados">
      <ul className="flex flex-col gap-3 text-base">
        {d.casoOrigemId && (
          <li className="flex gap-3">
            <MessagesSquare className="mt-0.5 size-5 shrink-0 text-tinta-2" aria-hidden />
            <p>
              Este caso chegou a você depois de um diálogo entre vizinhos que terminou sem acordo.{' '}
              <TextLink to={`/sindico/${cid}/dialogos/${d.casoOrigemId}`} state={aqui}>
                Ver o diálogo de origem
              </TextLink>
            </p>
          </li>
        )}
        {d.levadoAoSindicoId && (
          <li className="flex gap-3">
            <ArrowUpRight className="mt-0.5 size-5 shrink-0 text-tinta-2" aria-hidden />
            <p>
              Sem acordo aqui, o morador levou o assunto a você.{' '}
              <TextLink to={`/sindico/${cid}/dialogos/${d.levadoAoSindicoId}`} state={aqui}>
                Ver o caso com você
              </TextLink>
            </p>
          </li>
        )}
      </ul>
    </Section>
  )
}

// ───────────── Conteúdo (só quando o síndico é parte) ─────────────

function Conteudo({ d }: { d: Dialogo }) {
  const conteudo = d.conteudo
  if (!conteudo) return null
  const quemAbriu = nomeUnidade(d.unidadeRequerente)
  const entradas: (EntradaTranscricao & { ordem: number })[] = [
    {
      id: 'descricao',
      ordem: new Date(d.abertoEm).getTime(),
      autor: d.tipo === 'SINDICO' ? quemAbriu : `${quemAbriu}, ao abrir`,
      papel: 'outro',
      icone: UserRound,
      em: d.abertoEm,
      texto: conteudo.descricao,
      nota: d.tipo === 'SINDICO' ? 'O que o morador pediu a você' : 'O que motivou o diálogo',
    },
    ...conteudo.mensagens.map((m, i) => ({
      id: `m-${i}`,
      ordem: new Date(m.em).getTime(),
      autor: m.autor === 'VOCE' ? 'Você' : m.unidade ? nomeUnidade(m.unidade) : 'Morador',
      papel: (m.autor === 'VOCE' ? 'voce' : 'outro') as EntradaTranscricao['papel'],
      icone: UserRound,
      em: m.em,
      texto: m.texto,
    })),
  ]
  if (conteudo.proposta) {
    const evento = d.linhaDoTempo.find((e) => e.tipo === 'PROPOSTA')
    entradas.push({
      id: 'proposta',
      ordem: evento ? new Date(evento.em).getTime() : Number.MAX_SAFE_INTEGER,
      autor: 'SophIA',
      papel: 'apoio',
      icone: Scale,
      em: evento?.em ?? null,
      texto: conteudo.proposta,
      nota: 'Proposta de meio-termo',
    })
  }
  entradas.sort((a, b) => a.ordem - b.ordem)

  return (
    <Section
      titulo={d.tipo === 'SINDICO' ? 'O que foi dito a você' : 'A conversa'}
      descricao="Você é parte deste diálogo, por isso vê o que foi escrito. As mensagens chegam reescritas pela SophIA."
    >
      <Transcricao entradas={entradas} rotulo="Mensagens do diálogo, da primeira para a última" className="-my-2" />
      {d.tipo !== 'SINDICO' && estaAberto(d.estado) && (
        <p className="mt-4 flex max-w-[72ch] gap-2 text-sm text-muted-foreground">
          <Smartphone className="mt-0.5 size-4 shrink-0" aria-hidden />
          Para responder, use o WhatsApp: é lá que a SophIA conduz o diálogo.
        </p>
      )}
    </Section>
  )
}

// ───────────── Sem termo de acordo ─────────────

function SemTermo({ d, cid }: { d: Dialogo; cid: string }) {
  if (d.estado === 'ENCERRADO_SEM_ACORDO') {
    return (
      <EmptyState
        icone={FileX2}
        titulo="Terminou sem acordo"
        descricao={
          d.levadoAoSindicoId
            ? 'Sem termo de acordo. Depois, o morador levou o assunto a você: veja o caso em Diálogos ligados.'
            : 'Sem termo de acordo. Se quem abriu o diálogo decidir levar o assunto a você, ele aparece em Com você.'
        }
        acao={
          !d.levadoAoSindicoId && (
            <ButtonLink to={`/sindico/${cid}/com-voce`} tamanho="sm">
              Abrir Com você
            </ButtonLink>
          )
        }
      />
    )
  }
  return (
    <EmptyState
      icone={FileClock}
      titulo="Ainda sem termo de acordo"
      descricao={`Se os moradores chegarem a um acordo, o termo aparece aqui para você ler e imprimir. Diálogo aberto em ${formatarData(d.abertoEm)}.`}
    />
  )
}

// ───────────── Carregando ─────────────

function Carregando({ volta }: { volta: Volta }) {
  return (
    <div role="status" aria-label="Carregando o diálogo">
      <PageHeader voltar={volta} titulo={<Skeleton className="h-9 w-72 max-w-full" />} tituloDocumento="Diálogo">
        <Skeleton className="h-6 w-40" />
      </PageHeader>
      {/* A forma da página que vem: o andamento num cartão ao lado e o termo num cartão maior. */}
      <div className="flex flex-col gap-4 md:gap-6 xl:grid xl:grid-cols-[minmax(0,72ch)_minmax(20rem,1fr)] xl:items-start">
        <Card className={cn(CLASSE_CARTAO, 'max-w-[72ch] xl:col-start-2 xl:row-start-1 xl:max-w-[30rem]')}>
          <CardHeader>
            <Skeleton className="h-6 w-40" />
            <Skeleton className="h-4 w-64" />
          </CardHeader>
          <CardContent>
            <SkeletonTexto linhas={4} />
          </CardContent>
        </Card>
        <Card className={cn(CLASSE_CARTAO, 'max-w-[72ch] xl:col-start-1 xl:row-start-1')}>
          <CardHeader>
            <Skeleton className="h-6 w-48" />
          </CardHeader>
          <CardContent className="flex-row items-center gap-3">
            <BookOpenText className="size-6 shrink-0 text-tinta-3" aria-hidden />
            <SkeletonTexto linhas={6} className="flex-1" />
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
