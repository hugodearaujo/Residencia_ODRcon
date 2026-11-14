// Moradores e unidades. Filtros na URL (?busca=&unidade=&pagina=&aba=unidades); cadastro e edição em linha.
import { Building2, Pencil, Plus, SearchX, UserPlus, Users, X } from 'lucide-react'
import { useEffect, useId, useMemo, useRef, useState, type ReactNode } from 'react'
import { useMoradores, usePredio, useUnidades } from '@/api/sindico'
import type { MoradorLinha, Predio } from '@/api/tipos'
import { Card, CardContent } from '@/components/shadcn/card'
import {
  Badge,
  Button,
  EmptyState,
  ErrorState,
  Field,
  Input,
  PageHeader,
  Pagination,
  RelativeTime,
  Select,
  Skeleton,
  SO_EM_BLOCOS,
  SO_NA_TABELA,
  Table,
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
  TextLink,
  type Coluna,
} from '@/components/ui'
import { Fachada } from '@/components/viz/Fachada'
import { gravarArmazenado, lerArmazenado } from '@/lib/armazenamento'
import { cx } from '@/lib/cx'
import { useFormularioNoLugar } from '@/lib/foco'
import { formatarNumero, formatarTelefone, pluralizar } from '@/lib/formato'
import { useFiltrosUrl } from '@/lib/url'
import { AbaUnidades } from '../componentes/AbaUnidades'
import { SimNao } from '../componentes/marcas'
import { PainelCadastro, PainelEdicao } from '../componentes/PainelMorador'
import { acharUnidade } from '../componentes/predio'
import { PlacaUnidade } from '../componentes/Unidades'
import { rolagemSuave } from '../componentes/visaoGeral'
import { useCondominioAtual } from '../condominio'

const PADROES = { aba: 'moradores', busca: '', unidade: '', pagina: '1' }
const CHAVE_FACHADA = 'sindico:moradores:fachada'
/** Moradores por página, como os Diálogos. */
const POR_PAGINA = 20

type Painel = { modo: 'novo'; unidade?: string } | { modo: 'editar'; morador: MoradorLinha }

/**
 * Quem abriu o painel (o foco volta para ele ao cancelar): o botão do cabeçalho, o do vazio, o do
 * vazio filtrado, o da unidade escolhida na fachada ou o "Editar" de uma linha (no computador ou
 * no celular, que são botões diferentes).
 */
type OrigemPainel = 'cabecalho' | 'vazio' | 'vazio-unidade' | 'fachada' | `editar:${string}` | `editar-celular:${string}`

type FormularioNoLugar<C extends string> = ReturnType<typeof useFormularioNoLugar<C>>

function fachadaAbertaInicial(): boolean {
  const salvo = lerArmazenado(CHAVE_FACHADA)
  if (salvo) return salvo === 'aberta'
  return typeof window !== 'undefined' && window.matchMedia('(min-width: 1280px)').matches
}

