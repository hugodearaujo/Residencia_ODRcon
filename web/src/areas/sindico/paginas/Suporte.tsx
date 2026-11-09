// Chamados de suporte com a ODRCon: lista, abertura em linha e o atalho do WhatsApp ao lado.
import { BellDot, LifeBuoy, MessageSquareDot, Plus, Send, X } from 'lucide-react'
import { useEffect, useId, useRef, useState, type FormEvent } from 'react'
import { useNavigate, useSearchParams } from 'react-router'
import { eApiError } from '@/api/http'
import { useAbrirChamado, useChamados } from '@/api/sindico'
import type { CategoriaChamado, ChamadoLinha } from '@/api/tipos'
import {
  Badge,
  Button,
  Callout,
  EmptyState,
  ErrorState,
  Field,
  IconButton,
  Input,
  PageHeader,
  RelativeTime,
  Select,
  StatusChamadoBadge,
  Table,
  Textarea,
  toast,
  type Coluna,
} from '@/components/ui'
import { formatarNumero } from '@/lib/formato'
import { ROTULO_CATEGORIA_CHAMADO } from '@/lib/rotulos'
import { FalarAgora } from '../componentes/FalarAgora'
import { mostrarFaltas, useFocoNoErroDoServidor } from '../componentes/formulario'
import { useCondominioAtual } from '../condominio'

const CATEGORIAS = Object.keys(ROTULO_CATEGORIA_CHAMADO) as CategoriaChamado[]
const LIMITE_MENSAGEM = 4000

export default function Suporte() {
  const { cid, condominio } = useCondominioAtual()
  const chamados = useChamados(cid)
  const [params, setParams] = useSearchParams()
  const [novo, setNovo] = useState(() => params.get('novo') === '1')
  const lista = chamados.data ?? []
  const categoriaPedida = params.get('categoria')
  const prefill: { assunto: string; categoria: CategoriaChamado | '' } = {
    assunto: params.get('assunto') ?? '',
    categoria: CATEGORIAS.find((c) => c === categoriaPedida) ?? '',
  }

  const colunas: Coluna<ChamadoLinha>[] = [
    {
      id: 'assunto',
      cabecalho: 'Assunto',
      principal: true,
      celula: (c) => (
        <span className="inline-flex flex-wrap items-center gap-x-2.5 gap-y-1">
          <span>{c.assunto}</span>
          {c.naoLido &&
            (c.ultimaMensagemDe === 'odrcon' ? (
              <Badge tom="marca" icone={MessageSquareDot}>
                Resposta nova
              </Badge>
            ) : (
              <Badge tom="marca" icone={BellDot}>
                Atualizado
              </Badge>
            ))}
        </span>
      ),
    },
    { id: 'categoria', cabecalho: 'Categoria', celula: (c) => ROTULO_CATEGORIA_CHAMADO[c.categoria] },
    { id: 'status', cabecalho: 'Situação', celula: (c) => <StatusChamadoBadge status={c.status} /> },
    {
      id: 'atualizado',
      cabecalho: 'Atualizado',
      celula: (c) => <RelativeTime em={c.atualizadoEm} className="whitespace-nowrap" />,
    },
  ]

  return (
    <>
      <PageHeader
        titulo="Suporte"
        descricao="Fale com a equipe ODRCon: abra um chamado e acompanhe as respostas por aqui."
        acoes={
          !novo &&
          lista.length > 0 && (
            <Button variante="primario" icone={Plus} onClick={() => setNovo(true)}>
              Novo chamado
            </Button>
          )
        }
      />
      <div className="flex flex-col gap-8 xl:grid xl:grid-cols-[minmax(0,1fr)_20rem] xl:items-start xl:gap-10">
        <div className="flex min-w-0 flex-col gap-6">
          {novo && (
            <NovoChamado
              key={cid}
              cid={cid}
              inicial={prefill}
              aoFechar={() => {
                setNovo(false)
                // o pedido veio de um link (?novo=1&assunto=…): fechar limpa a URL
                if (params.has('novo')) setParams(new URLSearchParams(), { replace: true })
              }}
            />
          )}
          {chamados.isError && !chamados.data ? (
            <ErrorState erro={chamados.error} aoTentarDeNovo={() => void chamados.refetch()} />
          ) : (
            <>
              {lista.length > 0 && (
                <p className="text-sm text-tinta-2">
                  {formatarNumero(lista.length)} {lista.length === 1 ? 'chamado' : 'chamados'}
                  {lista.some((c) => c.naoLido) && `, ${lista.filter((c) => c.naoLido).length} com novidade`}.
                </p>
              )}
              {lista.length === 0 && !chamados.isPending ? (
                !novo && (
                  <EmptyState
                    icone={LifeBuoy}
                    titulo="Nenhum chamado ainda"
                    descricao="Dúvida sobre o painel, a SophIA ou o cadastro de moradores? Abra um chamado: a equipe ODRCon responde por aqui."
                    acao={
                      <Button variante="primario" icone={Plus} onClick={() => setNovo(true)}>
                        Novo chamado
                      </Button>
                    }
                  />
                )
              ) : (
                <Table
                  colunas={colunas}
                  linhas={lista}
                  chave={(c) => c.id}
                  legenda="Chamados de suporte do condomínio"
                  linkLinha={(c) => `/sindico/${cid}/suporte/${c.id}`}
                  rotuloLink={(c) => `${c.assunto}${c.naoLido ? (c.ultimaMensagemDe === 'odrcon' ? ', resposta nova' : ', atualizado') : ''}`}
                  destacar={(c) => c.naoLido}
                  carregando={chamados.isPending}
                  linhasEsqueleto={3}
                />
              )}
            </>
          )}
        </div>
        <FalarAgora condominio={condominio.nome} />
      </div>
    </>
  )
}

