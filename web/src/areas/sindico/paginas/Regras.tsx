// Regimento interno e estatuto: versão em vigor, histórico e publicação de versão nova.
// Publicar cria a versão seguinte e desativa a anterior (no servidor, numa transação).
import { BookText, Eye, FilePlus2, History, Sparkles, X } from 'lucide-react'
import { useEffect, useId, useRef, useState, type FormEvent } from 'react'
import { eApiError } from '@/api/http'
import { usePublicarRegra, useRegras, useVersoesRegras } from '@/api/sindico'
import type { Documento, TipoDocumento } from '@/api/tipos'
import {
  Badge,
  Button,
  Callout,
  DocumentoTexto,
  EmptyState,
  ErrorState,
  Field,
  Input,
  PageHeader,
  Section,
  Skeleton,
  SkeletonTexto,
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
  Textarea,
  toast,
} from '@/components/ui'
import { cx } from '@/lib/cx'
import { focarPrimeiroCampo, useFormularioNoLugar } from '@/lib/foco'
import { diaNoFuso, formatarData, formatarDataHora } from '@/lib/formato'
import { ROTULO_TIPO_DOCUMENTO } from '@/lib/rotulos'
import { useFiltrosUrl } from '@/lib/url'
import { mostrarFaltas, useFocoNoErroDoServidor } from '../componentes/formulario'
import { useCondominioAtual } from '../condominio'

const TIPOS: TipoDocumento[] = ['regimento', 'estatuto']

function subtitulo(doc: Documento): string {
  const partes = [`Versão ${doc.versao}`]
  if (doc.dataVigencia) partes.push(`${doc.ativo ? 'em vigor desde' : 'vigência a partir de'} ${formatarData(`${doc.dataVigencia}T12:00:00-03:00`)}`)
  partes.push(`publicada em ${formatarDataHora(doc.atualizadoEm)}`)
  return partes.join(' · ')
}

export default function Regras() {
  const { cid } = useCondominioAtual()
  const [filtros, mudar] = useFiltrosUrl({ tipo: 'regimento' })
  const tipo: TipoDocumento = filtros.tipo === 'estatuto' ? 'estatuto' : 'regimento'
  const regras = useRegras(cid)
  const versoes = useVersoesRegras(cid, tipo)
  // O editor abre no lugar do botão: o foco vai ao primeiro campo e, ao cancelar ou publicar, volta ao botão.
  const editor = useFormularioNoLugar<'cabecalho' | 'vazio'>('cabecalho')
  const editando = editor.aberto
  const descartarEditor = editor.descartar
  const [vendoId, setVendoId] = useState<string | null>(null)

  useEffect(() => {
    // Só ao trocar de condomínio ou de documento: fecha o editor sem mexer no foco.
    descartarEditor()
    setVendoId(null)
  }, [cid, tipo])

  const ativo = regras.data?.find((d) => d.tipo === tipo) ?? null
  const vendo = vendoId ? (versoes.data?.find((d) => d.id === vendoId) ?? null) : null
  const nomeTipo = ROTULO_TIPO_DOCUMENTO[tipo]

  return (
    <>
      <PageHeader
        titulo="Regras do condomínio"
        descricao="Regimento interno e estatuto. É o texto que a SophIA consulta para propor caminhos nas mediações."
        acoes={
          !editando &&
          ativo && (
            <Button
              ref={editor.refBotao('cabecalho')}
              variante="primario"
              icone={FilePlus2}
              onClick={() => editor.abrir('cabecalho')}
            >
              Publicar nova versão
            </Button>
          )
        }
      />

      <Tabs value={tipo} onValueChange={(v) => mudar({ tipo: v })}>
        <TabsList aria-label="Documento">
          {TIPOS.map((t) => (
            <TabsTrigger key={t} value={t}>
              {ROTULO_TIPO_DOCUMENTO[t]}
            </TabsTrigger>
          ))}
        </TabsList>
        <TabsContent value={tipo} className="pt-6">
        {regras.isPending ? (
          <Carregando />
        ) : regras.isError ? (
          <ErrorState erro={regras.error} aoTentarDeNovo={() => void regras.refetch()} />
        ) : editando ? (
          <Editor
            cid={cid}
            tipo={tipo}
            atual={ativo}
            aoFechar={editor.fechar}
            aoPublicar={() => {
              // O foco vai ao "Publicar nova versão" do cabeçalho, que leva a página ao topo.
              editor.salvou()
              setVendoId(null)
            }}
          />
        ) : !ativo ? (
          <EmptyState
            icone={BookText}
            titulo={`Nenhum ${nomeTipo.toLowerCase()} publicado`}
            descricao={`Publique o ${nomeTipo.toLowerCase()} do condomínio para que a SophIA possa citá-lo ao propor um meio-termo entre vizinhos.`}
            acao={
              <Button
                ref={editor.refBotao('vazio')}
                variante="primario"
                icone={FilePlus2}
                onClick={() => editor.abrir('vazio')}
              >
                Publicar {tipo === 'regimento' ? 'o regimento' : 'o estatuto'}
              </Button>
            }
          />
        ) : (
          <div className="flex flex-col gap-10 xl:grid xl:grid-cols-[minmax(0,72ch)_minmax(18rem,1fr)] xl:items-start xl:gap-x-12">
            <div className="flex max-w-[72ch] min-w-0 flex-col gap-4">
              {vendo && !vendo.ativo && (
                <Callout
                  tom="aviso"
                  icone={History}
                  titulo={`Versão ${vendo.versao}, que não está mais em vigor`}
                  acao={
                    <Button tamanho="sm" icone={X} onClick={() => setVendoId(null)}>
                      Voltar à versão em vigor
                    </Button>
                  }
                >
                  A SophIA usa a versão {ativo.versao}.
                </Callout>
              )}
              {(versoes.data?.length ?? 0) > 1 && (
                <a
                  href="#versoes"
                  className="inline-flex min-h-10 items-center gap-1.5 self-start text-base font-medium text-marca underline decoration-marca/40 underline-offset-[0.2em] hover:decoration-marca xl:hidden"
                >
                  <History className="size-4" aria-hidden />
                  Ver as {versoes.data?.length} versões
                </a>
              )}
              <DocumentoTexto
                key={(vendo ?? ativo).id}
                titulo={(vendo ?? ativo).titulo}
                subtitulo={subtitulo(vendo ?? ativo)}
                texto={(vendo ?? ativo).conteudo}
              />
            </div>
            <Historico
              versoes={versoes.data}
              carregando={versoes.isPending}
              erro={versoes.isError ? versoes.error : null}
              aoTentarDeNovo={() => void versoes.refetch()}
              vendoId={vendo?.id ?? ativo.id}
              aoVer={(d) => {
                setVendoId(d.ativo ? null : d.id)
                window.scrollTo({ top: 0, behavior: 'smooth' })
              }}
            />
          </div>
        )}
        </TabsContent>
      </Tabs>
    </>
  )
}

