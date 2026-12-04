import { ArrowLeft, KeyRound, Link2, Save, Unlink, UserRoundX } from 'lucide-react'
import { useMemo, useRef, useState, type FormEvent } from 'react'
import { Link, useParams } from 'react-router'
import { cn } from 'cn'
import { mensagemDeErro } from '@/api/http'
import {
  useCondominios,
  useDesvincularSindico,
  useEditarSindico,
  useGerarSenhaSindico,
  useSindico,
  useVincularSindico,
} from '@/api/odrcon'
import type { CondominioResumo, SindicoLinha } from '@/api/tipos'
import {
  Button,
  ButtonLink,
  Callout,
  ConfirmDialog,
  DescriptionList,
  EmptyState,
  ErrorState,
  Field,
  Input,
  PageHeader,
  RelativeTime,
  Section,
  Select,
  Skeleton,
  toast,
} from '@/components/ui'
import { formatarData, formatarNumero, formatarTelefone } from '@/lib/formato'
import {
  AvisoDeErro,
  CLASSE_LINHA_LISTA,
  CLASSE_LISTA,
  CartaoEsqueleto,
  EmailQuebravel,
  Junto,
  NomeCondominio,
  camposDoErro,
  textoLocal,
} from '../componentes/comum'
import { mascararTelefoneBr, telefoneAceito } from '../componentes/dadosCondominio'
import { focarPrimeiroErro } from '@/lib/foco'
import { PainelSenha, mensagemDeAcesso } from '../componentes/PainelSenha'

export default function SindicoDetalhe() {
  const { userId = '' } = useParams()
  const consulta = useSindico(userId)
  const voltar = { para: '/odrcon/sindicos', rotulo: 'Síndicos' }

  if (consulta.isPending) {
    return (
      <div role="status">
        <span className="sr-only">Carregando o síndico…</span>
        <div className="mb-6 flex flex-col gap-3 border-b pb-5 lg:mb-8">
          <Skeleton className="h-4 w-24" />
          <Skeleton className="h-9 w-80 max-w-full" />
          <Skeleton className="h-4 w-64 max-w-full" />
        </div>
        <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_minmax(18rem,24rem)]">
          <CartaoEsqueleto classeConteudo="h-32" />
          <CartaoEsqueleto classeConteudo="h-32" />
        </div>
      </div>
    )
  }

  if (consulta.isError) {
    return (
      <>
        <PageHeader titulo="Síndico" voltar={voltar} />
        <ErrorState erro={consulta.error} aoTentarDeNovo={() => void consulta.refetch()} />
      </>
    )
  }

  const sindico = consulta.data
  if (!sindico) {
    return (
      <EmptyState
        icone={UserRoundX}
        titulo="Síndico não encontrado"
        descricao="Ele pode ter perdido o papel de síndico ou o endereço está incompleto."
        acao={
          <ButtonLink to="/odrcon/sindicos" icone={ArrowLeft}>
            Voltar para Síndicos
          </ButtonLink>
        }
      />
    )
  }

  return (
    <>
      <PageHeader
        titulo={sindico.nome}
        // O e-mail quebra depois do @ quando não cabe (celular estreito, letra grande).
        descricao={
          <>
            <EmailQuebravel email={sindico.email} />
            {sindico.telefone && (
              <>
                {' · '}
                <Junto>{formatarTelefone(sindico.telefone)}</Junto>
              </>
            )}
          </>
        }
        voltar={voltar}
      />
      {/* Cartões a 24 px: condomínios e dados à esquerda; situação e senha na coluna da direita
          a partir de 1280 px (antes disso, tudo numa coluna, na mesma ordem). */}
      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_minmax(18rem,24rem)] xl:items-start">
        <div className="flex min-w-0 flex-col gap-6">
          <SecaoCondominios sindico={sindico} />
          {/* A chave é só o síndico: salvar não remonta o formulário (o foco fica no botão). */}
          <SecaoDados key={sindico.userId} sindico={sindico} />
        </div>
        <div className="flex min-w-0 flex-col gap-6">
          <SecaoSituacao sindico={sindico} />
          <SecaoAcesso sindico={sindico} />
        </div>
      </div>
    </>
  )
}

