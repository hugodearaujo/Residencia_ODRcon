import { ArrowRight, CircleCheck, ShieldAlert } from 'lucide-react'
import { useMemo, type ReactNode } from 'react'
import { useCondominios, useVisaoGeral } from '@/api/odrcon'
import type { CondominioLinha, CriticosPorCategoria, PeriodoDias, VisaoGeral as Dados } from '@/api/tipos'
import {
  ButtonLink,
  DescriptionList,
  EmptyState,
  ErrorState,
  PageHeader,
  Section,
  Skeleton,
  SkeletonTexto,
  type ItemDescricao,
} from '@/components/ui'
import { BarrasCategoria, Funil, Indicador, IndicadorEsqueleto, RuaDePredios, SerieMensal } from '@/components/viz'
import { cx } from '@/lib/cx'
import { formatarHoras, formatarNumero, formatarPercentual, pluralizar } from '@/lib/formato'
import { rotuloCategoriaCritico } from '@/lib/rotulos'
import { useFiltrosUrl } from '@/lib/url'
import { useVisual } from '@/lib/visual'
import { SeletorVisual } from '@/shell/SeletorVisual'
import { AMOSTRA_MINIMA, taxaAcordoConfiavel } from '../componentes/amostra'
import { ListaAtencao, motivosComBandeira, resumoAtencao, temAtencao } from '../componentes/atencao'
import {
  CartaoEsqueleto,
  CartaoVisual,
  GradeIndicadores,
  SeletorPeriodo,
  paraPeriodo,
} from '../componentes/comum'
import { TabelaCondominios } from '../componentes/TabelaCondominios'
import { Variacao } from '../componentes/Variacao'

/** Id do cartão "Casos críticos", para onde a linha de "Agir agora" leva. */
const ID_CRITICOS = 'casos-criticos'

export default function VisaoGeral() {
  const visual = useVisual()
  const [filtros, mudar] = useFiltrosUrl({ dias: '30' })
  const dias = paraPeriodo(filtros.dias)
  const consulta = useVisaoGeral(dias)
  const dados = consulta.data

  return (
    <>
      <PageHeader
        titulo="Visão geral"
        descricao={`A carteira inteira nos últimos ${dias} dias: uso da SophIA, resultado das mediações e onde agir.`}
        acoes={
          <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
            <SeletorVisual area="odrcon" />
            <SeletorPeriodo valor={dias} aoMudar={(d) => mudar({ dias: String(d) })} />
          </div>
        }
      />
      {visual === 'predio' ? (
        <LayoutPredio dados={dados} dias={dias} consulta={consulta} />
      ) : (
        <LayoutPadrao dados={dados} dias={dias} consulta={consulta} />
      )}
    </>
  )
}

type Consulta = ReturnType<typeof useVisaoGeral>

interface PropsLayout {
  dados: Dados | undefined
  dias: PeriodoDias
  consulta: Consulta
}

/** Mantém o retrato anterior, mais apagado, enquanto o período novo carrega (sem pular a página). */
function Atualizando({ ativo, children, className }: { ativo: boolean; children: ReactNode; className?: string }) {
  return (
    <div aria-busy={ativo || undefined} className={cx('transition-opacity duration-200', ativo && 'opacity-55', className)}>
      {children}
    </div>
  )
}

/**
 * O que vai para a rua de prédios: a bandeira só para quem tem o que agir ou acompanhar (os
 * motivos de crescimento ficam na tabela) e a taxa de acordo só quando há casos para ela.
 */
function paraARua(lista: CondominioLinha[]): CondominioLinha[] {
  return lista.map((c) => ({
    ...c,
    motivosAtencao: motivosComBandeira(c.motivosAtencao),
    taxaAcordo90d: taxaAcordoConfiavel(c),
  }))
}

// ───────────── Prédio: a rua, o que precisa de atenção, os números e a tabela ─────────────

