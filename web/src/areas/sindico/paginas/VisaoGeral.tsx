// Visão geral do síndico, em dois visuais (useVisual): "Prédio" (a fachada é a tela) e
// "Padrão" (painel clássico de indicadores). Mês dos números na URL (?mes=), unidade escolhida
// na fachada também (?unidade=). Sem ?mes= o resumo é o do mês atual (mesmo cache do menu).
import { ArrowRight, Building2 } from 'lucide-react'
import { useEffect, useId, useMemo, useRef, useState, type ReactNode } from 'react'
import { useComVoce, useDialogos, usePredio, useResumo } from '@/api/sindico'
import type { Comparacao, ItemComVoce, PontoSerie, ResumoSindico, UnidadePredio } from '@/api/tipos'
import {
  EmptyState,
  ErrorState,
  PageHeader,
  Section,
  Skeleton,
  SkeletonTexto,
  StatusBadge,
  Table,
  TextLink,
  useAgora,
  type Coluna,
} from '@/components/ui'
import { Fachada, Indicador, IndicadorEsqueleto, SerieMensal, type PontoHistorico } from '@/components/viz'
import { cx } from '@/lib/cx'
import { formatarMesCurto, formatarMesExtenso, formatarRelativo, mesAtual, pluralizar } from '@/lib/formato'
import { ROTULO_ESTADO, rotuloOrigem } from '@/lib/rotulos'
import { useFiltrosUrl } from '@/lib/url'
import { useVisual } from '@/lib/visual'
import { SeletorVisual } from '@/shell/SeletorVisual'
import { useLembrancaVisao, useMidia } from '../componentes/lembranca'
import { Idade, OrigemBadge } from '../componentes/marcas'
import { ComVoceEmOutros, fraseComVoce, useTemComVoceEmOutros } from '../componentes/outrosCondominios'
import { acharUnidade } from '../componentes/predio'
import { nomeUnidade, PlacaUnidade } from '../componentes/Unidades'
import { estadoVolta } from '../componentes/voltar'
import {
  AMOSTRA_MINIMA,
  ComVoceAgora,
  comparacaoPrevista,
  contagemDeAcordos,
  DialogosRecentes,
  encerrados,
  EsqueletoPredio,
  linhasComVoce,
  MesEmNumeros,
  nomeDoMes,
  Novidades,
  rolagemSuave,
  SeletorMes,
  temNovidades,
  UnidadeNaFachada,
} from '../componentes/visaoGeral'
import { useCondominioAtual } from '../condominio'

const MES_VALIDO = /^\d{4}-(0[1-9]|1[0-2])$/

const TITULO_PREDIO: Record<'TORRES' | 'CASAS' | 'MISTO', string> = {
  TORRES: 'O prédio',
  CASAS: 'As casas',
  MISTO: 'O condomínio',
}

const LUZ_PREDIO: Record<'TORRES' | 'CASAS' | 'MISTO', string> = {
  TORRES: 'Janela acesa: unidade com morador cadastrado.',
  CASAS: 'Casa acesa: tem morador cadastrado.',
  MISTO: 'Acesa: unidade com morador cadastrado.',
}

function maiuscula(texto: string): string {
  return texto.charAt(0).toUpperCase() + texto.slice(1)
}

/**
 * Com que trecho do mês anterior o resumo compara. Enquanto ele não chega (ou, ao trocar de mês,
 * enquanto o resumo esmaecido ainda é o do mês de antes), vale a previsão pela mesma regra da API:
 * a frase nasce com o tamanho certo e nada pula quando os números chegam.
 */
function comparacaoDoMes(resumo: ReturnType<typeof useResumo>, mes: string): Comparacao {
  return resumo.data?.mes === mes ? resumo.data.comparacao : comparacaoPrevista(mes)
}

/** "nov", ou "nov (em curso)" no mês ainda pela metade. */
function rotuloDoMes(p: PontoSerie): string {
  return p.parcial ? `${formatarMesCurto(p.mes)} (em curso)` : formatarMesCurto(p.mes)
}

