import { Building2, UserPlus, UserRound } from 'lucide-react'
import { useRef, useState, type FormEvent } from 'react'
import { useSearchParams } from 'react-router'
import { useCondominios, useCriarSindico } from '@/api/odrcon'
import type { SindicoCriado } from '@/api/tipos'
import { Card, CardContent } from '@/components/shadcn/card'
import { Button, ButtonLink, Callout, DentroDeCartao, Field, Input, PageHeader, Select } from '@/components/ui'
import { AvisoDeErro, CLASSE_CARTAO, EmailQuebravel, camposDoErro } from '../componentes/comum'
import { emailValido, mascararTelefoneBr, telefoneValido } from '../componentes/dadosCondominio'
import { focarPrimeiroErro } from '@/lib/foco'
import { PainelSenha, mensagemDeAcesso } from '../componentes/PainelSenha'

interface FormSindico {
  nome: string
  email: string
  telefone: string
  condominioId: string
}

type ErrosSindico = Partial<Record<keyof FormSindico, string>>

function validar(f: FormSindico): ErrosSindico {
  const erros: ErrosSindico = {}
  const nome = f.nome.trim()
  if (nome.length < 2 || nome.length > 120) erros.nome = 'Informe o nome (de 2 a 120 caracteres).'
  if (!emailValido(f.email)) erros.email = 'Informe um e-mail válido.'
  if (f.telefone.trim() && !telefoneValido(f.telefone)) erros.telefone = 'Informe o telefone com DDD, por exemplo (79) 98836-1716.'
  if (!f.condominioId) erros.condominioId = 'Escolha o condomínio.'
  return erros
}

export default function SindicoNovo() {
  const [params] = useSearchParams()
  const vindoDe = params.get('condominioId') ?? ''
  const vazio: FormSindico = { nome: '', email: '', telefone: '', condominioId: vindoDe }
  const [criado, setCriado] = useState<{ resultado: SindicoCriado; condominioId: string } | null>(null)
  const [formKey, setFormKey] = useState(0)

  if (criado) {
    return (
      <Resultado
        resultado={criado.resultado}
        condominioId={criado.condominioId}
        aoCadastrarOutro={() => {
          setCriado(null)
          setFormKey((k) => k + 1)
        }}
      />
    )
  }

  return (
    <Formulario
      key={formKey}
      inicial={vazio}
      voltar={vindoDe ? { para: `/odrcon/condominios/${vindoDe}`, rotulo: 'Condomínio' } : { para: '/odrcon/sindicos', rotulo: 'Síndicos' }}
      aoCriar={(resultado, condominioId) => {
        setCriado({ resultado, condominioId })
        window.scrollTo({ top: 0 })
      }}
    />
  )
}