export default function Moradores() {
  const { cid } = useCondominioAtual()
  const [filtros, mudar] = useFiltrosUrl(PADROES)
  const aba = filtros.aba === 'unidades' ? 'unidades' : 'moradores'
  // Cadastro, edição e novas unidades abrem no lugar: cancelar devolve o foco a quem abriu (o botão
  // do cabeçalho, o do vazio, o "Editar" da linha); salvar, ao botão do cabeçalho.
  const formMorador = useFormularioNoLugar<OrigemPainel>('cabecalho')
  const formUnidades = useFormularioNoLugar<'cabecalho' | 'vazio'>('cabecalho')
  const [painel, setPainel] = useState<Painel>({ modo: 'novo' })
  const painelAberto = formMorador.aberto ? painel : null
  const abrirPainel = (p: Painel, origem: OrigemPainel) => {
    setPainel(p)
    formMorador.abrir(origem)
  }
  const descartarMorador = formMorador.descartar
  const descartarUnidades = formUnidades.descartar

  // Trocar de condomínio fecha o que estava aberto (sem mexer no foco).
  useEffect(() => {
    descartarMorador()
    descartarUnidades()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cid])

  return (
    <>
      <PageHeader
        titulo="Moradores"
        descricao="Quem mora em cada unidade e quem já usou a SophIA. A SophIA reconhece o morador pelo WhatsApp cadastrado aqui."
        acoes={
          aba === 'moradores'
            ? painelAberto?.modo !== 'novo' && (
                <Button
                  ref={formMorador.refBotao('cabecalho')}
                  variante="primario"
                  icone={UserPlus}
                  onClick={() => abrirPainel({ modo: 'novo', unidade: filtros.unidade || undefined }, 'cabecalho')}
                >
                  Cadastrar morador
                </Button>
              )
            : !formUnidades.aberto && (
                <Button
                  ref={formUnidades.refBotao('cabecalho')}
                  variante="primario"
                  icone={Plus}
                  onClick={() => formUnidades.abrir('cabecalho')}
                >
                  Adicionar unidades
                </Button>
              )
        }
      />
      <Tabs value={aba} onValueChange={(v) => mudar({ aba: v })}>
        <TabsList aria-label="Moradores e unidades">
          <TabsTrigger value="moradores">
            <Users className="size-[1.125rem]" aria-hidden />
            Moradores
          </TabsTrigger>
          <TabsTrigger value="unidades">
            <Building2 className="size-[1.125rem]" aria-hidden />
            Unidades
          </TabsTrigger>
        </TabsList>
        <TabsContent value="moradores">
          <AbaMoradores
            cid={cid}
            busca={filtros.busca}
            unidade={filtros.unidade}
            pagina={filtros.pagina}
            mudar={mudar}
            painel={painelAberto}
            abrirPainel={abrirPainel}
            form={formMorador}
          />
        </TabsContent>
        <TabsContent value="unidades">
          <AbaUnidades cid={cid} form={formUnidades} />
        </TabsContent>
      </Tabs>
    </>
  )
}