function SecaoSituacao({ sindico: s }: { sindico: SindicoLinha }) {
  return (
    <Section titulo="Situação">
      <DescriptionList
        variante="pontilhada"
        itens={[
          {
            termo: 'Último acesso',
            valor: s.ultimoAcesso ? <RelativeTime em={s.ultimoAcesso} /> : <span className="text-pendente">nunca</span>,
          },
          { termo: 'Casos esperando por ele', valor: formatarNumero(s.pendentes) },
          ...(s.pendentes > 0 && s.pendenteMaisAntigoDesde
            ? [{ termo: 'O mais antigo', valor: <RelativeTime em={s.pendenteMaisAntigoDesde} /> }]
            : []),
          { termo: 'Chamados abertos', valor: formatarNumero(s.chamadosAbertos) },
          { termo: 'Cadastrado em', valor: formatarData(s.criadoEm) },
        ]}
      />
      {!s.ultimoAcesso && (
        <p className="mt-3 text-sm text-muted-foreground">
          Ele ainda não entrou no painel. Se perdeu a senha, gere uma nova abaixo e envie de novo.
        </p>
      )}
    </Section>
  )
}

function SecaoCondominios({ sindico }: { sindico: SindicoLinha }) {
  const todos = useCondominios()
  const vincular = useVincularSindico()
  const desvincular = useDesvincularSindico()
  const [removendo, setRemovendo] = useState<CondominioResumo | null>(null)
  const [escolhido, setEscolhido] = useState('')
  const [erro, setErro] = useState<string | null>(null)
  const cidades = useMemo(() => new Map((todos.data ?? []).map((c) => [c.id, textoLocal(c.cidade, c.uf)])), [todos.data])
  const opcoes = useMemo(
    () =>
      (todos.data ?? [])
        .filter((c) => !sindico.condominios.some((v) => v.id === c.id))
        .sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR')),
    [todos.data, sindico.condominios],
  )

  const enviar = (evento: FormEvent) => {
    evento.preventDefault()
    if (!escolhido) {
      setErro('Escolha o condomínio.')
      return
    }
    const condominio = opcoes.find((c) => c.id === escolhido)
    vincular.mutate(
      { condominioId: escolhido, userId: sindico.userId },
      {
        onSuccess: () => {
          toast({ titulo: 'Condomínio vinculado', descricao: condominio ? `${sindico.nome} agora acompanha ${condominio.nome}.` : undefined })
          setEscolhido('')
          setErro(null)
        },
        onError: (e) => setErro(mensagemDeErro(e)),
      },
    )
  }

  const confirmarDesvinculo = () => {
    if (!removendo) return
    desvincular.mutate(
      { condominioId: removendo.id, userId: sindico.userId },
      {
        onSuccess: () => {
          toast({ titulo: 'Condomínio desvinculado', descricao: `${sindico.nome} não acessa mais ${removendo.nome}.` })
          setRemovendo(null)
        },
        onError: (e) => toast({ titulo: 'Não foi possível desvincular', descricao: mensagemDeErro(e), tom: 'erro' }),
      },
    )
  }

  return (
    <Section titulo="Condomínios" descricao="Onde ele entra como síndico.">
      {sindico.condominios.length === 0 ? (
        <Callout tom="aviso" titulo="Sem condomínio vinculado">
          Sem condomínio, ele não consegue entrar no painel do síndico. Vincule abaixo.
        </Callout>
      ) : (
        <ul className={CLASSE_LISTA}>
          {sindico.condominios.map((c) => (
            <li
              key={c.id}
              className={cn(
                'flex flex-col gap-2 py-3.5 sm:flex-row sm:items-center sm:justify-between sm:gap-6',
                CLASSE_LINHA_LISTA,
              )}
            >
              <div className="min-w-0">
                {/* No toque, alvo de 44 px de altura. */}
                <Link
                  to={`/odrcon/condominios/${c.id}`}
                  className="max-w-full font-semibold text-foreground decoration-primary/50 underline-offset-4 hover:underline pointer-coarse:inline-flex pointer-coarse:min-h-11 pointer-coarse:items-center"
                >
                  <NomeCondominio nome={c.nome} demo={c.demo} compacta="celular" />
                </Link>
                {textoLocal(c.cidade, c.uf) && <p className="text-sm text-muted-foreground">{textoLocal(c.cidade, c.uf)}</p>}
              </div>
              <Button
                tamanho="sm"
                variante="discreto"
                icone={Unlink}
                onClick={() => setRemovendo(c)}
                aria-label={`Desvincular de ${c.nome}`}
                className="self-start sm:self-center"
              >
                Desvincular
              </Button>
            </li>
          ))}
        </ul>
      )}

      {(todos.isPending || opcoes.length > 0) && (
        <form
          onSubmit={enviar}
          noValidate
          // Depois da lista, um fio de ponta a ponta fecha as linhas e separa o "vincular".
          className={
            sindico.condominios.length > 0 ? '-mx-(--card-spacing) border-t px-(--card-spacing) pt-5' : 'mt-5'
          }
        >
          <Field
            className="max-w-[36rem]"
            rotulo="Vincular a outro condomínio"
            ajuda="Ele passa a ser o síndico principal de lá; quem já estava continua com acesso."
            erro={erro ?? (todos.isError ? 'Não foi possível carregar os condomínios.' : undefined)}
          >
            <div className="flex flex-col gap-2 sm:flex-row">
              <Select
                value={escolhido}
                onChange={(e) => {
                  setEscolhido(e.target.value)
                  setErro(null)
                }}
                disabled={todos.isPending}
                className="min-w-0 flex-1"
              >
                <option value="">{todos.isPending ? 'Carregando condomínios…' : 'Escolha o condomínio'}</option>
                {opcoes.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.nome}
                    {cidades.get(c.id) ? ` · ${cidades.get(c.id)}` : ''}
                  </option>
                ))}
              </Select>
              <Button type="submit" icone={Link2} carregando={vincular.isPending}>
                Vincular
              </Button>
            </div>
          </Field>
        </form>
      )}

      <ConfirmDialog
        aberto={removendo !== null}
        aoMudar={(aberto) => !aberto && setRemovendo(null)}
        titulo="Desvincular deste condomínio?"
        descricao={
          removendo
            ? `${sindico.nome} deixa de ver ${removendo.nome} no painel. A conta dele continua${
                sindico.condominios.length > 1 ? ', com os outros condomínios' : ', mas sem condomínio ele não entra no painel do síndico'
              }.`
            : undefined
        }
        confirmar="Desvincular"
        perigo
        carregando={desvincular.isPending}
        aoConfirmar={confirmarDesvinculo}
      />
    </Section>
  )
}

