import { Eye, EyeOff, LogIn } from 'lucide-react'
import { useEffect, useState, type FormEvent } from 'react'
import { Navigate, useNavigate, useSearchParams } from 'react-router'
import { useConfigPublica, useEntrar, useSessaoQuery } from '@/api/auth'
import { ApiError, mensagemDeErro } from '@/api/http'
import type { Area } from '@/api/tipos'
import { Marca } from '@/components/Marca'
import { Card, CardContent } from '@/components/shadcn/card'
import { MarcaNoClaro, RodapeVersao, TelaCarregando } from '@/components/TelaInteira'
import { Button } from '@/components/ui/Button'
import { Callout } from '@/components/ui/Callout'
import { Field } from '@/components/ui/Field'
import { Input } from '@/components/ui/Input'
import { useTituloDocumento } from '@/components/ui/PageHeader'
import { TextLink } from '@/components/ui/TextLink'
import { ArteLogin } from '@/components/viz/ArteLogin'
import { esquecerSessao, lembrarSessao, sessaoProvavel } from '@/lib/armazenamento'
import { cx } from '@/lib/cx'
import { linkWhatsapp } from '@/lib/formato'
import { destinoAposLogin } from './sessao'

const TEXTOS: Record<Area, { nome: string; frase: string; outra: { pergunta: string; rotulo: string; para: string } }> = {
  sindico: {
    nome: 'Painel do síndico',
    frase: 'Veja o que está com você e acompanhe as mediações do seu condomínio, sem expor a conversa entre vizinhos.',
    outra: { pergunta: 'É da equipe ODRCon?', rotulo: 'Entrar na área da equipe', para: '/odrcon/entrar' },
  },
  odrcon: {
    nome: 'Equipe ODRCon',
    frase: 'Acompanhe a carteira de condomínios, o resultado das mediações e os chamados dos síndicos.',
    outra: { pergunta: 'É síndico?', rotulo: 'Entrar no painel do síndico', para: '/sindico/entrar' },
  },
}

const EMAIL_VALIDO = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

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

/**
 * A placa azul do cartão (a partir de 768 px): a marca, o nome da área, a frase e a arte do prédio
 * (síndico) ou da rua de prédios (ODRCon) apoiada no pé do cartão. É o banner da página.
 */
function PlacaDoLogin({ area }: { area: Area }) {
  const textos = TEXTOS[area]
  return (
    <header className="sobre-placa relative hidden min-h-[34rem] flex-col overflow-hidden md:flex">
      <div className="flex flex-col gap-10 px-8 pt-8 lg:px-10 lg:pt-10">
        <Marca />
        <div>
          <p className="text-2xl font-semibold tracking-[-0.01em] text-balance text-gravado lg:text-3xl">{textos.nome}</p>
          <p className="mt-2 max-w-[46ch] text-base text-pretty text-gravado-2">{textos.frase}</p>
        </div>
      </div>
      <ArteLogin area={area} chao className="mt-auto h-72 shrink-0 px-8 pt-4 pb-8 lg:px-10" />
    </header>
  )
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
  const config = useConfigPublica()

  const [email, setEmail] = useState('')
  const [senha, setSenha] = useState('')
  const [mostrarSenha, setMostrarSenha] = useState(false)
  const [errosLocais, setErrosLocais] = useState<{ email?: string; senha?: string }>({})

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
  const mensagemWhatsapp =
    area === 'sindico' ? 'Olá! Esqueci minha senha do painel do síndico da ODRCon.' : 'Olá! Esqueci minha senha do painel da equipe ODRCon.'

  return (
    <div className="flex min-h-svh flex-col items-center justify-center px-4 py-8 sm:p-6 md:p-10">
      <div className="flex w-full max-w-sm flex-col gap-6 md:max-w-4xl">
        {/* No celular a placa sai do cartão: fica a marca, acima dele (e ela é o banner) */}
        <header className="md:hidden">
          <MarcaNoClaro subtitulo={textos.nome} />
        </header>

        <Card className="gap-0 p-0">
          <CardContent className="grid gap-0 p-0 md:grid-cols-2">
            <PlacaDoLogin area={area} />

            <main className="flex flex-col justify-center p-6 sm:p-8 lg:p-10">
              <div className="flex flex-col gap-1.5 text-center">
                <h1 className="text-2xl font-semibold tracking-[-0.01em] text-foreground">Entrar</h1>
                <p className="text-base text-balance text-muted-foreground">
                  Use o e-mail e a senha que você usa no portal da ODRCon.
                </p>
              </div>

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
                        'absolute top-1/2 right-1 inline-flex size-7 -translate-y-1/2 items-center justify-center rounded-sm text-muted-foreground transition-colors hover:bg-foreground/5 hover:text-foreground',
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

              <div className="mt-7 flex flex-col gap-2.5 border-t pt-6 text-center text-base text-muted-foreground">
                <p>
                  Esqueceu a senha?{' '}
                  <TextLink href={linkWhatsapp(config.suporteWhatsapp, mensagemWhatsapp)}>
                    Fale com a ODRCon no WhatsApp
                  </TextLink>{' '}
                  <span className="whitespace-nowrap tabular-nums">{config.suporteWhatsappExibicao}</span>
                </p>
                <p>
                  {textos.outra.pergunta} <TextLink to={textos.outra.para}>{textos.outra.rotulo}</TextLink>
                </p>
              </div>
            </main>
          </CardContent>
        </Card>

        <footer>
          <RodapeVersao className="text-center" />
        </footer>
      </div>
    </div>
  )
}