function AbaMoradores({
  cid,
  busca,
  unidade,
  pagina,
  mudar,
  painel,
  abrirPainel,
  form,
}: {
  cid: string
  busca: string
  unidade: string
  pagina: string
  mudar: (m: Partial<typeof PADROES>) => void
  painel: Painel | null
  abrirPainel: (p: Painel, origem: OrigemPainel) => void
  form: FormularioNoLugar<OrigemPainel>
}) {
  const consulta = useMoradores(cid, { busca: busca || undefined, unidade: unidade || undefined })
  const unidades = useUnidades(cid)
  const predio = usePredio(cid)
  const [texto, setTexto] = useState(busca)
  const [fachadaAberta, setFachadaAberta] = useState(fachadaAbertaInicial)
  const idEscolhida = useId()
  const topoDaLista = useRef<HTMLParagraphElement>(null)

  // A busca vai para a URL 300 ms depois da última tecla; a URL (voltar, limpar) manda no campo.
  useEffect(() => {
    if (busca !== texto.trim()) setTexto(busca)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [busca])
  useEffect(() => {
    const t = window.setTimeout(() => {
      if (texto.trim() !== busca) mudar({ busca: texto.trim() })
    }, 300)
    return () => window.clearTimeout(t)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [texto])

  const alternarFachada = () => {
    const proxima = !fachadaAberta
    setFachadaAberta(proxima)
    gravarArmazenado(CHAVE_FACHADA, proxima ? 'aberta' : 'fechada')
  }

  const opcoesUnidade = useMemo(() => {
    const nomes = (unidades.data ?? []).map((u) => u.nome)
    if (unidade && !nomes.includes(unidade)) nomes.push(unidade)
    return nomes.sort((a, b) => a.localeCompare(b, 'pt-BR', { numeric: true }))
  }, [unidades.data, unidade])

  const moradores = consulta.data ?? []
  const filtrando = Boolean(busca || unidade)
  const editandoId = painel?.modo === 'editar' ? painel.morador.userId : null
  const atualizando = consulta.isPlaceholderData && consulta.isFetching
  // Enquanto o prédio carrega, conta-se que há unidades: o botão da fachada já nasce no lugar.
  const temUnidades = predio.isPending || (predio.data?.totais.unidades ?? 0) > 0

  // Página da URL, sem passar da última (a lista pode ter encolhido com um filtro ou uma remoção).
  const totalPaginas = Math.max(1, Math.ceil(moradores.length / POR_PAGINA))
  const paginaAtual = Math.min(Math.max(1, Math.trunc(Number(pagina)) || 1), totalPaginas)
  const daPagina = moradores.slice((paginaAtual - 1) * POR_PAGINA, paginaAtual * POR_PAGINA)
  const irParaPagina = (p: number) => {
    mudar({ pagina: String(p) })
    topoDaLista.current?.scrollIntoView({ block: 'start', behavior: rolagemSuave() })
  }

  // Com a fachada aberta, a lista espera o prédio: ela fica embaixo da fachada, e o prédio que chega
  // depois da lista a empurraria para baixo.
  const mostrarLista = !fachadaAberta || !predio.isPending

  const editar = (m: MoradorLinha, origem: OrigemPainel) => abrirPainel({ modo: 'editar', morador: m }, origem)

  const colunas: Coluna<MoradorLinha>[] = [
    {
      id: 'nome',
      cabecalho: 'Nome',
      principal: true,
      // Em blocos (tabela sem espaço: celular, barra aberta num tablet, letra grande), o morador
      // inteiro em três linhas (nome e "Editar"; unidades, WhatsApp e portal; SophIA); as outras
      // colunas são do modo tabela.
      celula: (m) => (
        <>
          <span className={cx('font-medium text-foreground', SO_NA_TABELA)}>{m.nome}</span>
          <MoradorNoCelular
            morador={m}
            refEditar={form.refBotao(`editar-celular:${m.userId}`)}
            aoEditar={() => editar(m, `editar-celular:${m.userId}`)}
          />
        </>
      ),
    },
    {
      id: 'unidades',
      cabecalho: 'Unidades',
      ocultarNoMobile: true,
      celula: (m) => (
        <span className="inline-flex flex-wrap gap-1.5">
          {m.unidades.map((u) => (
            <PlacaUnidade key={u} nome={u} tamanho="sm" />
          ))}
        </span>
      ),
    },
    {
      id: 'telefone',
      cabecalho: 'WhatsApp',
      ocultarNoMobile: true,
      celula: (m) =>
        m.telefone ? (
          <Telefone numero={formatarTelefone(m.telefone)} />
        ) : (
          <span className="text-muted-foreground">Sem telefone</span>
        ),
    },
    { id: 'sophia', cabecalho: 'Usou a SophIA', ocultarNoMobile: true, celula: (m) => <SimNao valor={m.usouSophia} /> },
    {
      id: 'ultimo',
      cabecalho: 'Último diálogo',
      ocultarNoMobile: true,
      celula: (m) =>
        m.ultimoDialogoEm ? <RelativeTime em={m.ultimoDialogoEm} /> : <span className="text-muted-foreground">Nenhum</span>,
    },
    { id: 'portal', cabecalho: 'Entra no portal', ocultarNoMobile: true, celula: (m) => <SimNao valor={m.temLogin} /> },
    {
      id: 'acoes',
      cabecalho: <span className="sr-only">Ações</span>,
      rotuloMobile: '',
      alinhar: 'direita',
      ocultarNoMobile: true,
      celula: (m) => (
        <Button
          ref={form.refBotao(`editar:${m.userId}`)}
          tamanho="sm"
          variante="discreto"
          icone={Pencil}
          aria-label={`Editar ${m.nome}`}
          onClick={() => editar(m, `editar:${m.userId}`)}
        >
          Editar
        </Button>
      ),
    },
  ]

  return (
    <div className="flex flex-col gap-4 md:gap-6">
      {painel?.modo === 'novo' && <PainelCadastro cid={cid} unidadeInicial={painel.unidade} aoFechar={form.fechar} />}
      {painel?.modo === 'editar' && (
        <PainelEdicao
          key={painel.morador.userId}
          cid={cid}
          morador={painel.morador}
          aoFechar={form.fechar}
          aoSalvar={form.salvou}
        />
      )}

      <div role="search" aria-label="Filtrar moradores" className="flex flex-wrap items-end gap-3">
        <Field rotulo="Buscar" className="w-full sm:w-80">
          <Input
            type="search"
            value={texto}
            onChange={(e) => setTexto(e.target.value)}
            placeholder="Nome, unidade ou telefone"
            autoComplete="off"
          />
        </Field>
        <Field rotulo="Unidade" className="w-36">
          <Select value={unidade} onChange={(e) => mudar({ unidade: e.target.value })}>
            <option value="">Todas</option>
            {opcoesUnidade.map((n) => (
              <option key={n} value={n}>
                {n}
              </option>
            ))}
          </Select>
        </Field>
        {temUnidades && (
          <Button icone={Building2} aria-expanded={fachadaAberta} aria-controls="fachada-moradores" onClick={alternarFachada}>
            {fachadaAberta ? 'Esconder a fachada' : 'Escolher na fachada'}
          </Button>
        )}
        {filtrando && (
          <Button
            variante="discreto"
            icone={X}
            onClick={() => {
              setTexto('')
              mudar({ busca: '', unidade: '' })
            }}
          >
            Limpar filtros
          </Button>
        )}
      </div>

      {/* A fachada é uma visualização: quem a põe num cartão é a página. A unidade escolhida fica ao
          lado, separada por um fio (embaixo, no celular). */}
      {fachadaAberta && temUnidades && predio.data && (
        <Card id="fachada-moradores">
          <CardContent className="grid grid-cols-[minmax(0,1fr)] gap-6 lg:grid-cols-[minmax(0,1fr)_19rem] lg:items-start lg:gap-8">
            <Fachada
              predio={predio.data}
              compacta
              unidadeSelecionada={unidade || undefined}
              idPainelUnidade={idEscolhida}
              aoSelecionarUnidade={(u) => mudar({ unidade: u.nome === unidade ? '' : u.nome })}
            />
            <UnidadeEscolhida
              id={idEscolhida}
              cid={cid}
              predio={predio.data}
              unidade={unidade}
              refCadastrar={form.refBotao('fachada')}
              aoCadastrar={(u) => abrirPainel({ modo: 'novo', unidade: u }, 'fachada')}
              aoLimpar={() => mudar({ unidade: '' })}
            />
          </CardContent>
        </Card>
      )}
      {fachadaAberta && predio.isPending && (
        <Card role="status">
          <span className="sr-only">Carregando a fachada…</span>
          <CardContent aria-hidden className="grid grid-cols-[minmax(0,1fr)] gap-6 lg:grid-cols-[minmax(0,1fr)_19rem] lg:gap-8">
            <Skeleton className="h-64 w-full max-w-xl justify-self-center" />
            <div className="flex flex-col gap-3 border-t pt-6 lg:border-t-0 lg:border-l lg:pt-0 lg:pl-8">
              <Skeleton className="h-6 w-48" />
              <Skeleton className="h-4 w-full" />
              <Skeleton className="h-4 w-2/3" />
            </div>
          </CardContent>
        </Card>
      )}

      {!mostrarLista ? null : consulta.isError && !consulta.data ? (
        <ErrorState erro={consulta.error} aoTentarDeNovo={() => void consulta.refetch()} />
      ) : (
        <div className="flex flex-col gap-3">
          <p ref={topoDaLista} aria-live="polite" className="min-h-5 scroll-mt-20 text-sm text-muted-foreground">
            {consulta.data &&
              moradores.length > 0 &&
              `${pluralizar(moradores.length, 'morador', 'moradores')}${unidade ? ` na unidade ${unidade}` : ''}${
                busca ? ` com “${busca}”` : ''
              }.`}
          </p>
          <div
            aria-busy={atualizando || undefined}
            className={cx('transition-opacity duration-150', atualizando && 'opacity-60')}
          >
            <Table
              colunas={colunas}
              linhas={daPagina}
              chave={(m) => m.userId}
              legenda="Moradores do condomínio"
              larguraMinima={51}
              carregando={consulta.isPending}
              destacar={(m) => m.userId === editandoId}
              vazio={
                !filtrando ? (
                  <EmptyState
                    icone={Users}
                    titulo="Nenhum morador cadastrado"
                    descricao="Cadastre cada morador com o WhatsApp: com o telefone cadastrado, ele já pode conversar com a SophIA."
                    acao={
                      <Button
                        ref={form.refBotao('vazio')}
                        variante="primario"
                        icone={UserPlus}
                        onClick={() => abrirPainel({ modo: 'novo' }, 'vazio')}
                      >
                        Cadastrar morador
                      </Button>
                    }
                  />
                ) : unidade && !busca ? (
                  <EmptyState
                    icone={Users}
                    titulo={`Ninguém cadastrado na unidade ${unidade}`}
                    descricao="Cadastre quem mora nela para que possa conversar com a SophIA pelo WhatsApp."
                    acao={
                      <>
                        <Button
                          ref={form.refBotao('vazio-unidade')}
                          variante="primario"
                          icone={UserPlus}
                          onClick={() => abrirPainel({ modo: 'novo', unidade }, 'vazio-unidade')}
                        >
                          Cadastrar morador na {unidade}
                        </Button>
                        <Button icone={X} onClick={() => mudar({ unidade: '' })}>
                          Ver todas as unidades
                        </Button>
                      </>
                    }
                  />
                ) : (
                  <EmptyState
                    icone={SearchX}
                    titulo="Nenhum morador encontrado"
                    descricao={`Ninguém com “${busca}”${unidade ? ` na unidade ${unidade}` : ''}. Confira a grafia ou busque pelo telefone.`}
                    acao={
                      <Button
                        icone={X}
                        onClick={() => {
                          setTexto('')
                          mudar({ busca: '', unidade: '' })
                        }}
                      >
                        Limpar filtros
                      </Button>
                    }
                  />
                )
              }
            />
          </div>
          {consulta.data && (
            <Pagination
              pagina={paginaAtual}
              tamanho={POR_PAGINA}
              total={moradores.length}
              aoMudar={irParaPagina}
              className="pt-1"
            />
          )}
        </div>
      )}
    </div>
  )
}

/**
 * O morador em bloco, sem perder nada da tabela, em três linhas: nome e "Editar"; unidades,
 * WhatsApp e se entra no portal; se usou a SophIA (e quando foi o último diálogo). Some no modo
 * tabela, onde as colunas dizem o mesmo.
 */
function MoradorNoCelular({
  morador: m,
  refEditar,
  aoEditar,
}: {
  morador: MoradorLinha
  refEditar: (el: HTMLElement | null) => void
  aoEditar: () => void
}) {
  return (
    <div className={cx('flex min-w-0 flex-1 flex-col gap-1.5 text-base font-normal', SO_EM_BLOCOS)}>
      {/* Sem lugar para os dois (letra grande numa tela estreita), "Editar" desce para baixo do nome. */}
      <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
        <span className="min-w-0 flex-[1_1_10rem] text-lg font-semibold wrap-break-word text-foreground">{m.nome}</span>
        <Button
          ref={refEditar}
          tamanho="sm"
          variante="discreto"
          icone={Pencil}
          aria-label={`Editar ${m.nome}`}
          onClick={aoEditar}
          className="-mr-2 ml-auto shrink-0"
        >
          Editar
        </Button>
      </div>
      {/* Onde mora e por onde fala: unidades, WhatsApp e o portal. Sem lugar, o portal desce inteiro
          (com o ponto que o separa) para a linha de baixo, e só quebra se nem lá couber. */}
      <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-foreground">
        {m.unidades.map((u) => (
          <PlacaUnidade key={u} nome={u} tamanho="sm" />
        ))}
        {m.telefone ? (
          <span>
            <span className="sr-only">WhatsApp </span>
            <Telefone numero={formatarTelefone(m.telefone)} />
          </span>
        ) : (
          <span className="text-muted-foreground">Sem telefone</span>
        )}
        <span className={cx(!m.temLogin && 'text-muted-foreground')}>
          <span aria-hidden className="mr-2 text-muted-foreground">
            ·
          </span>
          {m.temLogin ? 'Entra no portal' : 'Sem acesso ao portal'}
        </span>
      </p>
      <p className="text-sm">
        <SimNao
          valor={m.usouSophia}
          sim={
            <>
              Usou a SophIA
              {m.ultimoDialogoEm && (
                <>
                  , último diálogo <RelativeTime em={m.ultimoDialogoEm} />
                </>
              )}
            </>
          }
          nao="Não usou a SophIA"
        />
      </p>
    </div>
  )
}

/** "(79) 99999-0000" que só quebra no espaço depois do DDD, nunca no meio do número. */
function Telefone({ numero }: { numero: string }) {
  const espaco = numero.indexOf(' ')
  if (espaco < 0) return <span className="whitespace-nowrap">{numero}</span>
  return (
    <span>
      <span className="whitespace-nowrap">{numero.slice(0, espaco)}</span>{' '}
      <span className="whitespace-nowrap">{numero.slice(espaco + 1)}</span>
    </span>
  )
}

function UnidadeEscolhida({
  id,
  cid,
  predio,
  unidade,
  refCadastrar,
  aoCadastrar,
  aoLimpar,
}: {
  /** Para a fachada apontar a unidade escolhida para este painel (aria-controls). */
  id?: string
  cid: string
  predio: Predio
  unidade: string
  /** O botão "Cadastrar morador na …" recebe o foco de volta quando o cadastro é cancelado. */
  refCadastrar: (el: HTMLElement | null) => void
  aoCadastrar: (unidade: string) => void
  aoLimpar: () => void
}) {
  const u = acharUnidade(predio, unidade)
  const semMorador = predio.totais.unidades - predio.totais.comMorador
  let conteudo: ReactNode
  if (!u) {
    conteudo = (
      <>
        <h2 className="text-lg font-semibold text-foreground">Escolha uma unidade</h2>
        <p className="text-base text-muted-foreground">
          Escolha uma janela para ver só os moradores dela. Janela acesa: unidade com morador cadastrado; apagada:
          ninguém cadastrado ainda.
        </p>
        {semMorador > 0 && (
          <p className="text-base text-foreground">
            <strong className="font-semibold">{pluralizar(semMorador, 'unidade', 'unidades')}</strong> sem morador
            cadastrado.
          </p>
        )}
      </>
    )
  } else {
    conteudo = (
      <>
        <div className="flex flex-wrap items-center gap-3">
          <PlacaUnidade nome={u.nome} tamanho="lg" />
          {!u.ativa && <Badge>Desativada</Badge>}
        </div>
        <ul className="flex flex-col gap-1.5 text-base text-foreground">
          <li>
            {u.moradores === 0
              ? 'Nenhum morador cadastrado'
              : `${pluralizar(u.moradores, 'morador', 'moradores')}, ${formatarNumero(u.comWhatsapp)} com WhatsApp`}
          </li>
          {u.dialogosAtivos > 0 && (
            <li>
              <TextLink to={`/sindico/${cid}/dialogos?unidade=${encodeURIComponent(u.nome)}`}>
                {pluralizar(u.dialogosAtivos, 'diálogo em andamento', 'diálogos em andamento')}
              </TextLink>
            </li>
          )}
          {u.comVoce && (
            <li>
              <TextLink to={`/sindico/${cid}/com-voce`}>Caso esperando você</TextLink>
            </li>
          )}
        </ul>
        <div className="flex flex-wrap gap-2 pt-1">
          {u.ativa && (
            <Button ref={refCadastrar} tamanho="sm" variante="primario" icone={UserPlus} onClick={() => aoCadastrar(u.nome)}>
              Cadastrar morador na {u.nome}
            </Button>
          )}
          <Button tamanho="sm" icone={X} onClick={aoLimpar}>
            Ver todas as unidades
          </Button>
        </div>
      </>
    )
  }
  return (
    <div id={id} aria-live="polite" className="flex flex-col gap-3 border-t pt-6 lg:border-t-0 lg:border-l lg:pt-0 lg:pl-8">
      {conteudo}
    </div>
  )
}
