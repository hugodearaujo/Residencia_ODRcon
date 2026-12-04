// Regras do condomínio (regimento e estatuto vigentes) e a publicação de uma versão nova.

import { ChevronDown, ChevronUp, FilePlus2, ScrollText, Send } from 'lucide-react'
import { useEffect, useId, useRef, useState, type FormEvent } from 'react'
import { cn } from 'cn'
import { usePublicarRegraOdrcon, useRegrasOdrcon } from '@/api/odrcon'
import type { Documento, TipoDocumento } from '@/api/tipos'
import {
  Button,
  Callout,
  DocumentoTexto,
  EmptyState,
  ErrorState,
  Field,
  Input,
  Section,
  Select,
  SkeletonTexto,
  Textarea,
  toast,
} from '@/components/ui'
import { formatarData } from '@/lib/formato'
import { ROTULO_TIPO_DOCUMENTO } from '@/lib/rotulos'
import { AvisoDeErro, CLASSE_LINHA_LISTA, CLASSE_LISTA, camposDoErro, formatarDiaIso } from './comum'
import { focarPrimeiroCampo, focarPrimeiroErro, useFormularioNoLugar } from '@/lib/foco'
import { GuardaDeSaida } from './GuardaDeSaida'

const TIPOS: TipoDocumento[] = ['regimento', 'estatuto']

function subtitulo(doc: Documento): string {
  return [
    ROTULO_TIPO_DOCUMENTO[doc.tipo],
    `versão ${doc.versao}`,
    doc.dataVigencia ? `vigente desde ${formatarDiaIso(doc.dataVigencia)}` : null,
    `publicada em ${formatarData(doc.atualizadoEm)}`,
  ]
    .filter(Boolean)
    .join(' · ')
}

export function RegrasDoCondominio({ condominioId, id, className }: { condominioId: string; id?: string; className?: string }) {
  const regras = useRegrasOdrcon(condominioId)
  const form = useFormularioNoLugar<'cabecalho' | 'vazio'>('cabecalho')
  const publicando = form.aberto
  const lista = regras.data ?? []

  return (
    <Section
      id={id}
      titulo="Regras do condomínio"
      descricao="Regimento e estatuto vigentes: é o texto que a SophIA consulta nas mediações."
      acoes={
        !publicando && (
          <Button
            ref={form.refBotao('cabecalho')}
            tamanho="sm"
            icone={FilePlus2}
            onClick={() => form.abrir('cabecalho')}
            disabled={regras.isPending}
          >
            Publicar nova versão
          </Button>
        )
      }
      className={className}
    >
      {publicando && (
        <FormNovaVersao
          condominioId={condominioId}
          vigentes={lista}
          aoFechar={form.fechar}
          aoPublicar={form.salvou}
          // Com a lista embaixo, um fio de ponta a ponta separa o formulário das versões vigentes.
          className={
            lista.length > 0 ? '-mx-(--card-spacing) mb-2 border-b px-(--card-spacing) pb-6' : regras.isError ? 'mb-6' : undefined
          }
        />
      )}
      {regras.isPending ? (
        <SkeletonTexto linhas={2} />
      ) : regras.isError ? (
        <ErrorState erro={regras.error} aoTentarDeNovo={() => void regras.refetch()} />
      ) : lista.length === 0 ? (
        !publicando && (
          <EmptyState
            compacto
            icone={ScrollText}
            titulo="Nenhuma regra publicada"
            descricao="Sem o regimento, a SophIA media só com bom senso. Publique o texto do condomínio."
            acao={
              <Button ref={form.refBotao('vazio')} tamanho="sm" icone={FilePlus2} onClick={() => form.abrir('vazio')}>
                Publicar regimento
              </Button>
            }
          />
        )
      ) : (
        <ul className={CLASSE_LISTA}>
          {lista.map((doc) => (
            <ItemRegra key={doc.id} doc={doc} />
          ))}
        </ul>
      )}
    </Section>
  )
}

function ItemRegra({ doc }: { doc: Documento }) {
  const [aberto, setAberto] = useState(false)
  const idTexto = useId()
  return (
    <li className={cn('py-3.5', CLASSE_LINHA_LISTA)}>
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between sm:gap-6">
        <div className="min-w-0">
          <p className="font-semibold text-foreground">{doc.titulo}</p>
          <p className="mt-0.5 text-sm text-muted-foreground">{subtitulo(doc)}</p>
        </div>
        <Button
          tamanho="sm"
          variante="discreto"
          iconeDireita={aberto ? ChevronUp : ChevronDown}
          aria-expanded={aberto}
          aria-controls={idTexto}
          onClick={() => setAberto((a) => !a)}
          className="self-start sm:self-center"
        >
          {aberto ? 'Esconder o texto' : 'Ler o texto'}
        </Button>
      </div>
      <div id={idTexto} hidden={!aberto}>
        {aberto && <DocumentoTexto titulo={doc.titulo} subtitulo={subtitulo(doc)} texto={doc.conteudo} className="mt-4" />}
      </div>
    </li>
  )
}

