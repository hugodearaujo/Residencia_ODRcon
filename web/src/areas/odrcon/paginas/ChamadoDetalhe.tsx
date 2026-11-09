import { ArrowLeft, ArrowRight, CircleCheck, Headset, LifeBuoy, RotateCcw, Send } from 'lucide-react'
import { useId, useRef, useState, type FormEvent, type KeyboardEvent } from 'react'
import { Link, useParams } from 'react-router'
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
  Skeleton,
  StatusChamadoBadge,
  Textarea,
  TextLink,
  toast,
} from '@/components/ui'
import { cx } from '@/lib/cx'
import { formatarDataHora, formatarTelefone, pluralizar } from '@/lib/formato'
import { ROTULO_CATEGORIA_CHAMADO, ROTULO_STATUS_CHAMADO } from '@/lib/rotulos'
import { AvisoDeErro, EmailQuebravel, NomeCondominio, camposDoErro, textoLocal } from '../componentes/comum'
import { SemResposta } from '../componentes/ListaChamados'

export default function ChamadoDetalhe() {
  const { id = '' } = useParams()
  const consulta = useChamadoOdrcon(id)
  const voltar = { para: '/odrcon/suporte', rotulo: 'Suporte' }

  if (consulta.isPending) {
    return (
      <div role="status">
        <span className="sr-only">Carregando o chamado…</span>
        <div className="mb-8 flex flex-col gap-3 border-b border-fio pb-5">
          <Skeleton className="h-4 w-20" />
          <Skeleton className="h-9 w-[28rem] max-w-full" />
          <Skeleton className="h-4 w-72 max-w-full" />
        </div>
        <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(17rem,22rem)]">
          <div className="flex flex-col gap-3">
            <Skeleton className="h-24 w-full" />
            <Skeleton className="h-24 w-full" />
          </div>
          <Skeleton className="h-56 w-full" />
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
        descricao={`${ROTULO_CATEGORIA_CHAMADO[chamado.categoria]} · aberto por ${chamado.abertoPor.nome} em ${formatarDataHora(chamado.abertoEm)}`}
        voltar={voltar}
      >
        <StatusChamadoBadge status={chamado.status} />
        {chamado.semRespostaHaHoras !== null && chamado.status !== 'resolvido' && (
          <SemResposta horas={chamado.semRespostaHaHoras} />
        )}
      </PageHeader>
      <div className="grid gap-x-10 gap-y-10 lg:grid-cols-[minmax(0,1fr)_minmax(17rem,22rem)] lg:items-start">
        <div className="flex min-w-0 flex-col gap-8">
          <Conversa mensagens={chamado.mensagens} />
          <Resposta chamado={chamado} />
        </div>
        <Lateral chamado={chamado} />
      </div>
    </>
  )
}

function Conversa({ mensagens }: { mensagens: MensagemChamado[] }) {
  return (
    <section aria-labelledby="titulo-conversa">
      <h2 id="titulo-conversa" className="mb-3 text-lg font-semibold text-tinta">
        Conversa <span className="font-normal text-tinta-2">· {pluralizar(mensagens.length, 'mensagem', 'mensagens')}</span>
      </h2>
      <ol className="flex flex-col gap-3">
        {mensagens.map((m) => {
          const daOdrcon = m.autorPapel === 'odrcon'
          return (
            <li
              key={m.id}
              className={cx(
                'rounded-md border px-4 py-3 lg:px-5',
                daOdrcon ? 'border-marca/25 bg-marca-fundo/60 sm:ml-12' : 'border-fio bg-superficie sm:mr-12',
              )}
            >
              <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5">
                <p className="font-semibold text-tinta">
                  {m.autorNome}
                  <span className="font-normal text-tinta-2"> · {daOdrcon ? 'ODRCon' : 'Síndico'}</span>
                </p>
                <time dateTime={m.em} className="text-sm text-tinta-2 tabular-nums">
                  {formatarDataHora(m.em)}
                </time>
              </div>
              <p className="mt-1.5 max-w-[58ch] text-base whitespace-pre-line text-tinta [overflow-wrap:anywhere]">
                {m.mensagem}
              </p>
            </li>
          )
        })}
      </ol>
    </section>
  )
}