/**
 * Prédio: a rua de prédios num cartão na largura toda; embaixo, "Precisam de atenção" (mais larga)
 * ao lado de "Em números" a partir de 1280 px, com os casos críticos do período por categoria
 * embaixo dos números quando há; e a tabela da carteira. Cartões a 24 px uns dos outros.
 */
function LayoutPredio({ dados, dias, consulta }: PropsLayout) {
  const condominios = useCondominios()
  // Os totais somam os condomínios de demonstração: a conta deles vai junto dos números.
  const demonstracao = condominios.data?.filter((c) => c.demo).length
  const naRua = useMemo(() => (condominios.data ? paraARua(condominios.data) : undefined), [condominios.data])
  const comCriticos = (dados?.criticos.total ?? 0) > 0

  return (
    <div className="flex flex-col gap-6">
      {condominios.isError ? (
        <ErrorState erro={condominios.error} aoTentarDeNovo={() => void condominios.refetch()} />
      ) : (
        <CartaoVisual rotulo={rotuloRua(condominios.data?.length, demonstracao)} sangrar>
          {naRua ? (
            <RuaDePredios condominios={naRua} linkPara={(id) => `/odrcon/condominios/${id}`} />
          ) : (
            <RuaEsqueleto />
          )}
        </CartaoVisual>
      )}

      {consulta.isError ? (
        <ErrorState erro={consulta.error} aoTentarDeNovo={() => void consulta.refetch()} />
      ) : (
        <Atualizando
          ativo={consulta.isPlaceholderData}
          className="grid gap-6 xl:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]"
        >
          <Section
            titulo="Precisam de atenção"
            descricao={dados ? resumoAtencao(dados.atencao, dados.criticos.total) : 'O que a ODRCon precisa fazer e o que depende do síndico.'}
          >
            {!dados ? <SkeletonTexto linhas={8} /> : <Atencao dados={dados} />}
          </Section>
          {/* Os casos críticos vêm embaixo de "Em números": o cartão só existe quando há algum, e em cima
              ele empurraria os números quando os dados chegam. O destaque deles é a primeira linha de
              "Agir agora", que leva até aqui. */}
          <div className="flex min-w-0 flex-col gap-6">
            <Section titulo="Em números" descricao={`Últimos ${dias} dias, comparados aos ${dias} dias anteriores.`}>
              {!dados ? (
                <SkeletonTexto linhas={9} />
              ) : (
                <DescriptionList variante="pontilhada" itens={numerosDaCarteira(dados, dias, demonstracao)} />
              )}
            </Section>
            {dados && comCriticos && <CartaoCriticos criticos={dados.criticos} dias={dados.periodoDias} />}
          </div>
        </Atualizando>
      )}

      <Section titulo="Condomínios" descricao="Ordene, busque ou filtre pelo nível de atenção.">
        <TabelaCondominios />
      </Section>
    </div>
  )
}

/** As quatro peças da legenda da rua, para o esqueleto quebrar as linhas como ela. */
const LEGENDA_RUA = [
  'Altura: número de unidades',
  'Janelas acesas: adesão',
  'Bandeira: precisa de atenção',
  'Frasco: condomínio de demonstração',
]

/** Alturas dos prédios do esqueleto, em fração do desenho (classes inteiras, para o Tailwind gerar). */
const ALTURAS_ESQUELETO = ['h-[62%]', 'h-[84%]', 'h-[54%]', 'h-[96%]', 'h-[70%]', 'h-[90%]', 'h-[54%]', 'h-[78%]', 'h-[62%]', 'h-[46%]']

/**
 * A rua enquanto carrega, com as medidas dela (a página não pula quando ela chega): prédios de até
 * 210 px de desenho (170 px numa rua com menos de 640 px), o nome em duas linhas e a adesão
 * embaixo de cada um, e a legenda com os mesmos textos, que quebram nos mesmos lugares.
 */
