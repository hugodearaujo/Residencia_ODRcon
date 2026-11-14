import { ArrowLeft, ArrowRight, Building2, LifeBuoy, Pencil, UserPlus } from 'lucide-react'
import { useLocation, useParams } from 'react-router'
import { eApiError } from '@/api/http'
import { useChamadosOdrcon, useCondominioPainel, usePredioOdrcon } from '@/api/odrcon'
import type { CondominioLinha, CondominioPainel, PontoSerie } from '@/api/tipos'
import {
  ButtonLink,
  Callout,
  DescriptionList,
  EmptyState,
  ErrorState,
  PageHeader,
  RelativeTime,
  Section,
  Skeleton,
  SkeletonTexto,
  TextLink,
  type ItemDescricao,
} from '@/components/ui'
import { BarrasCategoria, Fachada, Indicador, SerieMensal } from '@/components/viz'
import { formatarDataExtensa, formatarNumero, formatarPercentual, pluralizar } from '@/lib/formato'
import { ESTADOS, ROTULO_ESTADO, TOM_ESTADO, rotuloCategoriaCritico } from '@/lib/rotulos'
import { useVisual } from '@/lib/visual'
import { SeletorVisual } from '@/shell/SeletorVisual'
import { amostraAcordo90d, textoAcordo90d } from '../componentes/amostra'
import { MotivosAtencao } from '../componentes/atencao'
import {
  CartaoEsqueleto,
  CartaoVisual,
  GradeIndicadores,
  NomeCondominio,
  textoLocal,
} from '../componentes/comum'
import { ListaChamados } from '../componentes/ListaChamados'
import { RegrasDoCondominio } from '../componentes/RegrasDoCondominio'
import { SindicosDoCondominio } from '../componentes/SindicosDoCondominio'
import { UnidadesDoCondominio } from '../componentes/UnidadesDoCondominio'
import type { EstadoCondominioNovo } from './CondominioNovo'

const SECOES = [
  { id: 'mediacoes', rotulo: 'Mediações' },
  { id: 'sindicos', rotulo: 'Síndicos' },
  { id: 'chamados', rotulo: 'Chamados' },
  { id: 'regras', rotulo: 'Regras' },
  { id: 'unidades', rotulo: 'Unidades' },
]