function Historico({
  versoes,
  carregando,
  erro,
  aoTentarDeNovo,
  vendoId,
  aoVer,
}: {
  versoes: Documento[] | undefined
  carregando: boolean
  erro: unknown
  aoTentarDeNovo: () => void
  vendoId: string
  aoVer: (d: Documento) => void
}) {
  return (
    <Section
      id="versoes"
      titulo="Versões"
      descricao="A mais nova primeiro. As antigas ficam guardadas para consulta."
      className="scroll-mt-20 xl:sticky xl:top-24"
    >
      {carregando ? (
        <SkeletonTexto linhas={3} />
      ) : erro ? (
        <ErrorState erro={erro} aoTentarDeNovo={aoTentarDeNovo} />
      ) : (
        <ol className="divide-y divide-fio rounded-md border border-fio bg-superficie">
          {(versoes ?? []).map((d) => {
            const atual = d.id === vendoId
            return (
              <li key={d.id} className={cx('flex items-start justify-between gap-3 px-4 py-3', atual && 'bg-marca-fundo/45')}>
                <div className="min-w-0">
                  <p className="flex flex-wrap items-center gap-2">
                    <span className="placa-numero text-lg text-tinta">Versão {d.versao}</span>
                    {d.ativo && <Badge tom="acordo">Em vigor</Badge>}
                  </p>
                  <p className="text-sm text-tinta-2">
                    {d.dataVigencia ? `Vigência ${formatarData(`${d.dataVigencia}T12:00:00-03:00`)} · ` : ''}
                    publicada em {formatarData(d.atualizadoEm)}
                  </p>
                </div>
                {atual ? (
                  <span className="inline-flex min-h-9 shrink-0 items-center gap-1.5 px-1 text-sm font-medium text-tinta-2 lg:min-h-8">
                    <Eye className="size-4" aria-hidden />
                    Na tela
                  </span>
                ) : (
                  <Button tamanho="sm" variante="discreto" onClick={() => aoVer(d)} aria-label={`Ver a versão ${d.versao}`}>
                    Ver
                  </Button>
                )}
              </li>
            )
          })}
        </ol>
      )}
    </Section>
  )
}

