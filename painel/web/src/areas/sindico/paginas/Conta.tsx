// Minha conta (/sindico/conta): nome e telefone, e a troca de senha (a mesma do portal da ODRCon).
import { KeyRound, Save } from 'lucide-react'
import { useRef, useState, type FormEvent } from 'react'
import { useConta, useSalvarConta, useTrocarSenha } from '@/api/auth'
import { eApiError } from '@/api/http'
import type { Conta as ContaTipo } from '@/api/tipos'
import {
  Button,
  Callout,
  Checkbox,
  ErrorState,
  Field,
  Input,
  PageHeader,
  Section,
  Skeleton,
  toast,
} from '@/components/ui'
import { digitos, formatarTelefone, mascararTelefone } from '@/lib/formato'
import { mostrarFaltas, useFocoNoErroDoServidor } from '../componentes/formulario'

export default function Conta() {
  const conta = useConta()
  return (
    <>
      <PageHeader titulo="Minha conta" descricao="Seu nome, seu telefone e a senha de acesso ao painel." />
      <div className="flex max-w-2xl flex-col gap-4 md:gap-6">
        <Section titulo="Seus dados">
          {conta.isPending ? (
            <EsqueletoDados />
          ) : conta.isError ? (
            <ErrorState erro={conta.error} aoTentarDeNovo={() => void conta.refetch()} />
          ) : (
            <FormDados key={JSON.stringify(conta.data)} conta={conta.data} />
          )}
        </Section>
        <Section titulo="Senha" descricao="É a mesma senha do portal da ODRCon: ao trocar aqui, ela muda lá também.">
          <FormSenha />
        </Section>
      </div>
    </>
  )
}

/**
 * O formulário "Seus dados" enquanto a conta carrega, com as mesmas medidas (rótulos, dicas, campos
 * de 36 px ou 44 px no toque e o botão): a seção "Senha", embaixo, não pula quando os dados chegam.
 */
function EsqueletoDados() {
  return (
    <div role="status">
      <span className="sr-only">Carregando seus dados…</span>
      <div aria-hidden className="flex flex-col gap-4">
        <Field rotulo="Nome">
          <Skeleton className="h-9 w-full pointer-coarse:h-11" />
        </Field>
        <Field rotulo="E-mail" ajuda="É o seu login. Para trocar, fale com a ODRCon pelo Suporte.">
          <Skeleton className="h-9 w-full pointer-coarse:h-11" />
        </Field>
        <Field rotulo="Telefone" opcional ajuda="Com DDD.">
          <Skeleton className="h-9 w-full pointer-coarse:h-11" />
        </Field>
        <div>
          <Skeleton className="h-9 w-36 pointer-coarse:h-11" />
        </div>
      </div>
    </div>
  )
}

function FormDados({ conta }: { conta: ContaTipo }) {
  const salvar = useSalvarConta()
  const telefoneInicial = conta.telefone ? formatarTelefone(conta.telefone) : ''
  const [nome, setNome] = useState(conta.nome)
  const [telefone, setTelefone] = useState(telefoneInicial)
  const [local, setLocal] = useState<{ nome?: string; telefone?: string }>({})
  const formRef = useRef<HTMLFormElement>(null)
  const nomeRef = useRef<HTMLInputElement>(null)
  const telefoneRef = useRef<HTMLInputElement>(null)
  const erro = salvar.error
  const campo = (n: string) => (eApiError(erro) ? erro.campo(n) : undefined)
  useFocoNoErroDoServidor(formRef, erro)

  const enviar = (e: FormEvent) => {
    e.preventDefault()
    const mexeu = telefone !== telefoneInicial
    const d = digitos(telefone)
    const faltas = {
      nome: nome.trim().length < 2 ? 'Informe seu nome.' : undefined,
      telefone: mexeu && telefone && d.length !== 10 && d.length !== 11 ? 'Informe o telefone com DDD, como (79) 99999-0000.' : undefined,
    }
    if (mostrarFaltas(faltas, setLocal, { nome: nomeRef, telefone: telefoneRef })) return
    salvar.mutate(
      { nome: nome.trim(), telefone: mexeu ? telefone || null : conta.telefone },
      { onSuccess: () => toast({ titulo: 'Seus dados foram salvos' }) },
    )
  }

  return (
    <form ref={formRef} noValidate onSubmit={enviar} className="flex flex-col gap-4">
      <Field rotulo="Nome" erro={local.nome ?? campo('nome')}>
        <Input ref={nomeRef} value={nome} onChange={(e) => setNome(e.target.value)} autoComplete="name" maxLength={120} />
      </Field>
      <Field rotulo="E-mail" ajuda="É o seu login. Para trocar, fale com a ODRCon pelo Suporte.">
        <Input value={conta.email} readOnly autoComplete="email" />
      </Field>
      <Field rotulo="Telefone" opcional ajuda="Com DDD." erro={local.telefone ?? campo('telefone')}>
        <Input
          ref={telefoneRef}
          value={telefone}
          onChange={(e) => setTelefone(mascararTelefone(e.target.value))}
          inputMode="tel"
          autoComplete="tel"
          placeholder="(79) 99999-0000"
        />
      </Field>
      {erro && !campo('nome') && !campo('telefone') && (
        <Callout tom="erro">{eApiError(erro) ? erro.erro : 'Algo deu errado. Tente de novo.'}</Callout>
      )}
      <div>
        <Button type="submit" variante="primario" icone={Save} carregando={salvar.isPending}>
          Salvar dados
        </Button>
      </div>
    </form>
  )
}

