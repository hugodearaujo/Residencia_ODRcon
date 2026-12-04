import { ArrowLeft, ArrowRight, CircleCheck, Headset, LifeBuoy, RotateCcw, Send } from 'lucide-react'
import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from 'react'
import { Link, useParams } from 'react-router'
import { cn } from 'cn'
import { eApiError, mensagemDeErro } from '@/api/http'
import { useAlterarStatusChamado, useChamadoOdrcon, useResponderChamadoOdrcon, useSindicos } from '@/api/odrcon'
import type { ChamadoDetalhe as Chamado, MensagemChamado, StatusChamado } from '@/api/tipos'
import {
  Button,
  ButtonLink,
  DescriptionList,
  EmptyState,
  ErrorState,
  Field,
  PageHeader,
  Section,
  Skeleton,
  StatusChamadoBadge,
  Textarea,
  TextLink,
  toast,
} from '@/components/ui'
import { formatarTelefone, pluralizar } from '@/lib/formato'
import { ROTULO_CATEGORIA_CHAMADO, ROTULO_STATUS_CHAMADO } from '@/lib/rotulos'
import {
  AvisoDeErro,
  CartaoEsqueleto,
  DataHora,
  EmailQuebravel,
  NomeCondominio,
  camposDoErro,
  textoLocal,
} from '../componentes/comum'
import { GuardaDeSaida } from '../componentes/GuardaDeSaida'
import { SemResposta } from '../componentes/ListaChamados'

export default function ChamadoDetalhe() {
  const { id = '' } = useParams()
  const consulta = useChamadoOdrcon(id)
  const voltar = { para: '/odrcon/suporte', rotulo: 'Suporte' }

  if (consulta.isPending) {
    return (
      <div role="status">
        <span className="sr-only">Carregando o chamado…</span>
        <div className="mb-6 flex flex-col gap-3 border-b pb-5 lg:mb-8">
          <Skeleton className="h-4 w-20" />
          <Skeleton className="h-9 w-[28rem] max-w-full" />
          <Skeleton className="h-4 w-72 max-w-full" />
        </div>
        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_17rem] xl:grid-cols-[minmax(0,1fr)_minmax(17rem,22rem)]">
          <CartaoEsqueleto classeConteudo="h-72" />
          <CartaoEsqueleto classeConteudo="h-40" />
        </div>
      </div>
    )
  }

  if (consulta.isError) {
    if (eApiError(consulta.error) && consulta.error.status === 404) {
      return (
        <EmptyState
          icone={LifeBuoy}
          titulo="Chamado não encontrado"
          descricao="O endereço pode estar incompleto. Volte ao Suporte e abra o chamado pela lista."
          acao={
            <ButtonLink to="/odrcon/suporte" icone={ArrowLeft}>
              Voltar ao Suporte
            </ButtonLink>
          }
        />
      )
    }
    return (
      <>
        <PageHeader titulo="Chamado" voltar={voltar} />
        <ErrorState erro={consulta.error} aoTentarDeNovo={() => void consulta.refetch()} />
      </>
    )
  }

  const chamado = consulta.data
  return (
    <>
      <PageHeader
        titulo={chamado.assunto}
        descricao={
          <>
            {ROTULO_CATEGORIA_CHAMADO[chamado.categoria]} · aberto por {chamado.abertoPor.nome} em{' '}
            <DataHora valor={chamado.abertoEm} />
          </>
        }
        voltar={voltar}
      >
        <StatusChamadoBadge status={chamado.status} />
        {chamado.semRespostaHaHoras !== null && chamado.status !== 'resolvido' && (
          <SemResposta horas={chamado.semRespostaHaHoras} />
        )}
      </PageHeader>
      {/* A conversa e a resposta num cartão; a situação e o condomínio em dois cartões ao lado (a
          coluna deles fica estreita até 1280 px, para a conversa não virar uma tira). */}
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_17rem] lg:items-start xl:grid-cols-[minmax(0,1fr)_minmax(17rem,22rem)]">
        <Conversa chamado={chamado} />
        <Lateral chamado={chamado} />
      </div>
    </>
  )
}

/**
 * A conversa num cartão: as mensagens como balões (o síndico à esquerda, a ODRCon à direita, em
 * azul-seleção) e, embaixo de um fio de ponta a ponta, o campo da resposta.
 */
