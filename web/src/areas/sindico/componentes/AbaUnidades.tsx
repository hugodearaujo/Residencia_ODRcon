// Aba "Unidades" de Moradores: lista com ativar/desativar e o cadastro de várias unidades de uma vez.

import { Building2, Plus, SearchX, X } from 'lucide-react'
import { useMemo, useRef, useState, type FormEvent } from 'react'
import { eApiError } from '@/api/http'
import { useAlterarUnidade, useCriarUnidades, useUnidades } from '@/api/sindico'
import type { TipoUnidade, UnidadeLinha } from '@/api/tipos'
import {
  Button,
  Callout,
  EmptyState,
  ErrorState,
  Field,
  Input,
  SegmentedControl,
  Select,
  Table,
  Textarea,
  TextLink,
  toast,
  type Coluna,
} from '@/components/ui'
import type { useFormularioNoLugar } from '@/lib/foco'
import { pluralizar } from '@/lib/formato'
import { CartaoPainel } from './CartaoPainel'
import { mostrarFaltas } from './formulario'
import { Interruptor } from './Interruptor'
import { PlacaUnidade } from './Unidades'

type Mostrar = 'todas' | 'ativas' | 'desativadas'

/** Mesma normalização do servidor: espaços aparados, repetidos (sem diferenciar maiúsculas) contam uma vez. */
function lerNomes(texto: string): string[] {
  const vistos = new Map<string, string>()
  for (const parte of texto.split(/[\n,;]+/)) {
    const nome = parte.trim().replace(/\s+/g, ' ')
    if (nome && !vistos.has(nome.toLowerCase())) vistos.set(nome.toLowerCase(), nome)
  }
  return [...vistos.values()]
}

function listaCurta(nomes: string[], maximo = 8): string {
  if (nomes.length <= maximo) return nomes.join(', ')
  return `${nomes.slice(0, maximo).join(', ')} e mais ${nomes.length - maximo}`
}