function FormSenha() {
  const trocar = useTrocarSenha()
  const [atual, setAtual] = useState('')
  const [nova, setNova] = useState('')
  const [confirmacao, setConfirmacao] = useState('')
  const [mostrar, setMostrar] = useState(false)
  const [local, setLocal] = useState<{ atual?: string; nova?: string; confirmacao?: string }>({})
  const formRef = useRef<HTMLFormElement>(null)
  const atualRef = useRef<HTMLInputElement>(null)
  const novaRef = useRef<HTMLInputElement>(null)
  const confirmacaoRef = useRef<HTMLInputElement>(null)
  const erro = trocar.error
  const campo = (n: string) => (eApiError(erro) ? erro.campo(n) : undefined)
  useFocoNoErroDoServidor(formRef, erro)
  const tipo = mostrar ? 'text' : 'password'

  const enviar = (e: FormEvent) => {
    e.preventDefault()
    const faltas = {
      atual: atual ? undefined : 'Informe a senha atual.',
      nova: nova.length < 8 ? 'A nova senha precisa ter pelo menos 8 caracteres.' : undefined,
      confirmacao: confirmacao !== nova ? 'As duas senhas novas não são iguais.' : undefined,
    }
    if (mostrarFaltas(faltas, setLocal, { atual: atualRef, nova: novaRef, confirmacao: confirmacaoRef })) return
    trocar.mutate(
      { senhaAtual: atual, novaSenha: nova },
      {
        onSuccess: () => {
          toast({ titulo: 'Senha trocada', descricao: 'Use a senha nova no próximo acesso ao painel e ao portal.' })
          setAtual('')
          setNova('')
          setConfirmacao('')
          setLocal({})
          setMostrar(false)
        },
      },
    )
  }

  const geral = erro && !campo('senhaAtual') && !campo('novaSenha')

  return (
    <form ref={formRef} noValidate onSubmit={enviar} className="flex flex-col gap-4">
      <Field rotulo="Senha atual" erro={local.atual ?? campo('senhaAtual')}>
        <Input
          ref={atualRef}
          type={tipo}
          value={atual}
          onChange={(e) => setAtual(e.target.value)}
          autoComplete="current-password"
        />
      </Field>
      <Field rotulo="Nova senha" ajuda="Pelo menos 8 caracteres." erro={local.nova ?? campo('novaSenha')}>
        <Input
          ref={novaRef}
          type={tipo}
          value={nova}
          onChange={(e) => setNova(e.target.value)}
          autoComplete="new-password"
          maxLength={72}
        />
      </Field>
      <Field rotulo="Repita a nova senha" erro={local.confirmacao}>
        <Input
          ref={confirmacaoRef}
          type={tipo}
          value={confirmacao}
          onChange={(e) => setConfirmacao(e.target.value)}
          autoComplete="new-password"
          maxLength={72}
        />
      </Field>
      <Checkbox id="mostrar-senhas" rotulo="Mostrar as senhas" checked={mostrar} onChange={(e) => setMostrar(e.target.checked)} />
      {geral && <Callout tom="erro">{eApiError(erro) ? erro.erro : 'Algo deu errado. Tente de novo.'}</Callout>}
      <div>
        <Button type="submit" variante="primario" icone={KeyRound} carregando={trocar.isPending}>
          Trocar senha
        </Button>
      </div>
    </form>
  )
}