export default function VisaoGeral() {
  const { cid } = useCondominioAtual()
  const visual = useVisual()
  const [filtros, mudar] = useFiltrosUrl({ mes: '', unidade: '' })
  const atual = mesAtual()
  const mesPedido = MES_VALIDO.test(filtros.mes) && filtros.mes !== atual ? filtros.mes : undefined
  const resumo = useResumo(cid, mesPedido)
  const comVoce = useComVoce(cid)
  const recentes = useDialogos(cid, { tamanho: 8 })
  const mesTela = mesPedido ?? atual
  const mudarMes = (mes: string) => mudar({ mes: mes === atual ? '' : mes })

  // Tudo fora do ar: um aviso só, em vez de um por seção.
  if ([resumo, comVoce, recentes].every((q) => q.isError && !q.data)) {
    return (
      <>
        <PageHeader titulo="Visão geral" />
        <ErrorState
          erro={resumo.error}
          aoTentarDeNovo={() => {
            void resumo.refetch()
            void comVoce.refetch()
            void recentes.refetch()
          }}
        />
      </>
    )
  }

  const props = { cid, resumo, comVoce, recentes, mesTela, mudarMes }
  return visual === 'padrao' ? (
    <VisaoPadrao {...props} />
  ) : (
    <VisaoPredio {...props} unidade={filtros.unidade} mudarUnidade={(u) => mudar({ unidade: u })} />
  )
}

interface PropsVisao {
  cid: string
  resumo: ReturnType<typeof useResumo>
  comVoce: ReturnType<typeof useComVoce>
  recentes: ReturnType<typeof useDialogos>
  mesTela: string
  mudarMes: (mes: string) => void
}

/** Os números do mês, com o estado de carregando/erro e o esmaecer ao trocar de mês. */
function BlocoResumo({
  resumo,
  children,
  linhas = 6,
  esqueleto,
}: {
  resumo: ReturnType<typeof useResumo>
  children: (r: ResumoSindico) => ReactNode
  linhas?: number
  /** Forma do conteúdo enquanto carrega (padrão: linhas de texto). */
  esqueleto?: ReactNode
}) {
  if (resumo.isPending) {
    return esqueleto ? (
      <div role="status">
        <span className="sr-only">Carregando os números…</span>
        {esqueleto}
      </div>
    ) : (
      <SkeletonTexto linhas={linhas} rotulo="Carregando os números…" />
    )
  }
  if (resumo.isError && !resumo.data) {
    return <ErrorState erro={resumo.error} aoTentarDeNovo={() => void resumo.refetch()} />
  }
  if (!resumo.data) return null
  const trocando = resumo.isPlaceholderData && resumo.isFetching
  return (
    <div aria-busy={trocando || undefined} className={cx('transition-opacity duration-150', trocando && 'opacity-60')}>
      {children(resumo.data)}
    </div>
  )
}

// ───────────── Prédio ─────────────

/** O que a pessoa ouve ao escolher uma unidade: só contagens, nunca o que foi dito. */
function avisoDaUnidade(u: UnidadePredio, aoLado: boolean): string {
  const dialogos =
    u.dialogosAtivos === 0
      ? 'nenhum diálogo em andamento'
      : pluralizar(u.dialogosAtivos, 'diálogo em andamento', 'diálogos em andamento')
  return `Unidade ${u.nome} aberta${aoLado ? ' ao lado' : ''}: ${dialogos}.`
}

