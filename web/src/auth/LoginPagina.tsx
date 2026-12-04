import { Eye, EyeOff, LogIn } from 'lucide-react'
import { useEffect, useState, type FormEvent } from 'react'
import { Navigate, useLocation, useNavigate, useSearchParams } from 'react-router'
import { useEntrar, useSessaoQuery } from '@/api/auth'
import { ApiError, mensagemDeErro } from '@/api/http'
import type { Area } from '@/api/tipos'
import { TelaCarregando } from '@/components/TelaInteira'
import { Button } from '@/components/ui/Button'
import { Callout } from '@/components/ui/Callout'
import { Field } from '@/components/ui/Field'
import { Input } from '@/components/ui/Input'
import { useTituloDocumento } from '@/components/ui/PageHeader'
import { TextLink } from '@/components/ui/TextLink'
import { esquecerSessao, lembrarSessao, sessaoProvavel } from '@/lib/armazenamento'
import { cx } from '@/lib/cx'
import { CabecalhoLogin, EMAIL_VALIDO, emailDoEstado, MolduraLogin, RodapeLogin, TEXTOS, useTopoFixo } from './MolduraLogin'
import { destinoAposLogin } from './sessao'

function minutos(segundos: number | null): string | null {
  if (!segundos) return null
  const m = Math.ceil(segundos / 60)
  return m <= 1 ? 'cerca de 1 minuto' : `cerca de ${m} minutos`
}

function mensagemLogin(erro: unknown, area: Area): { titulo: string; texto?: string } {
  if (!(erro instanceof ApiError)) return { titulo: 'Não foi possível entrar', texto: mensagemDeErro(erro) }
  switch (erro.status) {
    case 401:
      return { titulo: erro.erro || 'E-mail ou senha incorretos.', texto: 'Confira os dois campos e tente de novo.' }
    case 403:
      return {
        titulo: erro.erro,
        texto:
          area === 'sindico'
            ? 'Se você é da equipe ODRCon, entre pela área da equipe.'
            : 'Se você é síndico, entre pelo painel do síndico.',
      }
    case 429: {
      // O texto do servidor costuma dizer quanto esperar; o Retry-After só completa quando não diz.
      const espera = /\d/.test(erro.erro) ? null : minutos(erro.tentarDepoisSegundos)
      return { titulo: erro.erro, texto: espera ? `Tente de novo em ${espera}.` : undefined }
    }
    default:
      return { titulo: 'Não foi possível entrar', texto: erro.erro }
  }
}