export function AbaUnidades({
  cid,
  form,
}: {
  cid: string
  /**
   * "Adicionar unidades" abre no lugar (o botão do cabeçalho mora na página): cancelar devolve o
   * foco a quem abriu (o cabeçalho ou o vazio), salvar devolve ao botão do cabeçalho.
   */
  form: ReturnType<typeof useFormularioNoLugar<'cabecalho' | 'vazio'>>
}) {
  const adicionando = form.aberto
  const consulta = useUnidades(cid)
  const alterar = useAlterarUnidade(cid)
  const [mostrar, setMostrar] = useState<Mostrar>('todas')
  const [busca, setBusca] = useState('')
  const [alterando, setAlterando] = useState<string | null>(null)

  const todas = consulta.data ?? []
  const desativadas = todas.filter((u) => !u.ativa).length
  const visiveis = useMemo(() => {
    const b = busca.trim().toLowerCase()
    return todas.filter(
      (u) =>
        (mostrar === 'todas' || (mostrar === 'ativas' ? u.ativa : !u.ativa)) && (!b || u.nome.toLowerCase().includes(b)),
    )
  }, [todas, mostrar, busca])

  const mudarAtiva = (u: UnidadeLinha, ativa: boolean) => {
    setAlterando(u.nome)
    alterar.mutate(
      { nome: u.nome, ativa },
      {
        onSuccess: () =>
          toast({
            titulo: ativa ? `Unidade ${u.nome} reativada` : `Unidade ${u.nome} desativada`,
            descricao: ativa ? undefined : 'Ela não recebe moradores novos até ser reativada.',
          }),
        onError: (erro) =>
          toast({ titulo: `Não foi possível alterar a unidade ${u.nome}`, descricao: eApiError(erro) ? erro.erro : undefined, tom: 'erro' }),
        onSettled: () => setAlterando(null),
      },
    )
  }

  const colunas: Coluna<UnidadeLinha>[] = [
    {
      id: 'unidade',
      cabecalho: 'Unidade',
      principal: true,
      celula: (u) => <PlacaUnidade nome={u.nome} />,
      className: 'lg:w-40',
    },
    { id: 'tipo', cabecalho: 'Tipo', celula: (u) => u.tipo },
    {
      id: 'moradores',
      cabecalho: 'Moradores',
      celula: (u) =>
        u.moradores > 0 ? (
          <TextLink to={`/sindico/${cid}/moradores?unidade=${encodeURIComponent(u.nome)}`}>
            {pluralizar(u.moradores, 'morador', 'moradores')}
          </TextLink>
        ) : (
          <span className="text-muted-foreground">Nenhum</span>
        ),
    },
    {
      id: 'ativa',
      cabecalho: 'Situação',
      celula: (u) => (
        <Interruptor
          ligado={u.ativa}
          rotulo={`Unidade ${u.nome} ativa`}
          carregando={alterando === u.nome}
          desabilitado={alterando !== null && alterando !== u.nome}
          aoMudar={(ativa) => mudarAtiva(u, ativa)}
        />
      ),
      className: 'lg:w-48',
    },
  ]

  if (consulta.isError && !consulta.data) {
    return <ErrorState erro={consulta.error} aoTentarDeNovo={() => void consulta.refetch()} />
  }

  return (
    <div className="flex flex-col gap-4 md:gap-6">
      {adicionando && (
        <PainelNovasUnidades cid={cid} existentes={todas} aoFechar={form.fechar} aoSalvar={form.salvou} />
      )}

      {/* Os filtros já nascem no lugar enquanto a lista carrega (nada pula quando ela chega). */}
      {(consulta.isPending || todas.length > 0) && (
        <div className="flex flex-wrap items-end gap-3">
          <Field rotulo="Buscar unidade" className="w-full sm:w-56">
            <Input type="search" value={busca} onChange={(e) => setBusca(e.target.value)} placeholder="Ex.: 304" />
          </Field>
          <div className="flex max-w-full min-w-0 flex-col gap-2">
            <span aria-hidden className="text-base leading-snug font-medium text-foreground">
              Mostrar
            </span>
            <SegmentedControl<Mostrar>
              className="max-w-full"
              rotulo="Mostrar unidades"
              valor={mostrar}
              aoMudar={setMostrar}
              opcoes={[
                { valor: 'todas', rotulo: 'Todas' },
                { valor: 'ativas', rotulo: 'Ativas' },
                { valor: 'desativadas', rotulo: `Desativadas (${desativadas})` },
              ]}
            />
          </div>
        </div>
      )}

      {/* A contagem fica colada à tabela, como na aba Moradores; a linha dela já existe enquanto carrega. */}
      <div className="flex flex-col gap-3">
        {(consulta.isPending || todas.length > 0) && (
          // A frase ocupa duas linhas no celular e uma a partir de 640 px: o lugar dela já fica guardado.
          <p aria-live="polite" className="min-h-10 text-sm text-muted-foreground sm:min-h-5">
            {consulta.data && (
              <>
                {pluralizar(visiveis.length, 'unidade', 'unidades')}
                {visiveis.length !== todas.length && ` de ${todas.length}`}. Unidade desativada não recebe moradores novos.
              </>
            )}
          </p>
        )}

        <Table
          colunas={colunas}
          linhas={visiveis}
          chave={(u) => u.nome}
          legenda="Unidades do condomínio"
          larguraMinima={31}
          carregando={consulta.isPending}
          vazio={
            todas.length === 0 ? (
              <EmptyState
                icone={Building2}
                titulo="Nenhuma unidade cadastrada"
                descricao="Cadastre as unidades do condomínio para poder ligar cada morador à sua unidade."
                acao={
                  !adicionando && (
                    <Button
                      ref={form.refBotao('vazio')}
                      variante="primario"
                      icone={Plus}
                      onClick={() => form.abrir('vazio')}
                    >
                      Adicionar unidades
                    </Button>
                  )
                }
              />
            ) : (
              <EmptyState
                icone={SearchX}
                compacto
                titulo="Nenhuma unidade com esse filtro"
                acao={
                  <Button
                    tamanho="sm"
                    icone={X}
                    onClick={() => {
                      setBusca('')
                      setMostrar('todas')
                    }}
                  >
                    Mostrar todas
                  </Button>
                }
              />
            )
          }
        />
      </div>
    </div>
  )
}