function VisaoPredio({
  cid,
  resumo,
  comVoce,
  recentes,
  mesTela,
  mudarMes,
  unidade,
  mudarUnidade,
}: PropsVisao & { unidade: string; mudarUnidade: (u: string) => void }) {
  const predio = usePredio(cid)
  const escolhida = acharUnidade(predio.data, unidade)
  const semDialogos = recentes.data?.total === 0
  const comparacao = comparacaoDoMes(resumo, mesTela)
  const largo = useMidia('(min-width: 1024px)')
  const { lembrada, medirComVoce, medirPredio, lembrarForma } = useLembrancaVisao(cid)
  const idPainel = useId()
  const [aviso, setAviso] = useState('')
  const pedidoDeFoco = useRef(false)

  const linhas = linhasComVoce(comVoce.data)
  const refComVoce = useMemo(() => medirComVoce(linhas), [medirComVoce, linhas])
  useEffect(() => {
    if (predio.data) lembrarForma(predio.data)
  }, [predio.data, lembrarForma])

  // Nada pula quando os dados chegam (CLS): uma seção só entra na tela quando o que vem antes
  // dela já tem a altura final, porque chegou ou porque a altura ficou guardada da última
  // visita nesta tela (esqueleto do tamanho certo). Na primeira visita, no celular, o prédio
  // espera "Com você agora" e o resumo (que pode pôr "Desde a sua última visita" no topo), e o
  // que vem depois do prédio espera o prédio. No computador, a coluna da direita espera o
  // painel da unidade da URL, os números esperam "Com você agora" e os diálogos recentes, embaixo
  // da grade, esperam as duas colunas.
  const comVoceFirme = !comVoce.isPending || lembrada.comVoce !== undefined
  const predioFirme = !predio.isPending || lembrada.predio !== undefined
  const resumoPronto = !resumo.isPending
  const unidadeIncerta = unidade !== '' && predio.isPending
  const mostrarComVoce = !largo || !unidadeIncerta
  const mostrarPredio = largo || (comVoceFirme && resumoPronto)
  const mostrarMes =
    mostrarComVoce && comVoceFirme && resumoPronto && (largo || (mostrarPredio && predioFirme && !unidadeIncerta))
  const mostrarRecentes = mostrarMes && predioFirme && !unidadeIncerta

  const tipo = predio.data?.tipo ?? lembrada.forma?.tipo ?? 'TORRES'
  const temUnidades = predio.data ? predio.data.totais.unidades > 0 : true

  const escolher = (u: UnidadePredio) => {
    if (u.nome === escolhida?.nome) {
      mudarUnidade('')
      setAviso(`Unidade ${u.nome} fechada.`)
      return
    }
    pedidoDeFoco.current = !largo
    mudarUnidade(u.nome)
    setAviso(avisoDaUnidade(u, largo))
  }

  // Fechar pelo X devolve o foco à janela da unidade, em vez de deixá-lo cair no fim da página.
  const fechar = () => {
    const janela = document.querySelector<HTMLElement>(`[aria-controls="${CSS.escape(idPainel)}"]`)
    if (janela) {
      janela.focus({ preventScroll: true })
      janela.scrollIntoView({ block: 'nearest', behavior: rolagemSuave() })
    }
    if (escolhida) setAviso(`Unidade ${escolhida.nome} fechada.`)
    mudarUnidade('')
  }

  return (
    <>
      <PageHeader titulo="Visão geral" acoes={<SeletorVisual area="sindico" />}>
        {temNovidades(resumo.data) && <Novidades cid={cid} resumo={resumo.data} />}
      </PageHeader>

      <p aria-live="polite" className="sr-only">
        {aviso}
      </p>

      {/* No celular, o que está com você vem antes do prédio (o que exige ação vem primeiro). */}
      <div
        className={cx(
          'flex flex-col gap-4 md:gap-6 lg:grid lg:grid-cols-[minmax(0,3fr)_minmax(19rem,2fr)] lg:items-start',
          escolhida ? 'lg:grid-rows-[auto_auto_1fr]' : 'lg:grid-rows-[auto_1fr]',
        )}
      >
        {mostrarComVoce && (
          <Section titulo="Com você agora" className={cx('lg:col-start-2', escolhida ? 'lg:row-start-2' : 'lg:row-start-1')}>
            <div
              ref={comVoce.isSuccess ? refComVoce : undefined}
              style={comVoce.isPending && lembrada.comVoce ? { minHeight: lembrada.comVoce.altura } : undefined}
            >
              <ComVoceAgora cid={cid} consulta={comVoce} linhasEsqueleto={lembrada.comVoce?.linhas} />
            </div>
          </Section>
        )}
        {mostrarPredio && (
          <Section
            titulo={TITULO_PREDIO[tipo]}
            // Prédio e o último cartão da direita esticam até o fim da linha: as duas colunas terminam juntas.
            className={cx('lg:col-start-1 lg:row-start-1 lg:self-stretch', escolhida ? 'lg:row-span-3' : 'lg:row-span-2')}
            descricao={temUnidades ? `${LUZ_PREDIO[tipo]} Escolha uma unidade para ver os diálogos dela.` : undefined}
          >
            {predio.isPending ? (
              <EsqueletoPredio altura={lembrada.predio} forma={lembrada.forma} />
            ) : predio.isError ? (
              <ErrorState erro={predio.error} aoTentarDeNovo={() => void predio.refetch()} />
            ) : (
              <div ref={medirPredio}>
                {predio.data.totais.unidades === 0 ? (
                  <EmptyState
                    compacto
                    icone={Building2}
                    titulo="Nenhuma unidade cadastrada"
                    descricao="Cadastre as unidades para ver o prédio aqui, unidade por unidade."
                    acao={<TextLink to={`/sindico/${cid}/moradores?aba=unidades`}>Cadastrar unidades</TextLink>}
                  />
                ) : (
                  <Fachada
                    predio={predio.data}
                    unidadeSelecionada={escolhida?.nome}
                    idPainelUnidade={idPainel}
                    aoSelecionarUnidade={escolher}
                  />
                )}
              </div>
            )}
          </Section>
        )}

        {escolhida && mostrarPredio && (
          <UnidadeNaFachada
            key={escolhida.nome}
            id={idPainel}
            cid={cid}
            unidade={escolhida}
            aoFechar={fechar}
            pedidoDeFoco={pedidoDeFoco}
            className="lg:col-start-2 lg:row-start-1"
          />
        )}

        {mostrarMes && (
          <Section
            titulo={`${maiuscula(nomeDoMes(mesTela))} em números`}
            descricao={comparacao.parcial ? `Mês em curso, comparado com ${comparacao.rotulo}.` : undefined}
            className={cx('lg:col-start-2 lg:self-stretch', escolhida ? 'lg:row-start-3' : 'lg:row-start-2')}
            acoes={<SeletorMes mes={mesTela} aoMudar={mudarMes} />}
          >
            <BlocoResumo resumo={resumo}>{(r) => <MesEmNumeros resumo={r} />}</BlocoResumo>
          </Section>
        )}
      </div>

      {mostrarRecentes && (
        <Section
          titulo="Diálogos recentes"
          acoes={!semDialogos && <TextLink to={`/sindico/${cid}/dialogos`}>Ver todos os diálogos</TextLink>}
          className="mt-4 md:mt-6"
        >
          <DialogosRecentes cid={cid} consulta={recentes} />
        </Section>
      )}
    </>
  )
}