function Conversa({ chamado }: { chamado: Chamado }) {
  const { mensagens } = chamado
  return (
    <Section
      titulo={
        <>
          Conversa <span className="font-normal text-muted-foreground">· {pluralizar(mensagens.length, 'mensagem', 'mensagens')}</span>
        </>
      }
    >
      <ol className="flex flex-col gap-3">
        {mensagens.map((m) => (
          <Mensagem key={m.id} mensagem={m} />
        ))}
      </ol>
      <Resposta chamado={chamado} className="-mx-(--card-spacing) mt-6 border-t px-(--card-spacing) pt-6" />
    </Section>
  )
}

function Mensagem({ mensagem: m }: { mensagem: MensagemChamado }) {
  const daOdrcon = m.autorPapel === 'odrcon'
  return (
    <li
      className={cn(
        // Numa coluna estreita com a letra grande, a data quebra em qualquer ponto em vez de vazar do balão.
        'rounded-lg px-3 py-2.5 wrap-anywhere sm:px-4 sm:py-3',
        daOdrcon ? 'bg-primary/10 sm:ml-12' : 'bg-muted sm:mr-12',
      )}
    >
      <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5">
        <p className="font-semibold text-foreground">
          {m.autorNome}
          <span className="font-normal text-muted-foreground"> · {daOdrcon ? 'ODRCon' : 'Síndico'}</span>
        </p>
        <time dateTime={m.em} className="text-sm text-muted-foreground tabular-nums">
          <DataHora valor={m.em} />
        </time>
      </div>
      <p className="mt-1.5 max-w-[58ch] text-base whitespace-pre-line text-foreground">{m.mensagem}</p>
    </li>
  )
}

function Resposta({ chamado, className }: { chamado: Chamado; className?: string }) {
  const responder = useResponderChamadoOdrcon()
  const form = useRef<HTMLFormElement>(null)
  const [texto, setTexto] = useState('')
  const [tentou, setTentou] = useState(false)
  const erro = tentou && !texto.trim() ? 'Escreva a resposta.' : camposDoErro(responder.error).mensagem

  const enviar = (evento?: FormEvent<HTMLFormElement>) => {
    evento?.preventDefault()
    setTentou(true)
    if (!texto.trim()) {
      form.current?.querySelector('textarea')?.focus()
      return
    }
    responder.mutate(
      { id: chamado.id, mensagem: texto.trim() },
      {
        onSuccess: () => {
          setTexto('')
          setTentou(false)
          toast({ titulo: 'Resposta enviada', descricao: `${chamado.abertoPor.nome} vê a resposta no painel.` })
        },
      },
    )
  }

  const atalho = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) {
      e.preventDefault()
      enviar()
    }
  }

  return (
    <form ref={form} onSubmit={enviar} noValidate className={cn('flex flex-col gap-4', className)}>
      <Field
        rotulo="Responder ao síndico"
        ajuda={
          <>
            {chamado.status === 'aberto'
              ? 'Ao enviar, o chamado passa para Em atendimento.'
              : 'O síndico vê a resposta no painel.'}
            <span className="max-lg:hidden"> Ctrl + Enter também envia.</span>
          </>
        }
        erro={erro}
      >
        <Textarea value={texto} onChange={(e) => setTexto(e.target.value)} onKeyDown={atalho} rows={5} maxLength={5000} />
      </Field>
      <AvisoDeErro erro={responder.error} titulo="Não foi possível enviar" camposVisiveis={['mensagem']} />
      <div>
        <Button type="submit" variante="primario" icone={Send} carregando={responder.isPending}>
          Enviar resposta
        </Button>
      </div>
      <GuardaDeSaida
        ativa={texto.trim().length > 0}
        titulo="Sair sem enviar a resposta?"
        descricao="A resposta que você escreveu ainda não foi enviada ao síndico e será descartada."
      />
    </form>
  )
}

const ACOES: Record<StatusChamado, { para: StatusChamado; rotulo: string; icone: typeof Send }[]> = {
  aberto: [
    { para: 'em_atendimento', rotulo: 'Marcar em atendimento', icone: Headset },
    { para: 'resolvido', rotulo: 'Marcar como resolvido', icone: CircleCheck },
  ],
  em_atendimento: [{ para: 'resolvido', rotulo: 'Marcar como resolvido', icone: CircleCheck }],
  resolvido: [{ para: 'em_atendimento', rotulo: 'Reabrir chamado', icone: RotateCcw }],
}

