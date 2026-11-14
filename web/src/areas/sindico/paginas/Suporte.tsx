// Chamados de suporte com a ODRCon: lista, abertura em linha e o atalho do WhatsApp ao lado.
import { BellDot, LifeBuoy, MessageSquareDot, Plus, Send } from 'lucide-react'
import { useEffect, useLayoutEffect, useRef, useState, type FormEvent } from 'react'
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
import { useFormularioNoLugar } from '@/lib/foco'
import { formatarNumero } from '@/lib/formato'
import { ROTULO_CATEGORIA_CHAMADO } from '@/lib/rotulos'
import { CartaoPainel } from '../componentes/CartaoPainel'
import { FalarAgora } from '../componentes/FalarAgora'
import { mostrarFaltas, useFocoNoErroDoServidor } from '../componentes/formulario'
import { useAvisoAoSair } from '../componentes/saida'
import { useCondominioAtual } from '../condominio'

const CATEGORIAS = Object.keys(ROTULO_CATEGORIA_CHAMADO) as CategoriaChamado[]
const LIMITE_MENSAGEM = 4000

export default function Suporte() {
  const { cid, condominio } = useCondominioAtual()
  const chamados = useChamados(cid)
  const [params, setParams] = useSearchParams()
  // O chamado novo abre no lugar do botão: cancelar devolve o foco a ele (o do cabeçalho ou, com a
  // lista vazia, o do vazio: um só existe de cada vez, por isso os dois usam a mesma chave).
  const form = useFormularioNoLugar<'cabecalho'>('cabecalho')
  const novo = form.aberto
  const abrirNovo = form.abrir
  // Veio de um link pedindo o formulário (?novo=1&assunto=…): já abre, antes de pintar a tela.
  useLayoutEffect(() => {
    if (params.get('novo') === '1') abrirNovo('cabecalho')
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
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
          // Enquanto a lista carrega o botão já fica no lugar (no celular ele empurraria a lista ao
          // chegar); com a lista vazia, quem abre o chamado é o botão do vazio.
          !novo &&
          (chamados.isPending || lista.length > 0) && (
            <Button ref={form.refBotao('cabecalho')} variante="primario" icone={Plus} onClick={() => form.abrir('cabecalho')}>
              Novo chamado
            </Button>
          )
        }
      />
      <div className="flex flex-col gap-6 xl:grid xl:grid-cols-[minmax(0,1fr)_20rem] xl:items-start">
        <div className="flex min-w-0 flex-col gap-4">
          {novo && (
            <NovoChamado
              key={cid}
              cid={cid}
              inicial={prefill}
              aoFechar={() => {
                form.fechar()
                // o pedido veio de um link (?novo=1&assunto=…): fechar limpa a URL
                if (params.has('novo')) setParams(new URLSearchParams(), { replace: true })
              }}
            />
          )}
          {chamados.isError && !chamados.data ? (
            <ErrorState erro={chamados.error} aoTentarDeNovo={() => void chamados.refetch()} />
          ) : (
            <>
              {/* A linha da contagem já existe enquanto a lista carrega: nada pula quando ela chega. */}
              {(chamados.isPending || lista.length > 0) && (
                <p className="min-h-5 text-sm text-muted-foreground">
                  {lista.length > 0 && (
                    <>
                      {formatarNumero(lista.length)} {lista.length === 1 ? 'chamado' : 'chamados'}
                      {lista.some((c) => c.naoLido) && `, ${lista.filter((c) => c.naoLido).length} com novidade`}.
                    </>
                  )}
                </p>
              )}
              {lista.length === 0 && !chamados.isPending ? (
                !novo && (
                  <EmptyState
                    icone={LifeBuoy}
                    titulo="Nenhum chamado ainda"
                    descricao="Dúvida sobre o painel, a SophIA ou o cadastro de moradores? Abra um chamado: a equipe ODRCon responde por aqui."
                    acao={
                      <Button
                        ref={form.refBotao('cabecalho')}
                        variante="primario"
                        icone={Plus}
                        onClick={() => form.abrir('cabecalho')}
                      >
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
                  larguraMinima={30}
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
        {/* Abaixo de 1280 px o atalho fica embaixo da lista: só entra quando ela já tem a altura final
            (a lista que chega depois o empurraria para baixo). */}
        {!chamados.isPending && <FalarAgora condominio={condominio.nome} />}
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
  // Assunto ou mensagem escritos e não enviados: sair da página, cancelar ou fechar pede confirmação.
  const aviso = useAvisoAoSair(
    assunto !== inicial.assunto || mensagem.trim() !== '',
    {
      titulo: 'Descartar o chamado?',
      descricao: 'O chamado ainda não foi enviado. Se sair agora, o que você escreveu se perde.',
      descartar: 'Descartar o chamado',
      ficar: 'Continuar escrevendo',
    },
    { campo: mensagemRef },
  )
  const fechar = () => aviso.confirmar(aoFechar)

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
          // Enviado: ir para o chamado novo não é perder o texto.
          aviso.liberar()
          navegar(`/sindico/${cid}/suporte/${chamado.id}`)
        },
      },
    )
  }

  const erro = abrir.error
  const campo = (nome: string) => (eApiError(erro) ? erro.campo(nome) : undefined)
  useFocoNoErroDoServidor(formRef, erro)

  return (
    <CartaoPainel
      titulo="Novo chamado"
      descricao="Conte o que aconteceu. Você recebe a resposta aqui no painel."
      fechar={{ rotulo: 'Fechar', aoFechar: fechar }}
    >
      <form ref={formRef} noValidate onSubmit={enviar} className="flex flex-col gap-4">
        <div className="grid grid-cols-[minmax(0,1fr)] gap-4 md:grid-cols-[minmax(0,1fr)_16rem]">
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
          <Button onClick={fechar}>Cancelar</Button>
        </div>
      </form>
      {aviso.dialogo}
    </CartaoPainel>
  )
}
