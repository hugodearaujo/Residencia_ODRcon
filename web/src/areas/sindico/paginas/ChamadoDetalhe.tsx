// Chamado de suporte: a conversa com a ODRCon e a resposta. Abrir marca como lido (useChamado).
// Responder um chamado resolvido faz ele voltar a ficar aberto (no servidor).
import { CircleCheck, Headset, SearchX, Send, UserRound } from 'lucide-react'
import { useRef, useState, type FormEvent } from 'react'
import { useParams } from 'react-router'
import { eApiError } from '@/api/http'
import { useChamado, useResponderChamado } from '@/api/sindico'
import type { ChamadoDetalhe as Chamado } from '@/api/tipos'
import { useSessaoAtual } from '@/auth/sessao'
import { Card, CardContent, CardFooter } from '@/components/shadcn/card'
import {
  Badge,
  Button,
  ButtonLink,
  Callout,
  EmptyState,
  ErrorState,
  Field,
  PageHeader,
  Skeleton,
  SkeletonTexto,
  StatusChamadoBadge,
  Textarea,
  toast,
} from '@/components/ui'
import { formatarDataHora, formatarNumero } from '@/lib/formato'
import { ROTULO_CATEGORIA_CHAMADO } from '@/lib/rotulos'
import { FalarAgora } from '../componentes/FalarAgora'
import { mostrarFaltas, useFocoNoErroDoServidor } from '../componentes/formulario'
import { useAvisoAoSair } from '../componentes/saida'
import { Transcricao, type EntradaTranscricao } from '../componentes/Transcricao'
import { useCondominioAtual } from '../condominio'

const LIMITE_MENSAGEM = 4000

export default function ChamadoDetalhe() {
  const { cid, condominio } = useCondominioAtual()
  const { id } = useParams()
  const consulta = useChamado(cid, id)
  const voltar = { para: `/sindico/${cid}/suporte`, rotulo: 'Suporte' }

  if (consulta.isPending) {
    return (
      <div role="status">
        <span className="sr-only">Carregando o chamado…</span>
        <PageHeader voltar={voltar} titulo={<Skeleton className="h-9 w-80 max-w-full" />} tituloDocumento="Chamado" />
        <Card className="max-w-[72ch]">
          <CardContent>
            <SkeletonTexto linhas={5} />
          </CardContent>
        </Card>
      </div>
    )
  }

  if (consulta.isError) {
    if (eApiError(consulta.error) && consulta.error.status === 404) {
      return (
        <>
          <PageHeader voltar={voltar} titulo="Chamado não encontrado" />
          <EmptyState
            icone={SearchX}
            titulo="Não encontramos este chamado"
            descricao="Ele pode ser de outro condomínio. Volte para a lista de chamados."
            acao={
              <ButtonLink to={voltar.para} variante="primario">
                Ver os chamados
              </ButtonLink>
            }
          />
        </>
      )
    }
    return (
      <>
        <PageHeader voltar={voltar} titulo="Chamado" />
        <ErrorState erro={consulta.error} aoTentarDeNovo={() => void consulta.refetch()} />
      </>
    )
  }

  const c = consulta.data
  return (
    <>
      <PageHeader
        voltar={voltar}
        titulo={c.assunto}
        descricao={`Aberto em ${formatarDataHora(c.abertoEm)} por ${c.abertoPor.nome}.`}
      >
        <StatusChamadoBadge status={c.status} />
        <Badge>{ROTULO_CATEGORIA_CHAMADO[c.categoria]}</Badge>
      </PageHeader>
      <div className="flex flex-col gap-6 xl:grid xl:grid-cols-[minmax(0,72ch)_minmax(18rem,22rem)] xl:items-start">
        {/* A conversa e a resposta num cartão só, como um fio de mensagens com a caixa de resposta no pé.
            As mensagens vão de ponta a ponta: o cartão não tem folga em cima e corta os cantos delas. */}
        <Card className="max-w-[72ch] min-w-0 gap-0 overflow-hidden py-0">
          <CardContent>
            <Conversa c={c} />
          </CardContent>
          <CardFooter className="flex-col items-stretch gap-4 border-t pb-(--card-spacing)">
            {/* Dentro do cartão o aviso de resolvido é uma linha com o ícone no tom, sem caixa própria
                (nunca painel dentro de cartão), logo acima da resposta que reabre o chamado. */}
            {c.status === 'resolvido' && (
              <div className="flex gap-2.5 text-sm">
                <CircleCheck className="mt-0.5 size-[1.125rem] shrink-0 text-acordo" aria-hidden />
                <p className="min-w-0 text-muted-foreground">
                  <strong className="block text-base font-semibold text-foreground">Chamado resolvido</strong>
                  {c.resolvidoEm ? `A ODRCon marcou como resolvido em ${formatarDataHora(c.resolvidoEm)}. ` : ''}
                  Se ainda precisar de ajuda, responda abaixo: o chamado volta a ficar aberto.
                </p>
              </div>
            )}
            <Resposta cid={cid} c={c} />
          </CardFooter>
        </Card>
        <FalarAgora condominio={condominio.nome} />
      </div>
    </>
  )
}