/** A lateral: a situação (com as ações) e o condomínio com quem abriu, cada um num cartão. */
function Lateral({ chamado }: { chamado: Chamado }) {
  const alterar = useAlterarStatusChamado()
  const sindicos = useSindicos()
  const sindico = sindicos.data?.find((s) => s.email.toLowerCase() === chamado.abertoPor.email.toLowerCase())
  const local = textoLocal(chamado.condominio.cidade, chamado.condominio.uf)

  // O botão usado sai com a situação velha ("Marcar como resolvido" vira "Reabrir chamado"): o foco
  // vai para o primeiro botão da situação nova, em vez de cair no começo da página.
  const acoes = useRef<HTMLDivElement>(null)
  const focarAcao = useRef(false)
  useEffect(() => {
    if (!focarAcao.current) return
    focarAcao.current = false
    acoes.current?.querySelector('button')?.focus()
  }, [chamado.status])

  const mudar = (status: StatusChamado) => {
    focarAcao.current = true
    alterar.mutate(
      { id: chamado.id, status },
      {
        onSuccess: (c) => toast({ titulo: `Chamado ${ROTULO_STATUS_CHAMADO[c.status].toLowerCase()}` }),
        onError: (e) => {
          focarAcao.current = false
          toast({ titulo: 'Não foi possível mudar a situação', descricao: mensagemDeErro(e), tom: 'erro' })
        },
      },
    )
  }

  return (
    <aside aria-label="Detalhes do chamado" className="flex min-w-0 flex-col gap-6">
      <Section titulo="Situação">
        <StatusChamadoBadge status={chamado.status} />
        <div ref={acoes} className="mt-4 flex flex-col gap-2">
          {ACOES[chamado.status].map((acao) => (
            <Button
              key={acao.para}
              icone={acao.icone}
              onClick={() => mudar(acao.para)}
              carregando={alterar.isPending && alterar.variables?.status === acao.para}
              disabled={alterar.isPending && alterar.variables?.status !== acao.para}
              larguraTotal
            >
              {acao.rotulo}
            </Button>
          ))}
        </div>
        <DescriptionList
          variante="empilhada"
          className="mt-5"
          itens={[
            { termo: 'Aberto em', valor: <DataHora valor={chamado.abertoEm} /> },
            { termo: 'Última atualização', valor: <DataHora valor={chamado.atualizadoEm} /> },
            ...(chamado.resolvidoEm ? [{ termo: 'Resolvido em', valor: <DataHora valor={chamado.resolvidoEm} /> }] : []),
          ]}
        />
      </Section>

      <Section titulo="Condomínio">
        <p>
          <Link
            to={`/odrcon/condominios/${chamado.condominio.id}`}
            className="font-semibold text-primary decoration-primary/40 underline-offset-4 hover:underline pointer-coarse:flex pointer-coarse:min-h-11 pointer-coarse:items-center"
          >
            {/* Lateral estreita: a marca de demonstração fica só no ícone. No toque, alvo de 44px. */}
            <NomeCondominio nome={chamado.condominio.nome} demo={chamado.condominio.demo} compacta />
          </Link>
        </p>
        {local && <p className="text-sm text-muted-foreground">{local}</p>}

        <h3 className="mt-5 text-base font-semibold text-foreground">Quem abriu</h3>
        <p className="mt-1 text-base text-foreground">{chamado.abertoPor.nome}</p>
        {/* No toque, o e-mail e "Ver o síndico" têm 44 px de alvo, como o link do condomínio acima. */}
        <p className="text-sm">
          <a
            href={`mailto:${chamado.abertoPor.email}`}
            className="max-w-full rounded-xs font-medium text-primary underline decoration-primary/60 underline-offset-4 transition-colors hover:decoration-primary pointer-coarse:inline-flex pointer-coarse:min-h-11 pointer-coarse:items-center"
          >
            <EmailQuebravel email={chamado.abertoPor.email} />
          </a>
        </p>
        {sindico?.telefone && <p className="text-sm text-muted-foreground">{formatarTelefone(sindico.telefone)}</p>}
        {sindico && (
          <p className="mt-2 text-sm">
            <TextLink
              to={`/odrcon/sindicos/${sindico.userId}`}
              className="pointer-coarse:inline-flex pointer-coarse:min-h-11 pointer-coarse:items-center"
            >
              Ver o síndico
            </TextLink>
          </p>
        )}

        <ButtonLink
          to={`/odrcon/suporte?condominio=${chamado.condominio.id}&situacao=todos`}
          variante="discreto"
          tamanho="sm"
          iconeDireita={ArrowRight}
          className="mt-4 -ml-2.5"
        >
          Chamados deste condomínio
        </ButtonLink>
      </Section>
    </aside>
  )
}