function Formulario({
  inicial,
  voltar,
  aoCriar,
}: {
  inicial: FormSindico
  voltar: { para: string; rotulo: string }
  aoCriar: (resultado: SindicoCriado, condominioId: string) => void
}) {
  const condominios = useCondominios()
  const criar = useCriarSindico()
  const form = useRef<HTMLFormElement>(null)
  const [valor, setValor] = useState<FormSindico>(inicial)
  const [tentou, setTentou] = useState(false)
  const [errosServidor, setErrosServidor] = useState<Record<string, string>>({})
  const erros: ErrosSindico = { ...errosServidor, ...(tentou ? validar(valor) : {}) }
  const condominio = condominios.data?.find((c) => c.id === valor.condominioId)
  const voltarRotulo = voltar.rotulo === 'Condomínio' && condominio ? condominio.nome : voltar.rotulo

  const mudar = (campo: keyof FormSindico, texto: string) => {
    setErrosServidor((atual) => Object.fromEntries(Object.entries(atual).filter(([c]) => c !== campo)))
    setValor((v) => ({ ...v, [campo]: texto }))
  }

  const enviar = (evento: FormEvent<HTMLFormElement>) => {
    evento.preventDefault()
    setTentou(true)
    if (Object.keys(validar(valor)).length > 0) {
      focarPrimeiroErro(form.current)
      return
    }
    criar.mutate(
      { nome: valor.nome.trim(), email: valor.email.trim(), telefone: valor.telefone.trim(), condominioId: valor.condominioId },
      {
        onSuccess: (resultado) => aoCriar(resultado, valor.condominioId),
        onError: (erro) => {
          setErrosServidor(camposDoErro(erro))
          focarPrimeiroErro(form.current)
        },
      },
    )
  }

  return (
    <>
      <PageHeader
        titulo="Novo síndico"
        descricao="Cria o acesso ao painel do síndico e vincula a um condomínio. Se o e-mail já tiver conta no portal da ODRCon, só o acesso é acrescentado."
        voltar={{ para: voltar.para, rotulo: voltarRotulo }}
      />
      {/* Os campos num cartão (um grupo só: o título é o da página); os botões no chão, embaixo. */}
      <form ref={form} onSubmit={enviar} noValidate className="flex max-w-[36rem] flex-col gap-6">
        <Card className={CLASSE_CARTAO}>
          <CardContent className="flex min-w-0 flex-col gap-5">
            <DentroDeCartao>
              <Field rotulo="Nome" erro={erros.nome}>
                <Input value={valor.nome} onChange={(e) => mudar('nome', e.target.value)} autoComplete="name" maxLength={120} />
              </Field>
              <Field rotulo="E-mail" ajuda="É o login dele no painel." erro={erros.email}>
                <Input
                  type="email"
                  value={valor.email}
                  onChange={(e) => mudar('email', e.target.value)}
                  autoComplete="email"
                  spellCheck={false}
                />
              </Field>
              <Field rotulo="Telefone" opcional ajuda="WhatsApp com DDD, para a ODRCon falar com ele." erro={erros.telefone}>
                <Input
                  type="tel"
                  inputMode="tel"
                  value={valor.telefone}
                  onChange={(e) => mudar('telefone', mascararTelefoneBr(e.target.value))}
                  autoComplete="tel"
                />
              </Field>
              <Field
                rotulo="Condomínio"
                erro={erros.condominioId ?? (condominios.isError ? 'Não foi possível carregar os condomínios.' : undefined)}
              >
                <Select
                  value={valor.condominioId}
                  onChange={(e) => mudar('condominioId', e.target.value)}
                  disabled={condominios.isPending}
                >
                  <option value="">{condominios.isPending ? 'Carregando condomínios…' : 'Escolha o condomínio'}</option>
                  {[...(condominios.data ?? [])]
                    .sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'))
                    .map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.nome}
                        {c.demo ? ' (demonstração)' : ''}
                      </option>
                    ))}
                </Select>
              </Field>
              {condominio && condominio.sindicos.length > 0 && (
                <p className="-mt-2 text-sm text-muted-foreground">
                  Hoje {condominio.sindicos.length === 1 ? 'o síndico é' : 'os síndicos são'}{' '}
                  {condominio.sindicos.map((s) => s.nome).join(', ')}. Quem você cadastrar passa a ser o principal; os atuais
                  continuam com acesso.
                </p>
              )}
            </DentroDeCartao>
          </CardContent>
        </Card>
        <div className="flex flex-col gap-4">
          <AvisoDeErro erro={criar.error} titulo="Não foi possível cadastrar" camposVisiveis={['nome', 'email', 'telefone', 'condominioId']} />
          <div className="flex flex-wrap items-center gap-3">
            <Button type="submit" variante="primario" icone={UserPlus} carregando={criar.isPending}>
              Cadastrar síndico
            </Button>
            <ButtonLink to={voltar.para} variante="discreto">
              Cancelar
            </ButtonLink>
          </div>
        </div>
      </form>
    </>
  )
}

function Resultado({
  resultado,
  condominioId,
  aoCadastrarOutro,
}: {
  resultado: SindicoCriado
  condominioId: string
  aoCadastrarOutro: () => void
}) {
  const { sindico, senhaTemporaria } = resultado
  const condominio = sindico.condominios.find((c) => c.id === condominioId)
  const nomeCondominio = condominio?.nome ?? 'o condomínio'

  return (
    <>
      <PageHeader
        titulo={senhaTemporaria ? 'Síndico cadastrado' : 'Acesso acrescentado'}
        descricao={`${sindico.nome} agora acompanha ${nomeCondominio} no painel.`}
        voltar={{ para: '/odrcon/sindicos', rotulo: 'Síndicos' }}
      />
      <div className="flex max-w-[44rem] flex-col gap-6">
        {senhaTemporaria ? (
          <PainelSenha
            senha={senhaTemporaria}
            mensagem={mensagemDeAcesso({ nome: sindico.nome, email: sindico.email, senha: senhaTemporaria })}
          >
            Login de <strong className="font-semibold">{sindico.nome}</strong>: <EmailQuebravel email={sindico.email} />
          </PainelSenha>
        ) : (
          <Callout tom="info" titulo="Este e-mail já tinha conta no portal da ODRCon">
            O acesso de síndico a {nomeCondominio} foi acrescentado à conta de {sindico.email}. A senha continua a mesma
            de antes; se ele não lembrar, gere uma nova na página do síndico.
          </Callout>
        )}
        <div className="flex flex-wrap items-center gap-3">
          <ButtonLink to={`/odrcon/sindicos/${sindico.userId}`} variante="primario" icone={UserRound}>
            Ver o síndico
          </ButtonLink>
          <ButtonLink to={`/odrcon/condominios/${condominioId}`} icone={Building2}>
            Voltar ao condomínio
          </ButtonLink>
          <Button variante="discreto" icone={UserPlus} onClick={aoCadastrarOutro}>
            Cadastrar outro síndico
          </Button>
        </div>
      </div>
    </>
  )
}