// ───────────── Padrão ─────────────

function taxa(acordos: number, semAcordo: number): number | null {
  const encerradosNoMes = acordos + semAcordo
  return encerradosNoMes > 0 ? acordos / encerradosNoMes : null
}

function fracao(parte: number, todo: number): number | null {
  return todo > 0 ? parte / todo : null
}

function descricaoDoMes(mes: string, comparacao: Comparacao): string {
  const nome = formatarMesExtenso(mes)
  return comparacao.parcial
    ? `Os números de ${nome} até agora (mês em curso), comparados com ${comparacao.rotulo}.`
    : `Os números de ${nome}, comparados com ${comparacao.rotulo}.`
}

function VisaoPadrao({ cid, resumo, comVoce, recentes, mesTela, mudarMes }: PropsVisao) {
  const semDialogos = recentes.data?.total === 0
  // Nada pula quando os dados chegam: a lista "Com você" vem logo abaixo dos indicadores (o que
  // exige ação vem primeiro), mas só entra quando os cartões já têm a altura final (o rodapé da
  // taxa pode ter uma linha a mais que o esqueleto); o resto da página espera a lista.
  const mostrarComVoce = !resumo.isPending
  const mostrarResto = mostrarComVoce && !comVoce.isPending
  return (
    <>
      <PageHeader
        titulo="Visão geral"
        descricao={descricaoDoMes(mesTela, comparacaoDoMes(resumo, mesTela))}
        acoes={
          // Visual e mês empilhados entre 1024 e 1280 px, para a frase do mês não virar uma coluna
          // estreita ao lado deles; lado a lado a partir de 1280 px (e um embaixo do outro no celular).
          <div className="flex flex-col items-start gap-2 lg:items-end xl:flex-row xl:items-center xl:gap-4">
            <SeletorVisual area="sindico" />
            <SeletorMes mes={mesTela} aoMudar={mudarMes} />
          </div>
        }
      >
        {temNovidades(resumo.data) && <Novidades cid={cid} resumo={resumo.data} />}
      </PageHeader>

      <BlocoResumo
        resumo={resumo}
        esqueleto={
          // Linhas do rodapé de cada cartão, na ordem dos cartões: "Com você" tem o tempo de espera e
          // o link; a taxa costuma ocupar duas (a variação contra o mês anterior, ou a contagem e
          // "poucos casos para comparar").
          <GradeIndicadores>
            {[2, 1, 1, 2].map((linhas, i) => (
              <IndicadorEsqueleto key={i} linhasRodape={linhas} />
            ))}
          </GradeIndicadores>
        }
      >
        {(r) => <Indicadores cid={cid} r={r} />}
      </BlocoResumo>

      {mostrarComVoce && (
        <Section
          titulo="Com você"
          acoes={<TextLink to={`/sindico/${cid}/com-voce`}>Abrir Com você</TextLink>}
          className="mt-4 md:mt-6"
        >
          <TabelaComVoce cid={cid} consulta={comVoce} />
        </Section>
      )}

      {mostrarResto && (
        <>
          <div className="mt-4 flex flex-col gap-4 md:mt-6 md:gap-6 xl:grid xl:grid-cols-[minmax(0,2fr)_minmax(18rem,1fr)]">
            <Section titulo="Diálogos por mês" descricao="Abertos no mês e encerrados no mês, com e sem acordo.">
              <BlocoResumo resumo={resumo} esqueleto={<Skeleton className="h-56 w-full" />}>
                {(r) =>
                  r.serie.every((p) => p.abertos + p.acordos + p.semAcordo === 0) ? (
                    <EmptyState
                      compacto
                      titulo="Nenhum diálogo nestes seis meses"
                      descricao="Quando os moradores começarem a usar a SophIA, o gráfico mostra os abertos e os encerrados de cada mês."
                    />
                  ) : (
                    <SerieMensal serie={r.serie} titulo="Diálogos por mês" />
                  )
                }
              </BlocoResumo>
            </Section>
            <Section titulo="Adesão" descricao="Quem já está cadastrado para falar com a SophIA.">
              <BlocoResumo
                resumo={resumo}
                esqueleto={
                  <div className="flex flex-col divide-y">
                    {[0, 1, 2].map((i) => (
                      <div key={i} className="flex flex-col gap-2 py-4 first:pt-0 last:pb-0">
                        <Skeleton className="h-4 w-48" />
                        <Skeleton className="h-8 w-20" />
                      </div>
                    ))}
                  </div>
                }
              >
                {/* Dentro do cartão os indicadores ficam em bloco (nunca cartão dentro de cartão), separados por fios. */}
                {(r) => (
                  <div className="flex flex-col divide-y *:py-4 *:first:pt-0 *:last:pb-0">
                    <Indicador
                      rotulo="Unidades com morador cadastrado"
                      formato="percentual"
                      valor={fracao(r.adesao.unidadesComMorador, r.adesao.unidades)}
                      detalhe={
                        r.adesao.unidades > 0
                          ? `${r.adesao.unidadesComMorador} de ${r.adesao.unidades} unidades`
                          : 'Nenhuma unidade cadastrada'
                      }
                    />
                    <Indicador
                      rotulo="Moradores com WhatsApp"
                      formato="percentual"
                      valor={fracao(r.adesao.moradoresComWhatsapp, r.adesao.moradores)}
                      detalhe={
                        r.adesao.moradores > 0
                          ? `${r.adesao.moradoresComWhatsapp} de ${r.adesao.moradores} moradores`
                          : 'Nenhum morador cadastrado'
                      }
                    />
                    <Indicador
                      rotulo="Moradores que já usaram a SophIA"
                      formato="percentual"
                      valor={fracao(r.adesao.moradoresQueUsaram, r.adesao.moradores)}
                      detalhe={
                        r.adesao.moradores > 0
                          ? `${r.adesao.moradoresQueUsaram} de ${r.adesao.moradores} moradores`
                          : 'Nenhum morador cadastrado'
                      }
                    />
                  </div>
                )}
              </BlocoResumo>
            </Section>
          </div>

          <Section
            titulo="Diálogos recentes"
            acoes={!semDialogos && <TextLink to={`/sindico/${cid}/dialogos`}>Ver todos os diálogos</TextLink>}
            className="mt-4 md:mt-6"
          >
            <DialogosRecentes cid={cid} consulta={recentes} />
          </Section>
        </>
      )}
    </>
  )
}

