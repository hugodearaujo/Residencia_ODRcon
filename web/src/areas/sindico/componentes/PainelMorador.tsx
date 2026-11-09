// Cadastro e edição de morador, em linha (sem modal), no topo da lista de moradores.
// Erros do servidor: ApiError.campos vai para cada campo; o resto (409, 403…) num aviso.

import { Plus, Trash2, UserPlus, X } from 'lucide-react'
import { useEffect, useId, useMemo, useRef, useState, type FormEvent } from 'react'
import { eApiError } from '@/api/http'
import {
  useAdicionarUnidadeMorador,
  useCriarMorador,
  useEditarMorador,
  useRemoverUnidadeMorador,
  useUnidades,
} from '@/api/sindico'
import type { MoradorLinha } from '@/api/tipos'
import { Button, Callout, ConfirmDialog, Field, IconButton, Input, Select, toast } from '@/components/ui'
import { digitos, formatarTelefone, mascararTelefone } from '@/lib/formato'
import { mostrarFaltas, useFocoNoErroDoServidor } from './formulario'
import { PlacaUnidade } from './Unidades'

function erroDoCampo(erro: unknown, campo: string): string | undefined {
  return eApiError(erro) ? erro.campo(campo) : undefined
}

/** Mensagem geral: tudo que não é só erro de campo (409, 403, 500, sem conexão). */
function erroGeral(erro: unknown): string | null {
  if (!erro) return null
  if (eApiError(erro)) {
    if (erro.status === 400 && Object.keys(erro.campos).length > 0) return null
    return erro.erro
  }
  return 'Algo deu errado. Tente de novo em instantes.'
}

function telefoneValido(valor: string): boolean {
  const d = digitos(valor)
  return d.length === 10 || d.length === 11
}

function ordenar(nomes: string[]): string[] {
  return [...nomes].sort((a, b) => a.localeCompare(b, 'pt-BR', { numeric: true }))
}

function useUnidadesAtivas(cid: string) {
  const unidades = useUnidades(cid)
  const ativas = useMemo(() => ordenar((unidades.data ?? []).filter((u) => u.ativa).map((u) => u.nome)), [unidades.data])
  return { ativas, carregando: unidades.isPending }
}

// ───────────── Cadastro ─────────────

export function PainelCadastro({
  cid,
  unidadeInicial,
  aoFechar,
}: {
  cid: string
  unidadeInicial?: string
  aoFechar: () => void
}) {
  const idTitulo = useId()
  const formRef = useRef<HTMLFormElement>(null)
  const nomeRef = useRef<HTMLInputElement>(null)
  const unidadeRef = useRef<HTMLSelectElement>(null)
  const telefoneRef = useRef<HTMLInputElement>(null)
  const { ativas, carregando } = useUnidadesAtivas(cid)
  const criar = useCriarMorador(cid)
  useFocoNoErroDoServidor(formRef, criar.error)
  const [nome, setNome] = useState('')
  const [unidade, setUnidade] = useState(unidadeInicial ?? '')
  const [telefone, setTelefone] = useState('')
  const [local, setLocal] = useState<{ nome?: string; unidade?: string; telefone?: string }>({})

  useEffect(() => {
    nomeRef.current?.focus()
  }, [])

  useEffect(() => {
    if (unidadeInicial) setUnidade(unidadeInicial)
  }, [unidadeInicial])

  const enviar = (e: FormEvent) => {
    e.preventDefault()
    const faltas = {
      nome: nome.trim().length < 2 ? 'Informe o nome do morador.' : undefined,
      unidade: unidade ? undefined : 'Escolha a unidade.',
      telefone: telefoneValido(telefone) ? undefined : 'Informe o WhatsApp com DDD, como (79) 99999-0000.',
    }
    if (mostrarFaltas(faltas, setLocal, { nome: nomeRef, unidade: unidadeRef, telefone: telefoneRef })) return
    criar.mutate(
      { nome: nome.trim(), unidade, telefone },
      {
        onSuccess: (morador) => {
          toast({
            titulo: 'Morador cadastrado',
            descricao: `${morador.nome} já pode conversar com a SophIA pelo WhatsApp.`,
          })
          setNome('')
          setTelefone('')
          setLocal({})
          criar.reset()
          nomeRef.current?.focus()
        },
      },
    )
  }

  const geral = erroGeral(criar.error)

  return (
    <section aria-labelledby={idTitulo} className="rounded-md border border-fio bg-superficie p-4 sm:p-5 lg:p-6">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h2 id={idTitulo} className="text-xl font-semibold text-tinta">
            Cadastrar morador
          </h2>
          <p className="mt-1 max-w-[68ch] text-base text-tinta-2">
            Com o telefone cadastrado, o morador já pode conversar com a SophIA pelo WhatsApp.
          </p>
        </div>
        <IconButton icone={X} rotulo="Fechar o cadastro" onClick={aoFechar} className="-mt-1.5 -mr-1.5" />
      </div>

      <form ref={formRef} noValidate onSubmit={enviar} className="mt-5 flex flex-col gap-5">
        <div className="grid gap-4 md:grid-cols-[minmax(0,1.5fr)_minmax(0,0.8fr)_minmax(0,1fr)]">
          <Field rotulo="Nome" erro={local.nome ?? erroDoCampo(criar.error, 'nome')}>
            <Input ref={nomeRef} value={nome} onChange={(e) => setNome(e.target.value)} autoComplete="off" maxLength={120} />
          </Field>
          <Field rotulo="Unidade" erro={local.unidade ?? erroDoCampo(criar.error, 'unidade')}>
            <Select ref={unidadeRef} value={unidade} onChange={(e) => setUnidade(e.target.value)} disabled={carregando}>
              <option value="">{carregando ? 'Carregando…' : 'Escolha'}</option>
              {ativas.map((n) => (
                <option key={n} value={n}>
                  {n}
                </option>
              ))}
            </Select>
          </Field>
          <Field rotulo="WhatsApp com DDD" erro={local.telefone ?? erroDoCampo(criar.error, 'telefone')}>
            <Input
              ref={telefoneRef}
              value={telefone}
              onChange={(e) => setTelefone(mascararTelefone(e.target.value))}
              inputMode="tel"
              autoComplete="off"
              placeholder="(79) 99999-0000"
            />
          </Field>
        </div>
        {geral && <Callout tom="erro">{geral}</Callout>}
        <div className="flex flex-wrap gap-2">
          <Button type="submit" variante="primario" icone={UserPlus} carregando={criar.isPending}>
            Cadastrar morador
          </Button>
          <Button onClick={aoFechar}>Fechar</Button>
        </div>
      </form>
    </section>
  )
}