function NovoChamado({
  cid,
  inicial,
  aoFechar,
}: {
  cid: string
  inicial: { assunto: string; categoria: CategoriaChamado | '' }
  aoFechar: () => void
}) {
  const idTitulo = useId()
  const navegar = useNavigate()
  const formRef = useRef<HTMLFormElement>(null)
  const assuntoRef = useRef<HTMLInputElement>(null)
  const categoriaRef = useRef<HTMLSelectElement>(null)
  const mensagemRef = useRef<HTMLTextAreaElement>(null)
  const abrir = useAbrirChamado(cid)
  const [assunto, setAssunto] = useState(inicial.assunto)
  const [categoria, setCategoria] = useState<CategoriaChamado | ''>(inicial.categoria)
  const [mensagem, setMensagem] = useState('')
  const [local, setLocal] = useState<{ assunto?: string; categoria?: string; mensagem?: string }>({})

  useEffect(() => {
    // Assunto já preenchido (veio de um link): o cursor vai direto para a mensagem.
    if (inicial.assunto) mensagemRef.current?.focus()
    else assuntoRef.current?.focus()
  }, [])

  const enviar = (e: FormEvent) => {
    e.preventDefault()
    const faltas = {
      assunto: assunto.trim().length < 3 ? 'Escreva um assunto de 3 a 140 caracteres.' : undefined,
      categoria: categoria ? undefined : 'Escolha uma categoria.',
      mensagem: mensagem.trim() ? undefined : 'Escreva a mensagem.',
    }
    if (mostrarFaltas(faltas, setLocal, { assunto: assuntoRef, categoria: categoriaRef, mensagem: mensagemRef }) || !categoria) {
      return
    }
    abrir.mutate(
      { assunto: assunto.trim(), categoria, mensagem: mensagem.trim() },
      {
        onSuccess: (chamado) => {
          toast({ titulo: 'Chamado aberto', descricao: 'A equipe ODRCon responde por aqui.' })
          navegar(`/sindico/${cid}/suporte/${chamado.id}`)
        },
      },
    )
  }

  const erro = abrir.error
  const campo = (nome: string) => (eApiError(erro) ? erro.campo(nome) : undefined)
  useFocoNoErroDoServidor(formRef, erro)

  return (
    <section aria-labelledby={idTitulo} className="rounded-md border border-fio bg-superficie p-4 sm:p-5 lg:p-6">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h2 id={idTitulo} className="text-xl font-semibold text-tinta">
            Novo chamado
          </h2>
          <p className="mt-1 text-base text-tinta-2">Conte o que aconteceu. Você recebe a resposta aqui no painel.</p>
        </div>
        <IconButton icone={X} rotulo="Fechar" onClick={aoFechar} className="-mt-1.5 -mr-1.5" />
      </div>
      <form ref={formRef} noValidate onSubmit={enviar} className="mt-5 flex flex-col gap-4">
        <div className="grid gap-4 md:grid-cols-[minmax(0,1fr)_16rem]">
          <Field rotulo="Assunto" erro={local.assunto ?? campo('assunto')}>
            <Input ref={assuntoRef} value={assunto} onChange={(e) => setAssunto(e.target.value)} maxLength={140} />
          </Field>
          <Field rotulo="Categoria" erro={local.categoria ?? campo('categoria')}>
            <Select ref={categoriaRef} value={categoria} onChange={(e) => setCategoria(e.target.value as CategoriaChamado | '')}>
              <option value="">Escolha</option>
              {CATEGORIAS.map((c) => (
                <option key={c} value={c}>
                  {ROTULO_CATEGORIA_CHAMADO[c]}
                </option>
              ))}
            </Select>
          </Field>
        </div>
        <Field
          rotulo="Mensagem"
          ajuda={`${formatarNumero(mensagem.length)} de ${formatarNumero(LIMITE_MENSAGEM)} caracteres`}
          erro={local.mensagem ?? campo('mensagem')}
        >
          <Textarea ref={mensagemRef} rows={6} value={mensagem} onChange={(e) => setMensagem(e.target.value)} maxLength={LIMITE_MENSAGEM} />
        </Field>
        {erro && <Callout tom="erro">{eApiError(erro) ? erro.erro : 'Algo deu errado. Tente de novo.'}</Callout>}
        <div className="flex flex-wrap gap-2">
          <Button type="submit" variante="primario" icone={Send} carregando={abrir.isPending}>
            Enviar chamado
          </Button>
          <Button onClick={aoFechar}>Cancelar</Button>
        </div>
      </form>
    </section>
  )
}