function Editor({
  cid,
  tipo,
  atual,
  aoFechar,
  aoPublicar,
}: {
  cid: string
  tipo: TipoDocumento
  atual: Documento | null
  aoFechar: () => void
  aoPublicar: () => void
}) {
  const idTitulo = useId()
  const publicar = usePublicarRegra(cid)
  const [titulo, setTitulo] = useState(atual?.titulo ?? `${ROTULO_TIPO_DOCUMENTO[tipo]} do condomínio`)
  const [vigencia, setVigencia] = useState(diaNoFuso() ?? '')
  const [conteudo, setConteudo] = useState(atual?.conteudo ?? '')
  const [local, setLocal] = useState<{ titulo?: string; conteudo?: string }>({})
  const formRef = useRef<HTMLFormElement>(null)
  const tituloRef = useRef<HTMLInputElement>(null)
  const conteudoRef = useRef<HTMLTextAreaElement>(null)
  // O editor abriu no lugar do botão: o foco vai ao primeiro campo (o leitor de tela anuncia o formulário).
  useEffect(() => focarPrimeiroCampo(formRef.current), [])
  const proxima = (atual?.versao ?? 0) + 1
  const igual = atual !== null && conteudo.trim() === atual.conteudo.trim() && titulo.trim() === atual.titulo.trim()

  const enviar = (e: FormEvent) => {
    e.preventDefault()
    const faltas = {
      titulo: titulo.trim() ? undefined : 'Informe o título.',
      conteudo: conteudo.trim() ? undefined : 'O texto não pode ficar vazio.',
    }
    if (mostrarFaltas(faltas, setLocal, { titulo: tituloRef, conteudo: conteudoRef })) return
    publicar.mutate(
      { tipo, titulo: titulo.trim(), conteudo, dataVigencia: vigencia || null },
      {
        onSuccess: (doc) => {
          toast({
            titulo: `Versão ${doc.versao} publicada`,
            descricao: 'A SophIA passa a usar esta versão nas próximas mediações.',
          })
          aoPublicar()
        },
      },
    )
  }

  const erro = publicar.error
  const geral = erro && !(eApiError(erro) && erro.status === 400 && Object.keys(erro.campos).length > 0)
  useFocoNoErroDoServidor(formRef, erro)

  return (
    <section aria-labelledby={idTitulo} className="max-w-[80ch]">
      <h2 id={idTitulo} className="text-xl font-semibold text-tinta">
        {atual ? `Nova versão do ${ROTULO_TIPO_DOCUMENTO[tipo].toLowerCase()} (versão ${proxima})` : `Publicar o ${ROTULO_TIPO_DOCUMENTO[tipo].toLowerCase()}`}
      </h2>
      <Callout tom="info" icone={Sparkles} className="mt-4">
        A SophIA passa a usar a nova versão nas próximas mediações.
        {atual && ` A versão ${atual.versao} continua guardada no histórico.`}
      </Callout>
      <form ref={formRef} noValidate onSubmit={enviar} className="mt-6 flex flex-col gap-5">
        <div className="grid gap-4 sm:grid-cols-[minmax(0,1fr)_13rem]">
          <Field rotulo="Título" erro={local.titulo ?? (eApiError(erro) ? erro.campo('titulo') : undefined)}>
            <Input ref={tituloRef} value={titulo} onChange={(e) => setTitulo(e.target.value)} maxLength={200} />
          </Field>
          <Field rotulo="Em vigor a partir de" opcional erro={eApiError(erro) ? erro.campo('dataVigencia') : undefined}>
            <Input type="date" value={vigencia} onChange={(e) => setVigencia(e.target.value)} />
          </Field>
        </div>
        <Field
          rotulo="Texto"
          ajuda={atual ? 'Começa com o texto em vigor: altere o que mudou. As quebras de linha são mantidas.' : 'Cole o texto completo. As quebras de linha são mantidas.'}
          erro={local.conteudo ?? (eApiError(erro) ? erro.campo('conteudo') : undefined)}
        >
          <Textarea
            ref={conteudoRef}
            rows={22}
            value={conteudo}
            onChange={(e) => setConteudo(e.target.value)}
            className="leading-7"
          />
        </Field>
        {geral && <Callout tom="erro">{eApiError(erro) ? erro.erro : 'Algo deu errado. Tente de novo.'}</Callout>}
        {igual && <p className="text-sm text-tinta-2">O texto ainda é igual ao da versão em vigor.</p>}
        <div className="flex flex-wrap gap-2">
          <Button type="submit" variante="primario" icone={FilePlus2} carregando={publicar.isPending}>
            Publicar versão {proxima}
          </Button>
          <Button onClick={aoFechar}>Cancelar</Button>
        </div>
      </form>
    </section>
  )
}

function Carregando() {
  return (
    <div role="status" className="flex max-w-[72ch] flex-col gap-4 rounded-md border border-fio bg-superficie p-6 lg:p-9">
      <span className="sr-only">Carregando as regras…</span>
      <Skeleton className="h-6 w-2/3" />
      <Skeleton className="h-4 w-1/3" />
      <SkeletonTexto linhas={8} className="mt-4" />
    </div>
  )
}
