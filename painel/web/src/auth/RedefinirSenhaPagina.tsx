// Criar senha nova pelo link do e-mail (/sindico/redefinir-senha#<token>, /odrcon/redefinir-senha#<token>).
// O token vem no fragmento (#): não vai para o servidor ao abrir a página nem fica nos logs do túnel.
// Logo ao abrir, ele sai da barra de endereço (e do histórico); a tela o guarda na memória.

import { KeyRound, LinkIcon } from 'lucide-react'
import { useEffect, useRef, useState, type FormEvent } from 'react'
import { useLocation, useNavigate } from 'react-router'
import { useConferirLink, useRedefinirSenha } from '@/api/auth'
import { ApiError, areaDaUrl, eApiError, mensagemDeErro } from '@/api/http'
import { Skeleton } from '@/components/ui/Skeleton'
import { Button, ButtonLink } from '@/components/ui/Button'
import { Callout } from '@/components/ui/Callout'
import { Field } from '@/components/ui/Field'
import { Checkbox, Input } from '@/components/ui/Input'
import { useTituloDocumento } from '@/components/ui/PageHeader'
import { TextLink } from '@/components/ui/TextLink'
import { toast } from '@/components/ui/Toast'
import { lembrarSessao } from '@/lib/armazenamento'
import { mostrarFaltas } from '@/areas/sindico/componentes/formulario'
import { CabecalhoLogin, MolduraLogin, RodapeLogin, TEXTOS, useTopoFixo, VALIDADE_LINK } from './MolduraLogin'
import { destinoAposLogin } from './sessao'

const linkVencido = (erro: unknown) => eApiError(erro) && erro.status === 410