export default function CondominioDetalhe() {
  const { id = '' } = useParams()
  const { state, search } = useLocation()
  const novo = (state as Partial<EstadoCondominioNovo> | null)?.novo === true
  const visual = useVisual()
  const painel = useCondominioPainel(id)
  const voltar = { para: '/odrcon/condominios', rotulo: 'Condomínios' }

  if (painel.isPending) return <Carregando />

  if (painel.isError) {
    if (eApiError(painel.error) && painel.error.status === 404) {
      return (
        <EmptyState
          icone={Building2}
          titulo="Condomínio não encontrado"
          descricao="Ele pode ter sido removido ou o endereço está incompleto."
          acao={
            <ButtonLink to="/odrcon/condominios" icone={ArrowLeft}>
              Voltar para Condomínios
            </ButtonLink>
          }
        />
      )
    }
    return (
      <>
        <PageHeader titulo="Condomínio" voltar={voltar} />
        <ErrorState erro={painel.error} aoTentarDeNovo={() => void painel.refetch()} />
      </>
    )
  }

  const dados = painel.data
  const { linha } = dados
  const local = textoLocal(linha.cidade, linha.uf)

  return (
    <>
      <PageHeader
        titulo={<NomeCondominio nome={linha.nome} demo={linha.demo} />}
        tituloDocumento={linha.nome}
        descricao={[local, `na carteira desde ${formatarDataExtensa(linha.desde)}`].filter(Boolean).join(' · ')}
        voltar={voltar}
        acoes={
          // Entre 1024 e 1280 px as duas ações ficam uma sobre a outra, à direita: o nome do condomínio,
          // que costuma ser longo, fica com a largura.
          <div className="flex flex-wrap items-center gap-x-5 gap-y-3 lg:max-xl:flex-col lg:max-xl:items-end">
            <SeletorVisual area="odrcon" />
            <ButtonLink to={`/odrcon/condominios/${id}/editar`} icone={Pencil}>
              Editar dados
            </ButtonLink>
          </div>
        }
      >
        {linha.motivosAtencao.length > 0 && <MotivosAtencao motivos={linha.motivosAtencao} />}
      </PageHeader>

      {(novo || linha.sindicos.length === 0) && (
        <Callout
          tom={novo ? 'sucesso' : 'aviso'}
          titulo={novo ? 'Condomínio cadastrado. Agora cadastre o síndico' : 'Este condomínio ainda não tem síndico'}
          acao={
            <ButtonLink
              to={`/odrcon/sindicos/novo?condominioId=${id}`}
              variante="primario"
              tamanho="sm"
              icone={UserPlus}
            >
              Cadastrar síndico
            </ButtonLink>
          }
          className="mb-6"
        >
          Com o acesso, o síndico acompanha as mediações da SophIA e fala com a ODRCon pelo painel. Se ele já tem conta
          no portal, vincule em{' '}
          {/* reloadDocument: o navegador segue a âncora sozinho (só muda o fragmento, sem recarregar)
              e o Tab continua a partir da seção Síndicos. */}
          <TextLink to={{ search, hash: 'sindicos' }} reloadDocument>
            Síndicos
          </TextLink>
          .
        </Callout>
      )}

      <nav aria-label="Nesta página" className="-mt-1 mb-5 flex flex-wrap items-center gap-x-5 gap-y-1 text-base">
        {SECOES.map((s) => (
          <a
            key={s.id}
            href={`#${s.id}`}
            className="inline-flex min-h-8 items-center font-medium text-primary decoration-primary/40 underline-offset-4 hover:underline pointer-coarse:min-h-11"
          >
            {s.rotulo}
          </a>
        ))}
      </nav>

      {/* Cartões a 24 px uns dos outros: o topo (fachada ou indicadores), as mediações em dois por
          linha e, embaixo, síndicos, chamados, regras e unidades na largura toda. */}
      <div className="flex flex-col gap-6">
        {visual === 'predio' ? <TopoPredio id={id} linha={linha} serie={dados.serie} /> : <TopoPadrao dados={dados} />}

        <div id="mediacoes" className="grid scroll-mt-24 gap-6 xl:grid-cols-2">
          <Section titulo="Diálogos por mês" descricao="Abertos e encerrados nos últimos 8 meses.">
            <SerieMensal serie={dados.serie} titulo={`Diálogos por mês em ${linha.nome}`} />
          </Section>
          <Section titulo="Situação dos diálogos" descricao="Todos os diálogos desde a entrada na carteira.">
            <BarrasCategoria
              titulo={`Diálogos por situação em ${linha.nome}`}
              itens={ESTADOS.map((e) => ({ chave: e, rotulo: ROTULO_ESTADO[e], valor: dados.estados[e] ?? 0, tom: TOM_ESTADO[e] }))}
              ordenar={false}
              mostrarPercentual
              unidade={['diálogo', 'diálogos']}
              vazio="Nenhum diálogo ainda."
            />
          </Section>
          <Section titulo="Adesão dos moradores" descricao="Quem já pode usar a SophIA pelo WhatsApp.">
            <DescriptionList variante="pontilhada" itens={itensAdesao(dados)} />
          </Section>
          <Section
            titulo="Casos críticos"
            descricao="Encerrados pela SophIA por segurança, desde a entrada na carteira. Só a categoria e a contagem; o relato não aparece."
          >
            {dados.criticos.total === 0 ? (
              <p className="text-base text-muted-foreground">Nenhum caso crítico.</p>
            ) : (
              <DescriptionList
                variante="pontilhada"
                itens={[
                  ...[...dados.criticos.porCategoria]
                    .sort((a, b) => b.total - a.total)
                    .map((c) => ({ id: c.categoria, termo: rotuloCategoriaCritico(c.categoria), valor: formatarNumero(c.total) })),
                  { id: 'total', termo: <span className="font-semibold text-foreground">Total</span>, valor: formatarNumero(dados.criticos.total) },
                ]}
              />
            )}
          </Section>
        </div>

        <SindicosDoCondominio id="sindicos" condominioId={id} nomeCondominio={linha.nome} className="scroll-mt-24" />
        <ChamadosDoCondominio id="chamados" condominioId={id} className="scroll-mt-24" />
        <RegrasDoCondominio id="regras" condominioId={id} className="scroll-mt-24" />
        <UnidadesDoCondominio id="unidades" condominioId={id} className="scroll-mt-24" />
      </div>
    </>
  )
}