function RuaEsqueleto() {
  return (
    <div role="status" className="@container/rua-esqueleto flex flex-col gap-[14px]">
      <span className="sr-only">Carregando a rua de prédios…</span>
      <ul
        aria-hidden
        className={cx(
          'relative flex justify-center gap-6 overflow-hidden px-[6px] pt-[4px] pb-[6px]',
          // A linha do chão, de uma borda à outra, no pé dos prédios.
          'before:absolute before:inset-x-0 before:top-[174px] before:border-b-2 before:border-input/40 @min-[640px]/rua-esqueleto:before:top-[214px]',
        )}
      >
        {ALTURAS_ESQUELETO.map((altura, i) => (
          <li key={i} className="flex w-14 shrink-0 flex-col items-center pb-[4px]">
            <span className="flex h-[170px] w-full items-end @min-[640px]/rua-esqueleto:h-[210px]">
              <Skeleton className={cx('w-full rounded-b-none', altura)} />
            </span>
            <Skeleton className="mt-[12px] h-[2.125rem] w-full" />
            <Skeleton className="mt-[2px] h-4 w-10" />
          </li>
        ))}
      </ul>
      <ul
        aria-hidden
        className="flex flex-wrap gap-x-[20px] gap-y-[8px] px-(--card-spacing) text-[0.8125rem] leading-[1.125rem]"
      >
        {LEGENDA_RUA.map((texto) => (
          <li key={texto} className="inline-flex items-center gap-[8px]">
            <Skeleton className="h-[24px] w-[22px] shrink-0" />
            <span className="animate-pulse rounded-md bg-accent text-transparent">{texto}</span>
          </li>
        ))}
      </ul>
    </div>
  )
}

/** Nome da região da rua: quantos condomínios e, deles, quantos são de demonstração. */
function rotuloRua(total: number | undefined, demonstracao: number | undefined): string {
  if (total === undefined) return 'Rua de prédios: os condomínios da carteira'
  const demo = demonstracao ? `, ${formatarNumero(demonstracao)} de demonstração` : ''
  return `Rua de prédios: ${pluralizar(total, 'condomínio', 'condomínios')} da carteira${demo}`
}

/** "Agir agora" primeiro (casos críticos e chamados sem resposta), depois "Acompanhar". */
function Atencao({ dados }: { dados: Dados }) {
  if (!temAtencao(dados.atencao, dados.criticos.total)) {
    return (
      <EmptyState
        compacto
        icone={CircleCheck}
        titulo="Tudo em ordem"
        descricao="Nenhum caso crítico no período, chamado sem resposta há mais de 48 h, caso esperando o síndico há mais de 5 dias ou acordo abaixo de 50% em 90 dias."
      />
    )
  }
  return (
    <ListaAtencao
      itens={dados.atencao}
      criticos={{ ...dados.criticos, dias: dados.periodoDias, alvo: ID_CRITICOS }}
    />
  )
}

/**
 * Casos críticos do período por categoria. Com algum caso, o cartão sobe para o topo da coluna,
 * com o escudo e as barras no vermelho do caso crítico; sem nenhum, fica no fim, sem destaque.
 */
function CartaoCriticos({
  criticos,
  dias,
  className,
}: {
  criticos: CriticosPorCategoria
  dias: number
  className?: string
}) {
  const destaque = criticos.total > 0
  return (
    <Section
      id={ID_CRITICOS}
      titulo={
        destaque ? (
          <span className="inline-flex items-center gap-2">
            <ShieldAlert className="size-5 shrink-0 text-critico" strokeWidth={2.25} aria-hidden />
            Casos críticos
          </span>
        ) : (
          'Casos críticos'
        )
      }
      descricao="Encerrados pela SophIA por segurança no período. Só a categoria e a contagem; o relato não aparece."
      className={cx('scroll-mt-24', className)}
    >
      <BarrasCategoria
        titulo={`Casos críticos por categoria nos últimos ${dias} dias`}
        itens={criticos.porCategoria.map((c) => ({
          chave: c.categoria,
          rotulo: rotuloCategoriaCritico(c.categoria),
          valor: c.total,
          tom: 'critico' as const,
        }))}
        vazio="Nenhum caso crítico no período."
      />
    </Section>
  )
}