export default function RedefinirSenhaPagina() {
  const local = useLocation()
  const navegar = useNavigate()
  const area = areaDaUrl(local.pathname)
  const textos = TEXTOS[area]
  useTituloDocumento(`Criar senha nova · ${textos.nome}`)
  const posicao = useTopoFixo()

  // O token: lido uma vez do fragmento; depois a URL fica sem ele.
  const [token] = useState(() => local.hash.replace(/^#/, '').trim())
  useEffect(() => {
    if (local.hash) navegar({ pathname: local.pathname, search: local.search }, { replace: true })
  }, [local.hash, local.pathname, local.search, navegar])

  const link = useConferirLink(token)
  const redefinir = useRedefinirSenha()

  const [nova, setNova] = useState('')
  const [confirmacao, setConfirmacao] = useState('')
  const [mostrar, setMostrar] = useState(false)
  const [faltas, setFaltas] = useState<{ nova?: string; confirmacao?: string }>({})
  const novaRef = useRef<HTMLInputElement>(null)
  const confirmacaoRef = useRef<HTMLInputElement>(null)
  const tipo = mostrar ? 'text' : 'password'

  const vencido = !token || linkVencido(link.error) || linkVencido(redefinir.error)

  const enviar = (evento: FormEvent<HTMLFormElement>) => {
    evento.preventDefault()
    posicao.fixar()
    const falta = {
      nova: nova.length < 8 ? 'A nova senha precisa ter pelo menos 8 caracteres.' : undefined,
      confirmacao: confirmacao !== nova ? 'As duas senhas não são iguais.' : undefined,
    }
    if (mostrarFaltas(falta, setFaltas, { nova: novaRef, confirmacao: confirmacaoRef })) return
    redefinir.mutate(
      { token, novaSenha: nova },
      {
        onSuccess: (sessao) => {
          if (sessao) {
            lembrarSessao(sessao.area)
            toast({ titulo: 'Senha criada', descricao: 'Use a senha nova também no portal da ODRCon.' })
            navegar(destinoAposLogin(sessao, null), { replace: true })
          } else {
            toast({ titulo: 'Senha criada', descricao: 'Entre com a senha nova.' })
            navegar(`/${area}/entrar`, { replace: true, state: { email: link.data?.email } })
          }
        },
      },
    )
  }

  if (vencido) {
    return (
      <MolduraLogin area={area} posicao={posicao}>
        <div className="flex flex-col items-center gap-4">
          <span className="flex size-12 items-center justify-center rounded-full bg-pendente-fundo text-pendente" aria-hidden>
            <LinkIcon className="size-6" />
          </span>
          <CabecalhoLogin titulo="Este link não vale mais">
            Os links valem por {VALIDADE_LINK} e funcionam uma vez só. Peça outro e use o do e-mail mais recente.
          </CabecalhoLogin>
        </div>
        <ButtonLink to={`/${area}/esqueci-senha`} variante="primario" larguraTotal className="mt-7">
          Pedir outro link
        </ButtonLink>
        <RodapeLogin>
          <p>
            Lembrou a senha? <TextLink to={`/${area}/entrar`}>Voltar para o login</TextLink>
          </p>
        </RodapeLogin>
      </MolduraLogin>
    )
  }

  if (link.isPending) {
    return (
      <MolduraLogin area={area} posicao={posicao}>
        <div role="status" aria-label="Conferindo o link" className="flex flex-col items-center gap-3">
          <Skeleton className="h-8 w-56" />
          <Skeleton className="h-5 w-64" />
          <Skeleton className="mt-6 h-11 w-full" />
          <Skeleton className="h-11 w-full" />
        </div>
      </MolduraLogin>
    )
  }

  if (link.isError) {
    return (
      <MolduraLogin area={area} posicao={posicao}>
        <CabecalhoLogin titulo="Criar senha nova" />
        <Callout tom="erro" titulo="Não foi possível conferir o link" className="mt-7">
          {mensagemDeErro(link.error)}
        </Callout>
        <Button variante="secundario" larguraTotal className="mt-4" onClick={() => void link.refetch()}>
          Tentar de novo
        </Button>
      </MolduraLogin>
    )
  }

  const erro = redefinir.error
  const erroCampo = erro instanceof ApiError ? erro.campo('novaSenha') : undefined

  return (
    <MolduraLogin area={area} posicao={posicao}>
      <CabecalhoLogin titulo="Criar senha nova">
        {/* O e-mail numa linha só dele: quebra só se não couber inteiro (e-mail longo num celular). */}
        <strong className="block font-semibold text-foreground wrap-anywhere">{link.data.email}</strong>
        A senha nova vale também para o portal da ODRCon.
      </CabecalhoLogin>

      <form noValidate onSubmit={enviar} className="mt-7 flex flex-col gap-5">
        {erro && !erroCampo && (
          <Callout tom="erro" titulo="Não foi possível salvar a senha">
            {mensagemDeErro(erro)}
          </Callout>
        )}

        {/* Para o gerenciador de senhas guardar a senha nova na conta certa. */}
        <input type="email" name="email" autoComplete="username" value={link.data.email} readOnly hidden />

        <Field rotulo="Nova senha" ajuda="Pelo menos 8 caracteres." erro={faltas.nova ?? erroCampo}>
          <Input
            ref={novaRef}
            type={tipo}
            name="nova-senha"
            value={nova}
            onChange={(e) => setNova(e.target.value)}
            autoComplete="new-password"
            maxLength={72}
            autoFocus
          />
        </Field>
        <Field rotulo="Repita a nova senha" erro={faltas.confirmacao}>
          <Input
            ref={confirmacaoRef}
            type={tipo}
            name="confirmar-senha"
            value={confirmacao}
            onChange={(e) => setConfirmacao(e.target.value)}
            autoComplete="new-password"
            maxLength={72}
          />
        </Field>
        <Checkbox id="mostrar-senhas" rotulo="Mostrar as senhas" checked={mostrar} onChange={(e) => setMostrar(e.target.checked)} />

        <Button type="submit" variante="primario" larguraTotal icone={KeyRound} carregando={redefinir.isPending} className="mt-1">
          {redefinir.isPending ? 'Salvando…' : 'Salvar e entrar'}
        </Button>
      </form>
    </MolduraLogin>
  )
}
