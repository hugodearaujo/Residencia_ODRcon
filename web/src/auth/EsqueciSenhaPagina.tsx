// Esqueci a senha (/sindico/esqueci-senha, /odrcon/esqueci-senha): pede o link por e-mail.

import { MailCheck, Send } from 'lucide-react'
import { useEffect, useRef, useState, type FormEvent } from 'react'
import { useLocation } from 'react-router'
import { useEsqueciSenha } from '@/api/auth'
import { ApiError, areaDaUrl, mensagemDeErro } from '@/api/http'
import { Button } from '@/components/ui/Button'
import { Callout } from '@/components/ui/Callout'
import { Field } from '@/components/ui/Field'
import { Input } from '@/components/ui/Input'
import { useTituloDocumento } from '@/components/ui/PageHeader'
import { TextLink } from '@/components/ui/TextLink'
import {
  AjudaWhatsapp,
  CabecalhoLogin,
  EMAIL_VALIDO,
  emailDoEstado,
  MolduraLogin,
  RodapeLogin,
  TEXTOS,
  useTopoFixo,
  VALIDADE_LINK,
} from './MolduraLogin'

export default function EsqueciSenhaPagina() {
  const local = useLocation()
  const area = areaDaUrl(local.pathname)
  const textos = TEXTOS[area]
  useTituloDocumento(`Criar uma senha nova · ${textos.nome}`)

  const pedir = useEsqueciSenha()
  const posicao = useTopoFixo()
  const [email, setEmail] = useState(() => emailDoEstado(local.state))
  const [erroLocal, setErroLocal] = useState<string>()
  const [enviadoPara, setEnviadoPara] = useState<string | null>(null)
  const campo = useRef<HTMLInputElement>(null)
  const titulo = useRef<HTMLHeadingElement>(null)

  // Ao trocar de estado (formulário ↔ "confira seu e-mail"), o foco vai para o título novo:
  // o leitor de tela lê o que mudou, e o teclado continua dali.
  const primeiraVez = useRef(true)
  useEffect(() => {
    if (primeiraVez.current) {
      primeiraVez.current = false
      return
    }
    if (enviadoPara) titulo.current?.focus()
    else campo.current?.focus()
  }, [enviadoPara])

  const enviar = (evento?: FormEvent<HTMLFormElement>) => {
    evento?.preventDefault()
    posicao.fixar()
    const limpo = email.trim()
    const falta = !limpo ? 'Informe seu e-mail.' : !EMAIL_VALIDO.test(limpo) ? 'Confira o e-mail: falta algo como nome@exemplo.com.' : undefined
    setErroLocal(falta)
    if (falta) {
      campo.current?.focus()
      return
    }
    pedir.mutate({ email: limpo, area }, { onSuccess: () => setEnviadoPara(limpo) })
  }

  const erro = pedir.error
  const erroCampo = erro instanceof ApiError ? erro.campo('email') : undefined
  const mensagemWhatsapp =
    area === 'sindico'
      ? 'Olá! Não consigo criar uma senha nova para o painel do síndico da ODRCon.'
      : 'Olá! Não consigo criar uma senha nova para o painel da equipe ODRCon.'

  if (enviadoPara) {
    return (
      <MolduraLogin area={area} posicao={posicao}>
        <div className="flex flex-col items-center gap-4">
          <span className="flex size-12 items-center justify-center rounded-full bg-marca-fundo text-marca" aria-hidden>
            <MailCheck className="size-6" />
          </span>
          <CabecalhoLogin titulo="Confira seu e-mail" tituloRef={titulo}>
            Se <strong className="font-semibold text-foreground wrap-anywhere">{enviadoPara}</strong> for de uma conta do painel,
            chega em alguns minutos um link para criar a senha nova. Ele vale por {VALIDADE_LINK}.
          </CabecalhoLogin>
        </div>

        <div className="mt-7 flex flex-col gap-3 text-base text-muted-foreground">
          <p className="text-center text-pretty">Não chegou? Procure também na caixa de spam ou lixo eletrônico.</p>
          {erro && (
            <Callout tom="erro">
              {mensagemDeErro(erro)}
            </Callout>
          )}
          <Button variante="secundario" larguraTotal icone={Send} carregando={pedir.isPending} onClick={() => enviar()}>
            Enviar de novo
          </Button>
          <Button
            variante="discreto"
            larguraTotal
            onClick={() => {
              pedir.reset()
              setEnviadoPara(null)
            }}
          >
            Usar outro e-mail
          </Button>
        </div>

        <RodapeLogin>
          <p>
            Lembrou a senha?{' '}
            <TextLink to={`/${area}/entrar`} state={{ email: enviadoPara }}>
              Voltar para o login
            </TextLink>
          </p>
          <AjudaWhatsapp pergunta="Não tem mais acesso a esse e-mail?" mensagem={mensagemWhatsapp} />
        </RodapeLogin>
      </MolduraLogin>
    )
  }

  return (
    <MolduraLogin area={area} posicao={posicao}>
      <CabecalhoLogin titulo="Criar uma senha nova">
        Informe o e-mail da sua conta. Vamos mandar um link para você criar a senha nova.
      </CabecalhoLogin>

      <form noValidate onSubmit={enviar} className="mt-7 flex flex-col gap-5">
        {erro && !erroCampo && (
          <Callout tom="erro" titulo="Não foi possível enviar o link">
            {mensagemDeErro(erro)}
          </Callout>
        )}

        <Field rotulo="E-mail" id="esqueci-email" erro={erroLocal ?? erroCampo}>
          <Input
            ref={campo}
            type="email"
            name="email"
            autoComplete="username"
            inputMode="email"
            autoCapitalize="none"
            spellCheck={false}
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            autoFocus
          />
        </Field>

        <Button type="submit" variante="primario" larguraTotal icone={Send} carregando={pedir.isPending} className="mt-1">
          {pedir.isPending ? 'Enviando…' : 'Enviar link'}
        </Button>
      </form>

      <RodapeLogin>
        <p>
          Lembrou a senha?{' '}
          <TextLink to={`/${area}/entrar`} state={{ email: email.trim() }}>
            Voltar para o login
          </TextLink>
        </p>
        <AjudaWhatsapp pergunta="Não tem mais acesso ao e-mail?" mensagem={mensagemWhatsapp} />
      </RodapeLogin>
    </MolduraLogin>
  )
}
