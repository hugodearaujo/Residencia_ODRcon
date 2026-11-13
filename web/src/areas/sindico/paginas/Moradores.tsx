// Moradores e unidades. Filtros na URL (?busca=&unidade=&aba=unidades); cadastro e edição em linha.
import { Building2, Pencil, Plus, SearchX, UserPlus, Users, X } from 'lucide-react'
import { useEffect, useId, useMemo, useState } from 'react'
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
  RelativeTime,
  Select,
  Skeleton,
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
import { formatarNumero, formatarTelefone, pluralizar } from '@/lib/formato'
import { useFiltrosUrl } from '@/lib/url'
import { AbaUnidades } from '../componentes/AbaUnidades'
import { CLASSE_CARTAO } from '../componentes/CartaoPainel'
import { SimNao } from '../componentes/marcas'
import { PainelCadastro, PainelEdicao } from '../componentes/PainelMorador'
import { acharUnidade } from '../componentes/predio'
import { PlacaUnidade } from '../componentes/Unidades'
import { useCondominioAtual } from '../condominio'

const PADROES = { aba: 'moradores', busca: '', unidade: '' }
const CHAVE_FACHADA = 'sindico:moradores:fachada'

type Painel = { modo: 'novo'; unidade?: string } | { modo: 'editar'; morador: MoradorLinha } | null

function fachadaAbertaInicial(): boolean {
  const salvo = lerArmazenado(CHAVE_FACHADA)
  if (salvo) return salvo === 'aberta'
  return typeof window !== 'undefined' && window.matchMedia('(min-width: 1280px)').matches
}