function Conversa({ c }: { c: Chamado }) {
  const sessao = useSessaoAtual()
  const entradas: EntradaTranscricao[] = c.mensagens.map((m) => {
    const minha = m.autorPapel === 'sindico' && m.autorNome === sessao.usuario.nome
    return {
      id: m.id,
      autor:
        m.autorPapel === 'odrcon'
          ? /odrcon/i.test(m.autorNome)
            ? m.autorNome
            : `${m.autorNome}, equipe ODRCon`
          : minha
            ? 'Você'
            : m.autorNome,
      papel: m.autorPapel === 'odrcon' ? 'apoio' : minha ? 'voce' : 'outro',
      icone: m.autorPapel === 'odrcon' ? Headset : UserRound,
      em: m.em,
      texto: m.mensagem,
    }
  })
  if (entradas.length === 0) {
    return <p className="py-(--card-spacing) text-base text-muted-foreground">Nenhuma mensagem neste chamado.</p>
  }
  return <Transcricao entradas={entradas} rotulo="Mensagens do chamado, da primeira para a última" />
}

function Resposta({ cid, c }: { cid: string; c: Chamado }) {
  const responder = useResponderChamado(cid)
  const [mensagem, setMensagem] = useState('')
  const [falta, setFalta] = useState<string | undefined>()
  const formRef = useRef<HTMLFormElement>(null)
  const mensagemRef = useRef<HTMLTextAreaElement>(null)
  useFocoNoErroDoServidor(formRef, responder.error)
  // Resposta escrita e não enviada: sair da página pede confirmação (e fechar a aba, o aviso do navegador).
  const aviso = useAvisoAoSair(
    mensagem.trim() !== '',
    {
      titulo: 'Descartar a sua resposta?',
      descricao: 'A resposta ainda não foi enviada. Se sair agora, o que você escreveu se perde.',
      descartar: 'Descartar a resposta',
      ficar: 'Continuar escrevendo',
    },
    { campo: mensagemRef },
  )

  const enviar = (e: FormEvent) => {
    e.preventDefault()
    const faltas = { mensagem: mensagem.trim() ? undefined : 'Escreva a mensagem.' }
    if (mostrarFaltas(faltas, (f) => setFalta(f.mensagem), { mensagem: mensagemRef })) return
    responder.mutate(
      { id: c.id, mensagem: mensagem.trim() },
      {
        onSuccess: (atualizado) => {
          setMensagem('')
          toast({
            titulo: 'Resposta enviada',
            descricao: c.status === 'resolvido' && atualizado.status !== 'resolvido' ? 'O chamado voltou a ficar aberto.' : undefined,
          })
        },
      },
    )
  }

  const erro = responder.error
  return (
    <>
      <form ref={formRef} noValidate onSubmit={enviar} className="flex flex-col gap-3">
        <Field
          rotulo={c.status === 'resolvido' ? 'Responder e reabrir' : 'Sua resposta'}
          ajuda={`${formatarNumero(mensagem.length)} de ${formatarNumero(LIMITE_MENSAGEM)} caracteres`}
          erro={falta ?? (eApiError(erro) ? erro.campo('mensagem') : undefined)}
        >
          <Textarea
            ref={mensagemRef}
            rows={5}
            value={mensagem}
            onChange={(e) => setMensagem(e.target.value)}
            maxLength={LIMITE_MENSAGEM}
          />
        </Field>
        {erro && !(eApiError(erro) && erro.campo('mensagem')) && (
          <Callout tom="erro">{eApiError(erro) ? erro.erro : 'Algo deu errado. Tente de novo.'}</Callout>
        )}
        <div>
          <Button type="submit" variante="primario" icone={Send} carregando={responder.isPending}>
            Enviar resposta
          </Button>
        </div>
      </form>
      {aviso.dialogo}
    </>
  )
}