// ───────────── Topo: fachada (Prédio) ou indicadores (Padrão) ─────────────

function numerosDoCondominio(linha: CondominioLinha, serie: PontoSerie[]): ItemDescricao[] {
  const acordo = textoAcordo90d(amostraAcordo90d(linha, serie), linha.taxaAcordo90d)
  return [
    { termo: 'Unidades', valor: formatarNumero(linha.unidades) },
    { termo: 'Moradores cadastrados', valor: formatarNumero(linha.moradores) },
    { termo: 'Adesão', valor: formatarPercentual(linha.adesao) },
    { termo: 'Diálogos em 30 dias', valor: formatarNumero(linha.dialogos30d) },
    { termo: 'Diálogos por 100 unidades', valor: formatarNumero(linha.por100Unidades30d, 1) },
    {
      termo: 'Acordo em 90 dias',
      valor: acordo.longo ? (
        <span className="flex flex-col items-end text-right">
          <span className="whitespace-nowrap">{acordo.valor}</span>
          <span className="max-w-full text-sm font-normal text-balance text-muted-foreground">{acordo.longo}</span>
        </span>
      ) : (
        acordo.valor
      ),
    },
    { termo: 'Aguardando o síndico', valor: formatarNumero(linha.aguardandoSindico) },
    { termo: 'Chamados abertos', valor: formatarNumero(linha.chamadosAbertos) },
    {
      termo: 'Último acesso do síndico',
      valor: linha.ultimoAcessoSindico ? (
        <RelativeTime em={linha.ultimoAcessoSindico} />
      ) : (
        <span className="text-pendente">{linha.sindicos.length ? 'nunca' : 'sem síndico'}</span>
      ),
    },
  ]
}

/**
 * Prédio: a fachada compacta num cartão e "Em números" noutro, lado a lado a partir de 1280 px
 * (a fachada primeiro: no celular ela vem antes dos números).
 */
function TopoPredio({ id, linha, serie }: { id: string; linha: CondominioLinha; serie: PontoSerie[] }) {
  const predio = usePredioOdrcon(id)
  return (
    <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_minmax(20rem,26rem)]">
      <CartaoVisual rotulo="Fachada do condomínio">
        {predio.isPending ? (
          <div role="status" className="flex flex-col gap-3">
            <span className="sr-only">Carregando a fachada…</span>
            <Skeleton className="h-72 w-full" />
            <Skeleton className="h-4 w-2/3" />
          </div>
        ) : predio.isError ? (
          <ErrorState erro={predio.error} aoTentarDeNovo={() => void predio.refetch()} titulo="Não foi possível desenhar a fachada" />
        ) : (
          <Fachada predio={predio.data} area="odrcon" compacta />
        )}
      </CartaoVisual>
      <Section titulo="Em números">
        <DescriptionList variante="pontilhada" itens={numerosDoCondominio(linha, serie)} />
      </Section>
    </div>
  )
}

/** Padrão: os indicadores do condomínio numa grade de cartões (até cinco numa linha). */
function TopoPadrao({ dados }: { dados: CondominioPainel }) {
  const { linha, adesao } = dados
  return (
    <GradeIndicadores rotulo="Indicadores do condomínio" colunas={5}>
      <Indicador
        rotulo="Adesão"
        valor={linha.adesao}
        formato="percentual"
        detalhe={`${formatarNumero(adesao.unidadesComMorador)} de ${pluralizar(adesao.unidades, 'unidade', 'unidades')} com morador`}
      />
      <Indicador
        rotulo="Diálogos em 30 dias"
        valor={linha.dialogos30d}
        detalhe={
          linha.por100Unidades30d === null ? undefined : `${formatarNumero(linha.por100Unidades30d, 1)} por 100 unidades`
        }
      />
      <IndicadorAcordo linha={linha} serie={dados.serie} />
      <Indicador
        rotulo="Aguardando o síndico"
        valor={linha.aguardandoSindico}
        melhorQuando="menor"
        detalhe={
          linha.ultimoAcessoSindico ? (
            <>
              Síndico acessou <RelativeTime em={linha.ultimoAcessoSindico} />
            </>
          ) : linha.sindicos.length ? (
            'O síndico nunca acessou'
          ) : (
            'Sem síndico'
          )
        }
      />
      <Indicador rotulo="Chamados abertos" valor={linha.chamadosAbertos} melhorQuando="menor" />
    </GradeIndicadores>
  )
}