function Indicadores({ cid, r }: { cid: string; r: ResumoSindico }) {
  // No mês em curso, "vs. 1 a 6 de outubro": o anterior foi contado no mesmo trecho.
  const anterior = r.comparacao.rotulo
  const historicoAbertos: PontoHistorico[] = r.serie.map((p) => ({ rotulo: rotuloDoMes(p), valor: p.abertos }))
  const historicoTaxa: PontoHistorico[] = r.serie.map((p) => ({
    rotulo: rotuloDoMes(p),
    valor: taxa(p.acordos, p.semAcordo),
  }))
  // Taxa com poucos encerrados (no mês ou no trecho comparado): nenhuma "melhora" ou "piora" (o
  // Indicador esconde a variação abaixo da amostra mínima) e, com poucos no mês, a base por extenso.
  const encerradosNoMes = encerrados(r.mesAtual)
  return (
    <GradeIndicadores>
      <IndicadorComVoce cid={cid} r={r} />
      <Indicador
        rotulo="Diálogos no mês"
        valor={r.mesAtual.abertos}
        anterior={r.mesAnterior.abertos}
        rotuloAnterior={anterior}
        melhorQuando="neutro"
        historico={historicoAbertos}
      />
      <Indicador rotulo="Em andamento" valor={r.emAndamento} detalhe="Abertos agora, de qualquer mês" />
      <Indicador
        rotulo="Taxa de acordo"
        formato="percentual"
        valor={r.mesAtual.taxaAcordo}
        anterior={r.mesAnterior.taxaAcordo}
        rotuloAnterior={anterior}
        melhorQuando="maior"
        historico={historicoTaxa}
        amostra={Math.min(encerradosNoMes, encerrados(r.mesAnterior))}
        amostraMinima={AMOSTRA_MINIMA}
        pontos="pontos"
        detalhe={
          r.mesAtual.taxaAcordo === null
            ? 'Nenhum diálogo encerrado no mês'
            : encerradosNoMes < AMOSTRA_MINIMA
              ? maiuscula(contagemDeAcordos(r.mesAtual))
              : undefined
        }
      />
    </GradeIndicadores>
  )
}