// ───────────── Edição ─────────────

export function PainelEdicao({
  cid,
  morador: inicial,
  aoFechar,
}: {
  cid: string
  morador: MoradorLinha
  aoFechar: () => void
}) {
  const idTitulo = useId()
  const tituloRef = useRef<HTMLHeadingElement>(null)
  const formRef = useRef<HTMLFormElement>(null)
  const nomeRef = useRef<HTMLInputElement>(null)
  const telefoneRef = useRef<HTMLInputElement>(null)
  const [morador, setMorador] = useState(inicial)
  const [nome, setNome] = useState(inicial.nome)
  const telefoneInicial = inicial.telefone ? formatarTelefone(inicial.telefone) : ''
  const [telefone, setTelefone] = useState(telefoneInicial)
  const [local, setLocal] = useState<{ nome?: string; telefone?: string }>({})
  const [novaUnidade, setNovaUnidade] = useState('')
  const [removendo, setRemovendo] = useState<string | null>(null)
  const { ativas } = useUnidadesAtivas(cid)
  const editar = useEditarMorador(cid)
  const adicionar = useAdicionarUnidadeMorador(cid)
  const remover = useRemoverUnidadeMorador(cid)
  useFocoNoErroDoServidor(formRef, editar.error)

  useEffect(() => {
    tituloRef.current?.focus()
    tituloRef.current?.scrollIntoView({ block: 'nearest' })
  }, [inicial.userId])

  const disponiveis = ativas.filter((u) => !morador.unidades.includes(u))
  const telefoneOriginal = inicial.telefone ?? ''
  // Telefones antigos podem estar fora da máscara: só valida (e só envia) o que a pessoa mexeu.
  const telefoneMexido = telefone !== telefoneInicial

  const salvar = (e: FormEvent) => {
    e.preventDefault()
    const faltas = {
      nome: nome.trim().length < 2 ? 'Informe o nome do morador.' : undefined,
      telefone:
        telefone && telefoneMexido && !telefoneValido(telefone)
          ? 'Informe o WhatsApp com DDD, como (79) 99999-0000.'
          : undefined,
    }
    if (mostrarFaltas(faltas, setLocal, { nome: nomeRef, telefone: telefoneRef })) return
    editar.mutate(
      { userId: morador.userId, nome: nome.trim(), telefone: telefoneMexido ? telefone : telefoneOriginal },
      {
        onSuccess: (atualizado) => {
          setMorador(atualizado)
          toast({ titulo: 'Alterações salvas', descricao: atualizado.nome })
          aoFechar()
        },
      },
    )
  }

  const incluirUnidade = () => {
    if (!novaUnidade) return
    adicionar.mutate(
      { userId: morador.userId, unidade: novaUnidade },
      {
        onSuccess: (atualizado) => {
          setMorador(atualizado)
          toast({ titulo: `${atualizado.nome} agora também mora na unidade ${novaUnidade}` })
          setNovaUnidade('')
        },
      },
    )
  }

  const confirmarRemocao = () => {
    const unidade = removendo
    if (!unidade) return
    remover.mutate(
      { userId: morador.userId, unidade },
      {
        onSuccess: () => {
          const restantes = morador.unidades.filter((u) => u !== unidade)
          setRemovendo(null)
          toast({ titulo: `${morador.nome} saiu da unidade ${unidade}` })
          if (restantes.length === 0) aoFechar()
          else setMorador({ ...morador, unidades: restantes })
        },
      },
    )
  }

  const geralEdicao = erroGeral(editar.error)
  const geralUnidade = erroGeral(adicionar.error) ?? erroDoCampo(adicionar.error, 'unidade') ?? null
  const ultimaUnidade = morador.unidades.length === 1

  return (
    <section aria-labelledby={idTitulo} className="rounded-md border border-fio bg-superficie p-4 sm:p-5 lg:p-6">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h2 id={idTitulo} ref={tituloRef} tabIndex={-1} className="text-xl font-semibold text-tinta focus:outline-none">
            Editar {morador.nome}
          </h2>
          <p className="mt-1 max-w-[68ch] text-base text-tinta-2">
            A SophIA reconhece o morador pelo WhatsApp cadastrado aqui; sem telefone, ela não tem como atender.
          </p>
        </div>
        <IconButton icone={X} rotulo="Fechar a edição" onClick={aoFechar} className="-mt-1.5 -mr-1.5" />
      </div>

      <div className="mt-5 grid gap-8 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
        <form ref={formRef} noValidate onSubmit={salvar} className="flex flex-col gap-4">
          <Field rotulo="Nome" erro={local.nome ?? erroDoCampo(editar.error, 'nome')}>
            <Input ref={nomeRef} value={nome} onChange={(e) => setNome(e.target.value)} autoComplete="off" maxLength={120} />
          </Field>
          <Field
            rotulo="WhatsApp"
            ajuda="Com DDD. Apague o número para tirar o acesso à SophIA."
            opcional
            erro={local.telefone ?? erroDoCampo(editar.error, 'telefone')}
          >
            <Input
              ref={telefoneRef}
              value={telefone}
              onChange={(e) => setTelefone(mascararTelefone(e.target.value))}
              inputMode="tel"
              autoComplete="off"
              placeholder="(79) 99999-0000"
            />
          </Field>
          {geralEdicao && <Callout tom="erro">{geralEdicao}</Callout>}
          <div className="flex flex-wrap gap-2">
            <Button type="submit" variante="primario" carregando={editar.isPending}>
              Salvar alterações
            </Button>
            <Button onClick={aoFechar}>Cancelar</Button>
          </div>
        </form>

        <div className="flex flex-col gap-3 lg:border-l lg:border-fio lg:pl-8">
          <h3 className="text-lg font-semibold text-tinta">Unidades</h3>
          <ul className="divide-y divide-fio border-y border-fio">
            {morador.unidades.map((u) => (
              <li key={u} className="flex min-h-12 items-center justify-between gap-3 py-1.5">
                <PlacaUnidade nome={u} />
                <Button tamanho="sm" variante="discreto" icone={Trash2} onClick={() => setRemovendo(u)}>
                  Tirar da unidade
                </Button>
              </li>
            ))}
          </ul>
          <div className="flex flex-wrap items-end gap-2">
            <Field rotulo="Acrescentar unidade" className="min-w-40 flex-1">
              <Select value={novaUnidade} onChange={(e) => setNovaUnidade(e.target.value)}>
                <option value="">Escolha</option>
                {disponiveis.map((n) => (
                  <option key={n} value={n}>
                    {n}
                  </option>
                ))}
              </Select>
            </Field>
            <Button icone={Plus} onClick={incluirUnidade} disabled={!novaUnidade} carregando={adicionar.isPending}>
              Acrescentar
            </Button>
          </div>
          {geralUnidade && <Callout tom="erro">{geralUnidade}</Callout>}
        </div>
      </div>

      <ConfirmDialog
        aberto={removendo !== null}
        aoMudar={(aberto) => {
          if (!aberto) {
            setRemovendo(null)
            remover.reset()
          }
        }}
        titulo={`Tirar ${morador.nome} da unidade ${removendo ?? ''}?`}
        descricao={
          ultimaUnidade
            ? `É a única unidade de ${morador.nome} neste condomínio: o nome sai da lista de moradores e a SophIA deixa de atender pelo WhatsApp sobre este condomínio. O cadastro na plataforma continua.`
            : `${morador.nome} continua nas outras unidades. O cadastro na plataforma não é apagado.`
        }
        confirmar="Tirar da unidade"
        perigo
        carregando={remover.isPending}
        aoConfirmar={confirmarRemocao}
      >
        {remover.isError && <Callout tom="erro">{erroGeral(remover.error)}</Callout>}
      </ConfirmDialog>
    </section>
  )
}