function FormNovaVersao({
  condominioId,
  vigentes,
  aoFechar,
  aoPublicar,
  className,
}: {
  condominioId: string
  vigentes: Documento[]
  /** Cancelar. */
  aoFechar: () => void
  /** Depois de publicar. */
  aoPublicar: () => void
  className?: string
}) {
  const publicar = usePublicarRegraOdrcon(condominioId)
  const form = useRef<HTMLFormElement>(null)
  // Abre no lugar do botão, que some: o foco vem para o primeiro campo em vez de cair na página.
  useEffect(() => focarPrimeiroCampo(form.current), [])
  const idTitulo = useId()
  const inicial = vigentes[0]?.tipo ?? 'regimento'
  const daVersao = (tipo: TipoDocumento) => vigentes.find((d) => d.tipo === tipo)
  const [tipo, setTipo] = useState<TipoDocumento>(inicial)
  const [titulo, setTitulo] = useState(daVersao(inicial)?.titulo ?? '')
  const [conteudo, setConteudo] = useState(daVersao(inicial)?.conteudo ?? '')
  const [vigencia, setVigencia] = useState('')
  const [tentou, setTentou] = useState(false)
  const servidor = camposDoErro(publicar.error)
  const atual = daVersao(tipo)
  // Texto mexido e não publicado: sair da página pede confirmação (Cancelar continua descartando).
  const editado =
    conteudo.trim() !== (atual?.conteudo ?? '').trim() || (atual !== undefined && titulo.trim() !== atual.titulo.trim())

  const erros = {
    titulo: tentou && !titulo.trim() ? 'Informe o título.' : servidor.titulo,
    conteudo: tentou && !conteudo.trim() ? 'O texto não pode ficar vazio.' : servidor.conteudo,
    dataVigencia: servidor.dataVigencia,
  }

  const trocarTipo = (novo: TipoDocumento) => {
    setTipo(novo)
    // começa do texto vigente daquele tipo, para editar só o que mudou
    setTitulo(daVersao(novo)?.titulo ?? ROTULO_TIPO_DOCUMENTO[novo])
    setConteudo(daVersao(novo)?.conteudo ?? '')
  }

  const enviar = (evento: FormEvent<HTMLFormElement>) => {
    evento.preventDefault()
    setTentou(true)
    if (!titulo.trim() || !conteudo.trim()) {
      focarPrimeiroErro(form.current)
      return
    }
    publicar.mutate(
      { tipo, titulo: titulo.trim(), conteudo, dataVigencia: vigencia || null },
      {
        onSuccess: (doc) => {
          toast({ titulo: `${ROTULO_TIPO_DOCUMENTO[doc.tipo]}: versão ${doc.versao} publicada` })
          aoPublicar()
        },
        onError: () => focarPrimeiroErro(form.current),
      },
    )
  }

  return (
    <div className={className}>
      <form
        ref={form}
        onSubmit={enviar}
        noValidate
        aria-labelledby={idTitulo}
        className="flex max-w-[72ch] flex-col gap-5"
      >
        <h3 id={idTitulo} className="text-base font-semibold text-foreground">
          Nova versão
        </h3>
        <Callout tom="info">
          {atual
            ? `Ao publicar, a versão ${atual.versao} deixa de valer e a SophIA passa a usar o texto novo nas mediações. As anteriores ficam no histórico.`
            : 'Ao publicar, a SophIA passa a usar este texto nas mediações deste condomínio.'}
        </Callout>
        <div className="grid gap-5 sm:grid-cols-2">
          <Field rotulo="Documento">
            <Select value={tipo} onChange={(e) => trocarTipo(e.target.value as TipoDocumento)}>
              {TIPOS.map((t) => (
                <option key={t} value={t}>
                  {ROTULO_TIPO_DOCUMENTO[t]}
                </option>
              ))}
            </Select>
          </Field>
          <Field rotulo="Vigente desde" opcional erro={erros.dataVigencia}>
            <Input type="date" value={vigencia} onChange={(e) => setVigencia(e.target.value)} />
          </Field>
        </div>
        <Field rotulo="Título" erro={erros.titulo}>
          <Input value={titulo} onChange={(e) => setTitulo(e.target.value)} maxLength={200} />
        </Field>
        <Field
          rotulo="Texto"
          ajuda={atual ? 'Começa com o texto vigente: altere o que mudou.' : 'Cole o texto completo, como foi aprovado em assembleia.'}
          erro={erros.conteudo}
        >
          <Textarea value={conteudo} onChange={(e) => setConteudo(e.target.value)} rows={14} />
        </Field>
        <AvisoDeErro erro={publicar.error} titulo="Não foi possível publicar" camposVisiveis={['titulo', 'conteudo', 'dataVigencia']} />
        <div className="flex flex-wrap items-center gap-3">
          <Button type="submit" variante="primario" icone={Send} carregando={publicar.isPending}>
            Publicar versão
          </Button>
          <Button variante="discreto" onClick={aoFechar}>
            Cancelar
          </Button>
        </div>
        <GuardaDeSaida
          ativa={editado && !publicar.isSuccess}
          titulo="Sair sem publicar a versão nova?"
          descricao="O texto que você editou ainda não foi publicado e será descartado."
        />
      </form>
    </div>
  )
}