/**
 * "Com você" é o primeiro indicador e o cartão inteiro leva à página Com você: o link do rodapé
 * se estica sobre o cartão (e desenha o foco nele). Vazio aqui com caso em outro condomínio da
 * conta, o rodapé diz "neste condomínio" (a lista logo abaixo mostra onde está o caso).
 */
function IndicadorComVoce({ cid, r }: { cid: string; r: ResumoSindico }) {
  const agora = useAgora()
  const temOutros = useTemComVoceEmOutros(cid)
  const { total, maisAntigoDesde } = r.comVoce
  const espera = maisAntigoDesde
    ? total === 1
      ? `Espera ${formatarRelativo(maisAntigoDesde, agora)}`
      : `O mais antigo espera ${formatarRelativo(maisAntigoDesde, agora)}`
    : temOutros
      ? 'Nada esperando por você neste condomínio'
      : 'Nada esperando por você'
  return (
    <Indicador
      rotulo="Com você"
      valor={total}
      className="relative transition-shadow duration-150 hover:shadow-md"
      detalhe={
        <>
          <span className="block">{espera}</span>
          <span className="mt-1.5 block">
            <TextLink
              variante="linha"
              to={`/sindico/${cid}/com-voce`}
              aria-label={`Abrir Com você: ${total > 0 ? fraseComVoce({ total, maisAntigoDesde }, agora) : 'nada esperando por você'}`}
              className="font-medium text-primary underline decoration-primary/60 hover:decoration-primary after:rounded-xl"
            >
              {/* A seta acompanha a última palavra quando a frase quebra (letra grande). */}
              Abrir Com{' '}
              <span className="whitespace-nowrap">
                você
                <ArrowRight className="ml-1 inline-block size-4 align-[-0.1875em]" aria-hidden />
              </span>
            </TextLink>
          </span>
        </>
      }
    />
  )
}