/** Login de uma área (/sindico/entrar, /odrcon/entrar). Depois do login, volta para ?voltar= ou para o início. */
export function LoginPagina({ area }: { area: Area }) {
  const textos = TEXTOS[area]
  useTituloDocumento(`Entrar · ${textos.nome}`)

  const [parametros] = useSearchParams()
  const voltar = parametros.get('voltar')
  const navegar = useNavigate()
  const sessao = useSessaoQuery()
  const entrar = useEntrar()

  const local = useLocation()
  const [email, setEmail] = useState(() => emailDoEstado(local.state))
  const [senha, setSenha] = useState('')
  const [mostrarSenha, setMostrarSenha] = useState(false)
  const [errosLocais, setErrosLocais] = useState<{ email?: string; senha?: string }>({})
  const posicao = useTopoFixo()

  // Quem provavelmente já entrou nesta área (palpite guardado no navegador) espera a checagem da
  // sessão no esqueleto do painel: o formulário não pisca antes do redirecionamento. Quem não entrou
  // (o caso comum) vê o formulário na hora, sem esperar a rede.
  const [esperarSessao] = useState(() => sessaoProvavel() === area)
  useEffect(() => {
    if (sessao.data === null) esquecerSessao()
  }, [sessao.data])

  if (sessao.data && sessao.data.area === area && !entrar.isPending && !entrar.isSuccess) {
    // O esqueleto continua na tela no quadro em que o redirecionamento ainda não começou; depois
    // o roteador o mantém enquanto a casca e a página da área chegam.
    return (
      <>
        <TelaCarregando />
        <Navigate to={destinoAposLogin(sessao.data, voltar)} replace />
      </>
    )
  }
  if (esperarSessao && sessao.isPending) return <TelaCarregando />

  const enviar = (evento: FormEvent<HTMLFormElement>) => {
    evento.preventDefault()
    posicao.fixar()
    const erros: { email?: string; senha?: string } = {}
    const emailLimpo = email.trim()
    if (!emailLimpo) erros.email = 'Informe seu e-mail.'
    else if (!EMAIL_VALIDO.test(emailLimpo)) erros.email = 'Confira o e-mail: falta algo como nome@exemplo.com.'
    if (!senha) erros.senha = 'Informe sua senha.'
    setErrosLocais(erros)
    if (erros.email || erros.senha) {
      document.getElementById(erros.email ? 'login-email' : 'login-senha')?.focus()
      return
    }
    entrar.mutate(
      { email: emailLimpo, senha, area },
      {
        onSuccess: (nova) => {
          lembrarSessao(nova.area)
          navegar(destinoAposLogin(nova, voltar), { replace: true })
        },
      },
    )
  }

  const erroServidor = entrar.error
  const campos = erroServidor instanceof ApiError ? erroServidor.campos : {}
  const erroGeral = erroServidor && !(erroServidor instanceof ApiError && erroServidor.status === 400 && Object.keys(campos).length)
  const aviso = erroGeral ? mensagemLogin(erroServidor, area) : null

  return (
    <MolduraLogin area={area} posicao={posicao}>
      <CabecalhoLogin titulo="Entrar">Use o e-mail e a senha que você usa no portal da ODRCon.</CabecalhoLogin>

      <form noValidate onSubmit={enviar} className="mt-7 flex flex-col gap-5">
        {aviso && (
          <Callout tom="erro" titulo={aviso.titulo}>
            {aviso.texto}
          </Callout>
        )}

        <Field rotulo="E-mail" id="login-email" erro={errosLocais.email ?? campos.email}>
          <Input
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

        <Field rotulo="Senha" id="login-senha" erro={errosLocais.senha ?? campos.senha}>
          <div className="relative">
            <Input
              type={mostrarSenha ? 'text' : 'password'}
              name="senha"
              autoComplete="current-password"
              value={senha}
              onChange={(e) => setSenha(e.target.value)}
              className="pr-10 pointer-coarse:pr-12"
            />
            <button
              type="button"
              onClick={() => setMostrarSenha((v) => !v)}
              aria-pressed={mostrarSenha}
              aria-label={mostrarSenha ? 'Esconder senha' : 'Mostrar senha'}
              className={cx(
                'absolute top-1/2 right-1 inline-flex size-7 -translate-y-1/2 items-center justify-center rounded-sm text-muted-foreground transition-colors hover:bg-realce hover:text-foreground',
                // No toque o botão cresce para 36 px e o alvo para 44 px (até a borda do campo).
                'pointer-coarse:size-9 pointer-coarse:after:absolute pointer-coarse:after:-inset-1',
              )}
            >
              {mostrarSenha ? <EyeOff className="size-4" aria-hidden /> : <Eye className="size-4" aria-hidden />}
            </button>
          </div>
        </Field>

        <Button type="submit" variante="primario" larguraTotal icone={LogIn} carregando={entrar.isPending} className="mt-1">
          {entrar.isPending ? 'Entrando…' : 'Entrar'}
        </Button>
      </form>

      <RodapeLogin>
        <p>
          Esqueceu a senha?{' '}
          <TextLink to={`/${area}/esqueci-senha`} state={{ email: email.trim() }}>
            Solicitar uma nova senha
          </TextLink>
        </p>
        <p>
          {textos.outra.pergunta} <TextLink to={textos.outra.para}>{textos.outra.rotulo}</TextLink>
        </p>
      </RodapeLogin>
    </MolduraLogin>
  )
}