/**
 * Valor com uma linha de apoio embaixo, os dois à direita. Numa coluna estreita (celular) só a
 * linha de apoio quebra, em linhas equilibradas; o número fica inteiro.
 */
function Valor({ children, abaixo }: { children: ReactNode; abaixo?: ReactNode }) {
  return (
    <span className="flex flex-col items-end text-right">
      <span className="whitespace-nowrap">{children}</span>
      {abaixo && <span className="max-w-full text-sm font-normal text-balance text-muted-foreground">{abaixo}</span>}
    </span>
  )
}

function numerosDaCarteira(d: Dados, dias: PeriodoDias, demonstracao: number | undefined): ItemDescricao[] {
  const contra = `${dias} dias anteriores`
  // Com menos de AMOSTRA_MINIMA encerrados, a taxa não se compara com o período anterior (como no Indicador).
  const poucosEncerrados = d.resultado.encerrados < AMOSTRA_MINIMA
  const itens: ItemDescricao[] = [
    {
      termo: 'Condomínios',
      valor: (
        <Valor abaixo={demonstracao ? `${formatarNumero(demonstracao)} de demonstração` : undefined}>
          {formatarNumero(d.carteira.condominios)}
        </Valor>
      ),
    },
    { termo: 'Unidades', valor: formatarNumero(d.carteira.unidades) },
    {
      termo: 'Adesão',
      valor: <Valor abaixo={pluralizar(d.carteira.moradores, 'morador', 'moradores')}>{formatarPercentual(d.carteira.adesao)}</Valor>,
    },
    {
      termo: 'Diálogos no período',
      valor: (
        <Valor abaixo={<Variacao valor={d.uso.dialogos} anterior={d.uso.dialogosPeriodoAnterior} contra={contra} />}>
          {formatarNumero(d.uso.dialogos)}
        </Valor>
      ),
    },
    {
      termo: 'Taxa de acordo',
      valor: (
        <Valor
          abaixo={
            d.resultado.encerrados === 0 ? (
              'nenhum encerrado no período'
            ) : poucosEncerrados ? (
              `${formatarNumero(d.resultado.acordos)} de ${pluralizar(d.resultado.encerrados, 'encerrado', 'encerrados')}: poucos casos para comparar`
            ) : (
              <Variacao
                valor={d.resultado.taxaAcordo}
                anterior={d.resultado.taxaAcordoPeriodoAnterior}
                formato="percentual"
                contra={contra}
              />
            )
          }
        >
          {formatarPercentual(d.resultado.taxaAcordo)}
        </Valor>
      ),
    },
    { termo: 'Aceite do convite', valor: formatarPercentual(d.resultado.taxaAceiteConvite) },
    { termo: 'Acordo na 1ª rodada', valor: formatarPercentual(d.resultado.acordoNaPrimeiraRodada) },
    { termo: 'Tempo mediano até o acordo', valor: formatarHoras(d.resultado.tempoMedianoAcordoHoras) },
    {
      termo: 'Levados ao síndico',
      valor: (
        <Valor abaixo={`${formatarNumero(d.sindico.direcionados)} direcionados`}>{formatarNumero(d.sindico.levados)}</Valor>
      ),
    },
    {
      termo: 'Aguardando o síndico',
      valor: (
        <Valor
          abaixo={
            d.sindico.aguardandoMaisDe5Dias > 0 ? (
              <span className="text-pendente">{formatarNumero(d.sindico.aguardandoMaisDe5Dias)} parados há mais de 5 dias</span>
            ) : undefined
          }
        >
          {formatarNumero(d.sindico.aguardandoSindico)}
        </Valor>
      ),
    },
    // Com algum caso crítico no período, ele sai desta lista e vira o cartão logo abaixo dela.
    ...(d.criticos.total === 0 ? [{ termo: 'Casos críticos', valor: formatarNumero(0) }] : []),
    {
      termo: 'Chamados sem resposta há mais de 48 h',
      valor: (
        <Valor abaixo={pluralizar(d.suporte.naoLidos, 'não lido', 'não lidos')}>{formatarNumero(d.suporte.semRespostaMaisDe48h)}</Valor>
      ),
    },
  ]
  return itens
}