/**
 * Os quatro indicadores em cartões, como os SectionCards do dashboard-01: as colunas seguem a
 * largura que sobra para a página (uma, duas ou quatro), não a da janela; com a barra recolhida
 * ou a letra grande, a grade se ajusta sozinha.
 */
function GradeIndicadores({ children }: { children: ReactNode }) {
  return (
    <div className="@container/indicadores">
      <div className="grid grid-cols-1 gap-4 @xl/indicadores:grid-cols-2 @5xl/indicadores:grid-cols-4">{children}</div>
    </div>
  )
}

/** "esperando você há 10 dias" · "aguardando o morador há 2 dias" (para o nome do link da linha). */
function esperaFalada(i: ItemComVoce, agora: number): string {
  const ha = formatarRelativo(i.atualizadoEm, agora)
  return i.vezDe === 'SINDICO' ? `esperando você ${ha}` : `aguardando o morador ${ha}`
}

function TabelaComVoce({ cid, consulta }: { cid: string; consulta: ReturnType<typeof useComVoce> }) {
  const agora = useAgora()
  const temOutros = useTemComVoceEmOutros(cid)
  if (consulta.isError && !consulta.data) {
    return <ErrorState erro={consulta.error} aoTentarDeNovo={() => void consulta.refetch()} />
  }
  const abertos = (consulta.data ?? []).filter((i) => i.vezDe !== null)
  const colunas: Coluna<ItemComVoce>[] = [
    {
      id: 'quem',
      cabecalho: 'Morador',
      principal: true,
      celula: (i) => (
        <span className="inline-flex items-center gap-2.5">
          <PlacaUnidade nome={i.unidadeRequerente} />
          {i.nomeRequerente}
        </span>
      ),
    },
    { id: 'origem', cabecalho: 'Origem', celula: (i) => <OrigemBadge origem={i.origem} /> },
    { id: 'situacao', cabecalho: 'Situação', celula: (i) => <StatusBadge estado={i.estado} /> },
    {
      id: 'vez',
      cabecalho: 'Vez de',
      celula: (i) => (i.vezDe === 'SINDICO' ? <span className="font-medium text-foreground">Você</span> : 'Morador'),
    },
    {
      id: 'idade',
      cabecalho: 'Esperando',
      celula: (i) => <Idade desde={i.atualizadoEm} alertaDias={i.vezDe === 'SINDICO' ? 5 : Infinity} />,
    },
  ]
  return (
    <Table
      colunas={colunas}
      linhas={abertos}
      chave={(i) => i.id}
      legenda="Casos com você em andamento"
      larguraMinima={44}
      linkLinha={(i) => `/sindico/${cid}/dialogos/${i.id}`}
      estadoLink={() => estadoVolta(`/sindico/${cid}`, 'Visão geral')}
      rotuloLink={(i) =>
        `${i.nomeRequerente}, ${nomeUnidade(i.unidadeRequerente)}, ${rotuloOrigem(i.origem)}, ${ROTULO_ESTADO[i.estado]}, ${esperaFalada(i, agora)}`
      }
      carregando={consulta.isPending}
      linhasEsqueleto={3}
      vazio={
        <EmptyState
          compacto
          titulo={temOutros ? 'Nada esperando por você neste condomínio' : 'Nada esperando por você'}
          descricao="Quando um morador abrir um diálogo com você, ou levar a você um diálogo sem acordo, ele aparece aqui."
          acao={temOutros && <ComVoceEmOutros cid={cid} centralizar />}
        />
      }
    />
  )
}