function Resposta({ chamado }: { chamado: Chamado }) {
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
    <form ref={form} onSubmit={enviar} noValidate className="flex flex-col gap-4 border-t border-fio pt-6">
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

function Lateral({ chamado }: { chamado: Chamado }) {
  const alterar = useAlterarStatusChamado()
  const sindicos = useSindicos()
  const idSituacao = useId()
  const idCondominio = useId()
  const sindico = sindicos.data?.find((s) => s.email.toLowerCase() === chamado.abertoPor.email.toLowerCase())
  const local = textoLocal(chamado.condominio.cidade, chamado.condominio.uf)

  const mudar = (status: StatusChamado) =>
    alterar.mutate(
      { id: chamado.id, status },
      {
        onSuccess: (c) => toast({ titulo: `Chamado ${ROTULO_STATUS_CHAMADO[c.status].toLowerCase()}` }),
        onError: (e) => toast({ titulo: 'Não foi possível mudar a situação', descricao: mensagemDeErro(e), tom: 'erro' }),
      },
    )

  return (
    <aside aria-label="Detalhes do chamado" className="divide-y divide-fio rounded-md border border-fio bg-superficie">
      <section aria-labelledby={idSituacao} className="p-4 lg:p-5">
        <h2 id={idSituacao} className="text-lg font-semibold text-tinta">
          Situação
        </h2>
        <div className="mt-2">
          <StatusChamadoBadge status={chamado.status} />
        </div>
        <div className="mt-4 flex flex-col gap-2">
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
            { termo: 'Aberto em', valor: formatarDataHora(chamado.abertoEm) },
            { termo: 'Última atualização', valor: formatarDataHora(chamado.atualizadoEm) },
            ...(chamado.resolvidoEm ? [{ termo: 'Resolvido em', valor: formatarDataHora(chamado.resolvidoEm) }] : []),
          ]}
        />
      </section>

      <section aria-labelledby={idCondominio} className="p-4 lg:p-5">
        <h2 id={idCondominio} className="text-lg font-semibold text-tinta">
          Condomínio
        </h2>
        <p className="mt-2">
          <Link
            to={`/odrcon/condominios/${chamado.condominio.id}`}
            className="font-semibold text-marca decoration-marca/40 underline-offset-4 hover:underline pointer-coarse:flex pointer-coarse:min-h-11 pointer-coarse:items-center"
          >
            {/* Lateral estreita: a marca de demonstração fica só no ícone. No toque, alvo de 44px. */}
            <NomeCondominio nome={chamado.condominio.nome} demo={chamado.condominio.demo} compacta />
          </Link>
        </p>
        {local && <p className="text-sm text-tinta-2">{local}</p>}

        <h3 className="mt-5 text-base font-semibold text-tinta">Quem abriu</h3>
        <p className="mt-1 text-base text-tinta">{chamado.abertoPor.nome}</p>
        <p className="text-sm">
          <a
            href={`mailto:${chamado.abertoPor.email}`}
            className="font-medium text-marca underline decoration-marca/40 underline-offset-[0.2em] hover:decoration-marca"
          >
            <EmailQuebravel email={chamado.abertoPor.email} />
          </a>
        </p>
        {sindico?.telefone && <p className="text-sm text-tinta-2">{formatarTelefone(sindico.telefone)}</p>}
        {sindico && (
          <p className="mt-2 text-sm">
            <TextLink to={`/odrcon/sindicos/${sindico.userId}`}>Ver o síndico</TextLink>
          </p>
        )}

        <ButtonLink
          to={`/odrcon/suporte?condominio=${chamado.condominio.id}&situacao=todos`}
          variante="discreto"
          tamanho="sm"
          iconeDireita={ArrowRight}
          className="mt-4 -ml-3"
        >
          Chamados deste condomínio
        </ButtonLink>
      </section>
    </aside>
  )
}