function PainelNovasUnidades({
  cid,
  existentes,
  aoFechar,
  aoSalvar,
}: {
  cid: string
  existentes: UnidadeLinha[]
  aoFechar: () => void
  aoSalvar: () => void
}) {
  const textoRef = useRef<HTMLTextAreaElement>(null)
  const criar = useCriarUnidades(cid)
  const [texto, setTexto] = useState('')
  const [tipo, setTipo] = useState<TipoUnidade>('Apartamento')
  const [falta, setFalta] = useState<string | undefined>()

  const nomes = useMemo(() => lerNomes(texto), [texto])
  const porChave = useMemo(() => new Map(existentes.map((u) => [u.nome.trim().toLowerCase(), u])), [existentes])
  const novas = nomes.filter((n) => !porChave.has(n.toLowerCase()))
  const reativar = nomes.filter((n) => porChave.get(n.toLowerCase())?.ativa === false)
  const jaAtivas = nomes.filter((n) => porChave.get(n.toLowerCase())?.ativa === true)
  const longas = nomes.filter((n) => n.length > 40)

  const enviar = (e: FormEvent) => {
    e.preventDefault()
    const faltas = {
      nomes:
        nomes.length === 0
          ? 'Informe pelo menos uma unidade.'
          : longas.length > 0
            ? `O nome "${longas[0].slice(0, 20)}…" passa de 40 caracteres.`
            : undefined,
    }
    if (mostrarFaltas(faltas, (f) => setFalta(f.nomes), { nomes: textoRef })) return
    criar.mutate(
      { nomes, tipo },
      {
        onSuccess: () => {
          const partes = [
            novas.length ? pluralizar(novas.length, 'unidade nova', 'unidades novas') : null,
            reativar.length ? pluralizar(reativar.length, 'reativada', 'reativadas') : null,
          ].filter(Boolean)
          toast({ titulo: partes.length ? `Unidades salvas: ${partes.join(', ')}` : 'Nada mudou: as unidades já existiam' })
          aoSalvar()
        },
      },
    )
  }

  const erroServidor = eApiError(criar.error) ? (criar.error.campo('nomes') ?? criar.error.erro) : criar.error ? 'Algo deu errado. Tente de novo.' : null

  return (
    <CartaoPainel
      titulo="Adicionar unidades"
      descricao="Escreva várias de uma vez. Unidades que já existem ficam como estão; as desativadas voltam a ficar ativas."
      fechar={{ rotulo: 'Fechar', aoFechar }}
    >
      <form noValidate onSubmit={enviar} className="grid grid-cols-[minmax(0,1fr)] gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <div className="flex flex-col gap-4">
          <Field
            rotulo="Nomes das unidades"
            ajuda="Uma por linha ou separadas por vírgula. Ex.: 101, 102, 103 ou Casa 12."
            erro={falta ?? erroServidor ?? undefined}
          >
            <Textarea ref={textoRef} rows={5} value={texto} onChange={(e) => setTexto(e.target.value)} autoFocus />
          </Field>
          <Field rotulo="Tipo">
            <Select value={tipo} onChange={(e) => setTipo(e.target.value as TipoUnidade)}>
              <option value="Apartamento">Apartamento</option>
              <option value="Casa">Casa</option>
              <option value="Outro">Outro (loja, sala, garagem…)</option>
            </Select>
          </Field>
        </div>
        {/* No celular o resumo desce para baixo dos campos, separado por um fio. */}
        <div className="flex flex-col gap-4 border-t pt-6 lg:border-t-0 lg:border-l lg:pt-0 lg:pl-6">
          <h3 className="text-base font-semibold text-foreground">O que vai acontecer</h3>
          {nomes.length === 0 ? (
            <p className="text-base text-muted-foreground">Escreva os nomes ao lado para ver o resumo antes de salvar.</p>
          ) : (
            <ul className="flex flex-col gap-2 text-base text-foreground">
              {novas.length > 0 && (
                <li>
                  <strong>{pluralizar(novas.length, 'unidade nova', 'unidades novas')}:</strong> {listaCurta(novas)}
                </li>
              )}
              {reativar.length > 0 && (
                <li>
                  <strong>{pluralizar(reativar.length, 'volta a ficar ativa', 'voltam a ficar ativas')}:</strong>{' '}
                  {listaCurta(reativar)}
                </li>
              )}
              {jaAtivas.length > 0 && (
                <li className="text-muted-foreground">
                  {pluralizar(jaAtivas.length, 'já existe e fica como está', 'já existem e ficam como estão')}:{' '}
                  {listaCurta(jaAtivas)}
                </li>
              )}
            </ul>
          )}
          {criar.isError && !erroServidor && <Callout tom="erro">Algo deu errado. Tente de novo.</Callout>}
          <div className="mt-auto flex flex-wrap gap-2 pt-2">
            <Button type="submit" variante="primario" icone={Plus} carregando={criar.isPending} disabled={nomes.length === 0}>
              {novas.length + reativar.length > 0
                ? `Salvar ${pluralizar(novas.length + reativar.length, 'unidade', 'unidades')}`
                : 'Salvar unidades'}
            </Button>
            <Button onClick={aoFechar}>Cancelar</Button>
          </div>
        </div>
      </form>
    </CartaoPainel>
  )
}