// ───────────── Padrão: indicadores, o que precisa de atenção e os gráficos ─────────────

/**
 * Padrão: a grade de indicadores (cartões como os SectionCards do dashboard-01); embaixo, o que
 * exige ação: "Precisam de atenção" em dois terços e, no terço da direita, os casos críticos (no
 * topo quando há algum), "Com o síndico" e "Suporte"; depois os dois gráficos.
 */
function LayoutPadrao({ dados, dias, consulta }: PropsLayout) {
  // Os totais somam os condomínios de demonstração: a conta deles vai junto dos números (como no Prédio).
  const condominios = useCondominios()
  const demonstracao = condominios.data?.filter((c) => c.demo).length
  if (consulta.isError) return <ErrorState erro={consulta.error} aoTentarDeNovo={() => void consulta.refetch()} />
  if (!dados) return <CarregandoPadrao />
  const contra = `${dias} dias anteriores`
  const comCriticos = dados.criticos.total > 0
  const criticos = (
    <CartaoCriticos criticos={dados.criticos} dias={dados.periodoDias} className="md:col-span-2 xl:col-span-1" />
  )

  return (
    <Atualizando ativo={consulta.isPlaceholderData} className="flex flex-col gap-6">
      <GradeIndicadores rotulo="Indicadores da carteira" colunas={6}>
        <Indicador
          rotulo="Condomínios"
          valor={dados.carteira.condominios}
          detalhe={
            (demonstracao ? `${formatarNumero(demonstracao)} de demonstração, ` : '') +
            pluralizar(dados.carteira.unidades, 'unidade', 'unidades')
          }
        />
        <Indicador
          rotulo="Adesão"
          valor={dados.carteira.adesao}
          formato="percentual"
          detalhe={`${pluralizar(dados.carteira.moradores, 'morador', 'moradores')}, ${formatarNumero(dados.carteira.moradoresComWhatsapp)} com WhatsApp`}
        />
        <Indicador
          rotulo="Diálogos no período"
          valor={dados.uso.dialogos}
          anterior={dados.uso.dialogosPeriodoAnterior}
          rotuloAnterior={contra}
          detalhe={
            dados.uso.por100Unidades === null ? undefined : `${formatarNumero(dados.uso.por100Unidades, 1)} por 100 unidades`
          }
        />
        <Indicador
          rotulo="Taxa de acordo"
          valor={dados.resultado.taxaAcordo}
          formato="percentual"
          anterior={dados.resultado.taxaAcordoPeriodoAnterior}
          rotuloAnterior={contra}
          amostra={dados.resultado.encerrados}
          amostraMinima={AMOSTRA_MINIMA}
          detalhe={
            dados.resultado.encerrados === 0
              ? 'Nenhum encerrado no período'
              : `${formatarNumero(dados.resultado.acordos)} de ${pluralizar(dados.resultado.encerrados, 'encerrado', 'encerrados')}`
          }
        />
        <Indicador
          rotulo="Aceite do convite"
          valor={dados.resultado.taxaAceiteConvite}
          formato="percentual"
          detalhe="Vizinhos que responderam"
        />
        <Indicador
          rotulo="Tempo até o acordo"
          valor={dados.resultado.tempoMedianoAcordoHoras}
          formato="horas"
          melhorQuando="menor"
          detalhe="Mediana, da abertura ao acordo"
        />
      </GradeIndicadores>

      <div className="grid gap-6 xl:grid-cols-3">
        <Section titulo="Precisam de atenção" descricao={resumoAtencao(dados.atencao, dados.criticos.total)} className="xl:col-span-2">
          <Atencao dados={dados} />
        </Section>
        <div className="grid min-w-0 content-start gap-6 md:grid-cols-2 xl:grid-cols-1">
          {comCriticos && criticos}
          <Section titulo="Com o síndico" descricao={`Casos que pedem o síndico, nos últimos ${dias} dias.`}>
            <DescriptionList
              variante="pontilhada"
              itens={[
                { termo: 'Direcionados ao síndico', valor: formatarNumero(dados.sindico.direcionados) },
                { termo: 'Levados após diálogo sem acordo', valor: formatarNumero(dados.sindico.levados) },
                { termo: 'Aguardando o síndico agora', valor: formatarNumero(dados.sindico.aguardandoSindico) },
                {
                  termo: 'Parados há mais de 5 dias',
                  valor: (
                    <span className={dados.sindico.aguardandoMaisDe5Dias > 0 ? 'text-pendente' : undefined}>
                      {formatarNumero(dados.sindico.aguardandoMaisDe5Dias)}
                    </span>
                  ),
                },
              ]}
            />
            <p className="mt-2 text-sm text-muted-foreground">“Parados” conta do último movimento do caso.</p>
          </Section>
          <Section
            titulo="Suporte"
            descricao="Chamados dos síndicos agora."
            acoes={
              <ButtonLink to="/odrcon/suporte" tamanho="sm" variante="discreto" iconeDireita={ArrowRight}>
                Abrir o Suporte
              </ButtonLink>
            }
          >
            <DescriptionList
              variante="pontilhada"
              itens={[
                { termo: 'Abertos ou em atendimento', valor: formatarNumero(dados.suporte.abertos) },
                { termo: 'Não lidos', valor: formatarNumero(dados.suporte.naoLidos) },
                {
                  termo: 'Sem resposta há mais de 48 h',
                  valor: (
                    <span className={dados.suporte.semRespostaMaisDe48h > 0 ? 'text-pendente' : undefined}>
                      {formatarNumero(dados.suporte.semRespostaMaisDe48h)}
                    </span>
                  ),
                },
              ]}
            />
          </Section>
          {!comCriticos && criticos}
        </div>
      </div>

      <div className="grid gap-6 xl:grid-cols-3">
        <Section titulo="Diálogos por mês" descricao="Abertos e encerrados nos últimos 8 meses." className="xl:col-span-2">
          <SerieMensal serie={dados.serie} titulo="Diálogos por mês na carteira" />
        </Section>
        <Section titulo="Etapas dos diálogos" descricao={`Diálogos abertos nos últimos ${dias} dias.`}>
          <Funil dados={dados.funil} titulo={`Etapas dos diálogos abertos nos últimos ${dias} dias`} />
          <p className="mt-2 text-sm text-muted-foreground">
            Acordos na primeira rodada não passam pela proposta da SophIA: por isso pode haver mais acordos do que
            propostas.
          </p>
        </Section>
      </div>
    </Atualizando>
  )
}

/** Esqueleto do Padrão com a mesma grade: seis cartões de indicador, a atenção e a coluna ao lado. */
function CarregandoPadrao() {
  return (
    <div role="status" className="flex flex-col gap-6">
      <span className="sr-only">Carregando a visão geral…</span>
      <GradeIndicadores rotulo="Indicadores da carteira" colunas={6}>
        {/* Diálogos e taxa de acordo têm a variação e o detalhe no rodapé; os outros, só o detalhe. */}
        {[1, 1, 2, 2, 1, 1].map((linhas, i) => (
          <IndicadorEsqueleto key={i} linhasRodape={linhas} />
        ))}
      </GradeIndicadores>
      <div className="grid gap-6 xl:grid-cols-3">
        <CartaoEsqueleto className="xl:col-span-2" classeConteudo="h-96" />
        <CartaoEsqueleto classeConteudo="h-96" />
      </div>
    </div>
  )
}