export default function Moradores() {
  const { cid } = useCondominioAtual()
  const [filtros, mudar] = useFiltrosUrl(PADROES)
  const aba = filtros.aba === 'unidades' ? 'unidades' : 'moradores'
  const [painel, setPainel] = useState<Painel>(null)
  const [adicionandoUnidades, setAdicionandoUnidades] = useState(false)

  // Trocar de condomínio fecha o que estava aberto.
  useEffect(() => {
    setPainel(null)
    setAdicionandoUnidades(false)
  }, [cid])

  return (
    <>
      <PageHeader
        titulo="Moradores"
        descricao="Quem mora em cada unidade e quem já usou a SophIA. A SophIA reconhece o morador pelo WhatsApp cadastrado aqui."
        acoes={
          aba === 'moradores'
            ? painel?.modo !== 'novo' && (
                <Button
                  variante="primario"
                  icone={UserPlus}
                  onClick={() => setPainel({ modo: 'novo', unidade: filtros.unidade || undefined })}
                >
                  Cadastrar morador
                </Button>
              )
            : !adicionandoUnidades && (
                <Button variante="primario" icone={Plus} onClick={() => setAdicionandoUnidades(true)}>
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
            mudar={mudar}
            painel={painel}
            setPainel={setPainel}
          />
        </TabsContent>
        <TabsContent value="unidades">
          <AbaUnidades cid={cid} adicionando={adicionandoUnidades} setAdicionando={setAdicionandoUnidades} />
        </TabsContent>
      </Tabs>
    </>
  )
}

function AbaMoradores({
  cid,
  busca,
  unidade,
  mudar,
  painel,
  setPainel,
}: {
  cid: string
  busca: string
  unidade: string
  mudar: (m: Partial<typeof PADROES>) => void
  painel: Painel
  setPainel: (p: Painel) => void
}) {
  const consulta = useMoradores(cid, { busca: busca || undefined, unidade: unidade || undefined })
  const unidades = useUnidades(cid)
  const predio = usePredio(cid)
  const [texto, setTexto] = useState(busca)
  const [fachadaAberta, setFachadaAberta] = useState(fachadaAbertaInicial)
  const idEscolhida = useId()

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
  const temUnidades = (predio.data?.totais.unidades ?? 0) > 0

  const colunas: Coluna<MoradorLinha>[] = [
    {
      id: 'nome',
      cabecalho: 'Nome',
      principal: true,
      celula: (m) => <span className="font-medium text-tinta">{m.nome}</span>,
    },
    {
      id: 'unidades',
      cabecalho: 'Unidades',
      celula: (m) => (
        <span className="inline-flex flex-wrap justify-end gap-1.5 lg:justify-start">
          {m.unidades.map((u) => (
            <PlacaUnidade key={u} nome={u} tamanho="sm" />
          ))}
        </span>
      ),
    },
    {
      id: 'telefone',
      cabecalho: 'WhatsApp',
      celula: (m) =>
        m.telefone ? (
          <Telefone numero={formatarTelefone(m.telefone)} />
        ) : (
          <span className="text-tinta-2">Sem telefone</span>
        ),
    },
    { id: 'sophia', cabecalho: 'Usou a SophIA', celula: (m) => <SimNao valor={m.usouSophia} /> },
    {
      id: 'ultimo',
      cabecalho: 'Último diálogo',
      celula: (m) =>
        m.ultimoDialogoEm ? <RelativeTime em={m.ultimoDialogoEm} /> : <span className="text-tinta-2">Nenhum</span>,
    },
    { id: 'portal', cabecalho: 'Entra no portal', celula: (m) => <SimNao valor={m.temLogin} /> },
    {
      id: 'acoes',
      cabecalho: <span className="sr-only">Ações</span>,
      rotuloMobile: '',
      alinhar: 'direita',
      celula: (m) => (
        <Button
          tamanho="sm"
          variante="discreto"
          icone={Pencil}
          aria-label={`Editar ${m.nome}`}
          onClick={() => setPainel({ modo: 'editar', morador: m })}
        >
          Editar
        </Button>
      ),
    },
  ]

  return (
    <div className="flex flex-col gap-4 md:gap-6">
      {painel?.modo === 'novo' && (
        <PainelCadastro cid={cid} unidadeInicial={painel.unidade} aoFechar={() => setPainel(null)} />
      )}
      {painel?.modo === 'editar' && (
        <PainelEdicao key={painel.morador.userId} cid={cid} morador={painel.morador} aoFechar={() => setPainel(null)} />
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
        <Card id="fachada-moradores" className={CLASSE_CARTAO}>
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
              aoCadastrar={(u) => setPainel({ modo: 'novo', unidade: u })}
              aoLimpar={() => mudar({ unidade: '' })}
            />
          </CardContent>
        </Card>
      )}
      {fachadaAberta && predio.isPending && (
        <Card className={CLASSE_CARTAO}>
          <CardContent>
            <Skeleton className="h-48 w-full max-w-xl" />
          </CardContent>
        </Card>
      )}

      {consulta.isError && !consulta.data ? (
        <ErrorState erro={consulta.error} aoTentarDeNovo={() => void consulta.refetch()} />
      ) : (
        <div className="flex flex-col gap-3">
          <p aria-live="polite" className="min-h-5 text-sm text-tinta-2">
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
              linhas={moradores}
              chave={(m) => m.userId}
              legenda="Moradores do condomínio"
              carregando={consulta.isPending}
              destacar={(m) => m.userId === editandoId}
              vazio={
                !filtrando ? (
                  <EmptyState
                    icone={Users}
                    titulo="Nenhum morador cadastrado"
                    descricao="Cadastre cada morador com o WhatsApp: com o telefone cadastrado, ele já pode conversar com a SophIA."
                    acao={
                      <Button variante="primario" icone={UserPlus} onClick={() => setPainel({ modo: 'novo' })}>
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
                        <Button variante="primario" icone={UserPlus} onClick={() => setPainel({ modo: 'novo', unidade })}>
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
        </div>
      )}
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
  aoCadastrar,
  aoLimpar,
}: {
  /** Para a fachada apontar a unidade escolhida para este painel (aria-controls). */
  id?: string
  cid: string
  predio: Predio
  unidade: string
  aoCadastrar: (unidade: string) => void
  aoLimpar: () => void
}) {
  const u = acharUnidade(predio, unidade)
  const semMorador = predio.totais.unidades - predio.totais.comMorador
  return (
    <div id={id} aria-live="polite" className="flex flex-col gap-3 border-t pt-6 lg:border-t-0 lg:border-l lg:pt-0 lg:pl-8">
      {!u ? (
        <>
          <h2 className="text-lg font-semibold text-tinta">Escolha uma unidade</h2>
          <p className="text-base text-tinta-2">
            Escolha uma janela para ver só os moradores dela. Janela acesa: unidade com morador cadastrado; apagada:
            ninguém cadastrado ainda.
          </p>
          {semMorador > 0 && (
            <p className="text-base text-tinta">
              <strong className="font-semibold">{pluralizar(semMorador, 'unidade', 'unidades')}</strong> sem morador
              cadastrado.
            </p>
          )}
        </>
      ) : (
        <>
          <div className="flex flex-wrap items-center gap-3">
            <PlacaUnidade nome={u.nome} tamanho="lg" />
            {!u.ativa && <Badge>Desativada</Badge>}
          </div>
          <ul className="flex flex-col gap-1.5 text-base text-tinta">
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
              <Button tamanho="sm" variante="primario" icone={UserPlus} onClick={() => aoCadastrar(u.nome)}>
                Cadastrar morador na {u.nome}
              </Button>
            )}
            <Button tamanho="sm" icone={X} onClick={aoLimpar}>
              Ver todas as unidades
            </Button>
          </div>
        </>
      )}
    </div>
  )
}