/**
 * Acordo em 90 dias com a amostra: abaixo de 5 encerrados, em vez da taxa, "—" e quantos foram
 * (a contagem exata quando a série mensal permite).
 */
function IndicadorAcordo({ linha, serie }: { linha: CondominioLinha; serie: PontoSerie[] }) {
  const amostra = amostraAcordo90d(linha, serie)
  const texto = textoAcordo90d(amostra, linha.taxaAcordo90d)
  return (
    <Indicador
      rotulo="Acordo em 90 dias"
      valor={amostra.poucos ? null : linha.taxaAcordo90d}
      formato="percentual"
      amostra={amostra.encerrados ?? undefined}
      detalhe={texto.frase ?? undefined}
    />
  )
}

function itensAdesao({ adesao }: CondominioPainel): ItemDescricao[] {
  const parte = (n: number, de: number) => (de > 0 ? ` (${formatarPercentual(n / de)})` : '')
  return [
    { termo: 'Unidades', valor: formatarNumero(adesao.unidades) },
    {
      termo: 'Unidades com morador',
      valor: `${formatarNumero(adesao.unidadesComMorador)}${parte(adesao.unidadesComMorador, adesao.unidades)}`,
    },
    { termo: 'Moradores cadastrados', valor: formatarNumero(adesao.moradores) },
    {
      termo: 'Com WhatsApp',
      valor: `${formatarNumero(adesao.moradoresComWhatsapp)}${parte(adesao.moradoresComWhatsapp, adesao.moradores)}`,
    },
    {
      termo: 'Já usaram a SophIA',
      valor: `${formatarNumero(adesao.moradoresQueUsaram)}${parte(adesao.moradoresQueUsaram, adesao.moradores)}`,
    },
  ]
}

// ───────────── Chamados do condomínio ─────────────

function ChamadosDoCondominio({ condominioId, id, className }: { condominioId: string; id?: string; className?: string }) {
  const chamados = useChamadosOdrcon({ condominioId })
  const lista = chamados.data ?? []
  const pendentes = lista.filter((c) => c.status !== 'resolvido')
  const mostrados = (pendentes.length > 0 ? pendentes : lista).slice(0, 5)

  return (
    <Section
      id={id}
      titulo="Chamados"
      descricao={
        chamados.data
          ? pendentes.length > 0
            ? `${pluralizar(pendentes.length, 'chamado pendente', 'chamados pendentes')} de ${pluralizar(lista.length, 'chamado', 'chamados')}.`
            : lista.length > 0
              ? 'Nenhum chamado pendente. Os mais recentes:'
              : 'Pedidos de ajuda do síndico à ODRCon.'
          : 'Pedidos de ajuda do síndico à ODRCon.'
      }
      acoes={
        lista.length > 0 && (
          <ButtonLink
            to={`/odrcon/suporte?condominio=${condominioId}&situacao=todos`}
            tamanho="sm"
            variante="discreto"
            iconeDireita={ArrowRight}
          >
            Ver todos no Suporte
          </ButtonLink>
        )
      }
      className={className}
    >
      {chamados.isPending ? (
        <SkeletonTexto linhas={2} />
      ) : chamados.isError ? (
        <ErrorState erro={chamados.error} aoTentarDeNovo={() => void chamados.refetch()} />
      ) : lista.length === 0 ? (
        <EmptyState
          compacto
          icone={LifeBuoy}
          titulo="Nenhum chamado deste condomínio"
          descricao="Quando o síndico abrir um chamado pelo painel, ele aparece aqui e no Suporte."
        />
      ) : (
        <ListaChamados chamados={mostrados} mostrarCondominio={false} />
      )}
    </Section>
  )
}

// ───────────── Carregando ─────────────

function Carregando() {
  return (
    <div role="status">
      <span className="sr-only">Carregando o condomínio…</span>
      <div className="mb-6 flex flex-col gap-3 border-b pb-5 lg:mb-8">
        <Skeleton className="h-4 w-28" />
        <Skeleton className="h-9 w-96 max-w-full" />
        <Skeleton className="h-4 w-72 max-w-full" />
      </div>
      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_minmax(20rem,26rem)]">
        <CartaoEsqueleto classeConteudo="h-72" />
        <CartaoEsqueleto classeConteudo="h-72" />
      </div>
    </div>
  )
}