/** Os campos como o formulário mostra o síndico gravado. */
function valoresDe(sindico: SindicoLinha) {
  return { nome: sindico.nome, telefone: sindico.telefone ? formatarTelefone(sindico.telefone) : '' }
}

function SecaoDados({ sindico }: { sindico: SindicoLinha }) {
  const editar = useEditarSindico()
  const form = useRef<HTMLFormElement>(null)
  const [nome, setNome] = useState(sindico.nome)
  const [telefone, setTelefone] = useState(valoresDe(sindico).telefone)
  const [tentou, setTentou] = useState(false)
  // Quando a lista volta do servidor com o síndico mudado (depois de salvar, ou por fora), os
  // campos acompanham, se ninguém mexeu neles desde a última versão gravada.
  const [gravado, setGravado] = useState(valoresDe(sindico))
  const atual = valoresDe(sindico)
  if (atual.nome !== gravado.nome || atual.telefone !== gravado.telefone) {
    setGravado(atual)
    if (nome === gravado.nome && telefone === gravado.telefone) {
      setNome(atual.nome)
      setTelefone(atual.telefone)
    }
  }
  const servidor = camposDoErro(editar.error)
  const erroNome = tentou && (nome.trim().length < 2 || nome.trim().length > 120) ? 'Informe o nome (de 2 a 120 caracteres).' : servidor.nome
  // Só o telefone mudado é validado: o gravado passa como está (demonstração usa DDD 00).
  const telefoneOk = !telefone.trim() || telefoneAceito(telefone, sindico.telefone)
  const erroTelefone = tentou && !telefoneOk ? 'Informe o telefone com DDD, por exemplo (79) 98836-1716.' : servidor.telefone
  const mudou = nome.trim() !== sindico.nome || telefone.trim() !== (sindico.telefone ? formatarTelefone(sindico.telefone) : '')

  const enviar = (evento: FormEvent<HTMLFormElement>) => {
    evento.preventDefault()
    if (!mudou) return
    setTentou(true)
    const nomeOk = nome.trim().length >= 2 && nome.trim().length <= 120
    if (!nomeOk || !telefoneOk) {
      focarPrimeiroErro(form.current)
      return
    }
    editar.mutate(
      { userId: sindico.userId, nome: nome.trim(), telefone: telefone.trim() },
      {
        onSuccess: (salvo) => {
          // Os campos passam a mostrar o que foi gravado (sem espaços sobrando, telefone formatado).
          setGravado(valoresDe(salvo))
          setNome(valoresDe(salvo).nome)
          setTelefone(valoresDe(salvo).telefone)
          setTentou(false)
          toast({ titulo: 'Dados do síndico salvos' })
        },
      },
    )
  }

  return (
    <Section titulo="Dados de contato">
      <form ref={form} onSubmit={enviar} noValidate className="flex max-w-[36rem] flex-col gap-5">
        <Field rotulo="Nome" erro={erroNome}>
          <Input value={nome} onChange={(e) => setNome(e.target.value)} autoComplete="name" maxLength={120} />
        </Field>
        <Field rotulo="Telefone" opcional ajuda="WhatsApp com DDD" erro={erroTelefone}>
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
            <EmailQuebravel email={sindico.email} />
          </p>
          <p className="text-sm text-muted-foreground">É o login do portal da ODRCon e não muda por aqui.</p>
        </div>
        <AvisoDeErro erro={editar.error} camposVisiveis={['nome', 'telefone']} />
        <div>
          {/* Sem mudança o botão fica apagado, mas continua focável (aria-disabled, e não disabled): logo
              depois de salvar o foco está nele, e um botão desabilitado jogaria o foco para a página. */}
          <Button
            type="submit"
            icone={Save}
            carregando={editar.isPending}
            aria-disabled={(!mudou && !editar.isPending) || undefined}
            className="aria-disabled:not-aria-busy:cursor-not-allowed aria-disabled:not-aria-busy:opacity-50"
          >
            Salvar alterações
          </Button>
        </div>
      </form>
    </Section>
  )
}

