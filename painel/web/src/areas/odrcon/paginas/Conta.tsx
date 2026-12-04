import { KeyRound, Save } from 'lucide-react'
import { useRef, useState, type FormEvent } from 'react'
import { useConta, useSalvarConta, useTrocarSenha } from '@/api/auth'
import type { Conta as ContaUsuario } from '@/api/tipos'
import { Button, Checkbox, ErrorState, Field, Input, PageHeader, Section, SkeletonTexto, toast } from '@/components/ui'
import { formatarTelefone } from '@/lib/formato'
import { AvisoDeErro, EmailQuebravel, camposDoErro } from '../componentes/comum'
import { mascararTelefoneBr, telefoneAceito } from '../componentes/dadosCondominio'
import { focarPrimeiroErro } from '@/lib/foco'

export default function Conta() {
  const conta = useConta()
  return (
    <>
      <PageHeader titulo="Minha conta" descricao="Seu nome, telefone e a senha de acesso ao painel da equipe." />
      {/* Dois cartões a 24 px, lado a lado a partir de 1280 px. */}
      <div className="grid gap-6 xl:grid-cols-2 xl:items-start">
        <Section titulo="Seus dados">
          {conta.isPending ? (
            <SkeletonTexto linhas={4} rotulo="Carregando seus dados…" />
          ) : conta.isError ? (
            <ErrorState erro={conta.error} aoTentarDeNovo={() => void conta.refetch()} />
          ) : (
            <FormDados conta={conta.data} />
          )}
        </Section>
        <Section titulo="Trocar senha">
          <FormSenha />
        </Section>
      </div>
    </>
  )
}

/** Os campos como o formulário mostra a conta gravada. */
function valoresDe(conta: ContaUsuario) {
  return { nome: conta.nome, telefone: conta.telefone ? formatarTelefone(conta.telefone) : '' }
}

function FormDados({ conta }: { conta: ContaUsuario }) {
  const salvar = useSalvarConta()
  const form = useRef<HTMLFormElement>(null)
  const [nome, setNome] = useState(conta.nome)
  const [telefone, setTelefone] = useState(valoresDe(conta).telefone)
  const [tentou, setTentou] = useState(false)
  // O formulário fica montado depois de salvar (o foco continua no botão). Quando a conta muda por
  // fora (outra aba, o nome no menu), os campos acompanham, se ninguém mexeu neles.
  const [gravada, setGravada] = useState(conta)
  if (conta !== gravada) {
    const antes = valoresDe(gravada)
    setGravada(conta)
    if (nome === antes.nome && telefone === antes.telefone) {
      setNome(valoresDe(conta).nome)
      setTelefone(valoresDe(conta).telefone)
    }
  }
  const servidor = camposDoErro(salvar.error)
  const nomeInvalido = nome.trim().length < 2 || nome.trim().length > 120
  // Só o telefone mudado é validado: o gravado passa como está, como no servidor.
  const telefoneInvalido = Boolean(telefone.trim()) && !telefoneAceito(telefone, conta.telefone)

  const enviar = (evento: FormEvent<HTMLFormElement>) => {
    evento.preventDefault()
    setTentou(true)
    if (nomeInvalido || telefoneInvalido) {
      focarPrimeiroErro(form.current)
      return
    }
    salvar.mutate(
      { nome: nome.trim(), telefone: telefone.trim() || null },
      {
        onSuccess: (salva) => {
          // Os campos passam a mostrar o que foi gravado (sem espaços sobrando, telefone formatado).
          setGravada(salva)
          setNome(valoresDe(salva).nome)
          setTelefone(valoresDe(salva).telefone)
          setTentou(false)
          toast({ titulo: 'Seus dados foram salvos' })
        },
      },
    )
  }

  return (
    <form ref={form} onSubmit={enviar} noValidate className="flex max-w-[32rem] flex-col gap-5">
      <Field rotulo="Nome" erro={tentou && nomeInvalido ? 'Informe seu nome (de 2 a 120 caracteres).' : servidor.nome}>
        <Input value={nome} onChange={(e) => setNome(e.target.value)} autoComplete="name" maxLength={120} />
      </Field>
      <Field
        rotulo="Telefone"
        opcional
        ajuda="Com DDD"
        erro={tentou && telefoneInvalido ? 'Informe o telefone com DDD, por exemplo (79) 98836-1716.' : servidor.telefone}
      >
        <Input
          type="tel"
          inputMode="tel"
          value={telefone}
          onChange={(e) => setTelefone(mascararTelefoneBr(e.target.value))}
          autoComplete="tel"
        />
      </Field>
      <div className="flex flex-col gap-1">
        <p className="text-base font-medium text-foreground">E-mail</p>
        <p className="text-base text-foreground">
          <EmailQuebravel email={conta.email} />
        </p>
        <p className="text-sm text-muted-foreground">É o seu login e não muda por aqui.</p>
      </div>
      <AvisoDeErro erro={salvar.error} camposVisiveis={['nome', 'telefone']} />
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
  const form = useRef<HTMLFormElement>(null)
  const [atual, setAtual] = useState('')
  const [nova, setNova] = useState('')
  const [confirmacao, setConfirmacao] = useState('')
  const [mostrar, setMostrar] = useState(false)
  const [tentou, setTentou] = useState(false)
  const servidor = camposDoErro(trocar.error)

  const erros = {
    atual: tentou && !atual ? 'Informe a senha atual.' : servidor.senhaAtual,
    nova: tentou && nova.length < 8 ? 'A nova senha precisa de pelo menos 8 caracteres.' : servidor.novaSenha,
    confirmacao: tentou && confirmacao !== nova ? 'As duas senhas novas não são iguais.' : undefined,
  }

  const enviar = (evento: FormEvent<HTMLFormElement>) => {
    evento.preventDefault()
    setTentou(true)
    if (!atual || nova.length < 8 || confirmacao !== nova) {
      focarPrimeiroErro(form.current)
      return
    }
    trocar.mutate(
      { senhaAtual: atual, novaSenha: nova },
      {
        onSuccess: () => {
          setAtual('')
          setNova('')
          setConfirmacao('')
          setTentou(false)
          toast({ titulo: 'Senha trocada', descricao: 'Use a nova senha no próximo acesso.' })
        },
      },
    )
  }

  const tipo = mostrar ? 'text' : 'password'
  return (
    <form ref={form} onSubmit={enviar} noValidate className="flex max-w-[32rem] flex-col gap-5">
      <Field rotulo="Senha atual" erro={erros.atual}>
        <Input type={tipo} value={atual} onChange={(e) => setAtual(e.target.value)} autoComplete="current-password" />
      </Field>
      <Field rotulo="Nova senha" ajuda="Pelo menos 8 caracteres." erro={erros.nova}>
        <Input type={tipo} value={nova} onChange={(e) => setNova(e.target.value)} autoComplete="new-password" />
      </Field>
      <Field rotulo="Repita a nova senha" erro={erros.confirmacao}>
        <Input type={tipo} value={confirmacao} onChange={(e) => setConfirmacao(e.target.value)} autoComplete="new-password" />
      </Field>
      <Checkbox rotulo="Mostrar as senhas" checked={mostrar} onChange={(e) => setMostrar(e.target.checked)} />
      <AvisoDeErro erro={trocar.error} titulo="Não foi possível trocar a senha" camposVisiveis={['senhaAtual', 'novaSenha']} />
      <div>
        <Button type="submit" variante="primario" icone={KeyRound} carregando={trocar.isPending}>
          Trocar senha
        </Button>
      </div>
    </form>
  )
}