function SecaoAcesso({ sindico }: { sindico: SindicoLinha }) {
  const gerar = useGerarSenhaSindico()
  const [confirmando, setConfirmando] = useState(false)
  const [senha, setSenha] = useState<string | null>(null)

  const confirmar = () =>
    gerar.mutate(sindico.userId, {
      onSuccess: (r) => {
        setSenha(r.senhaTemporaria)
        setConfirmando(false)
      },
      onError: () => setConfirmando(false),
    })

  return (
    <Section titulo="Senha de acesso">
      <div className="flex flex-col gap-4">
        {senha ? (
          <PainelSenha
            senha={senha}
            titulo="Nova senha temporária"
            mensagem={mensagemDeAcesso({ nome: sindico.nome, email: sindico.email, senha })}
          >
            A senha anterior de {sindico.nome} já não funciona.
          </PainelSenha>
        ) : (
          <>
            <p className="text-base text-muted-foreground">
              Se ele esqueceu a senha ou nunca recebeu, gere uma senha temporária nova. A atual deixa de funcionar.
            </p>
            <div>
              <Button icone={KeyRound} onClick={() => setConfirmando(true)}>
                Gerar nova senha
              </Button>
            </div>
          </>
        )}
        {gerar.isError && <Callout tom="erro" titulo="Não foi possível gerar a senha">{mensagemDeErro(gerar.error)}</Callout>}
        <p className="text-sm text-muted-foreground">
          Ele entra pela página de login do síndico com o e-mail <EmailQuebravel email={sindico.email} />.
        </p>
      </div>
      <ConfirmDialog
        aberto={confirmando}
        aoMudar={setConfirmando}
        titulo="Gerar uma senha nova?"
        descricao={`A senha atual de ${sindico.nome} deixa de funcionar na hora. A nova aparece aqui uma única vez, para você enviar a ele.`}
        confirmar="Gerar nova senha"
        perigo
        carregando={gerar.isPending}
        aoConfirmar={confirmar}
      />
    </Section>
  )
}
