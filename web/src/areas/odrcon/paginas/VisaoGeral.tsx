import { ArrowRight, CircleCheck } from 'lucide-react'
import type { ReactNode } from 'react'
import { useCondominios, useVisaoGeral } from '@/api/odrcon'
import type { PeriodoDias, VisaoGeral as Dados } from '@/api/tipos'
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
import { BarrasCategoria, Funil, Indicador, RuaDePredios, SerieMensal } from '@/components/viz'
import { cx } from '@/lib/cx'
import { formatarHoras, formatarNumero, formatarPercentual, pluralizar } from '@/lib/formato'
import { rotuloCategoriaCritico } from '@/lib/rotulos'
import { useFiltrosUrl } from '@/lib/url'
import { useVisual } from '@/lib/visual'
import { ListaAtencao } from '../componentes/atencao'
import { SeletorPeriodo, paraPeriodo } from '../componentes/comum'
import { TabelaCondominios } from '../componentes/TabelaCondominios'
import { Variacao } from '../componentes/Variacao'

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
        acoes={<SeletorPeriodo valor={dias} aoMudar={(d) => mudar({ dias: String(d) })} />}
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

// ───────────── Prédio: a rua, o que precisa de atenção, os números e a tabela ─────────────

function LayoutPredio({ dados, dias, consulta }: PropsLayout) {
  const condominios = useCondominios()
  // Os totais somam os condomínios de demonstração: a conta deles vai junto dos números.
  const demonstracao = condominios.data?.filter((c) => c.demo).length

  return (
    <>
      <section aria-label={rotuloRua(condominios.data?.length, demonstracao)} className="mb-10">
        {condominios.isPending ? (
          <div role="status" className="flex h-64 items-end gap-6 border-b border-fio pb-1">
            <span className="sr-only">Carregando a rua de prédios…</span>
            {['h-32', 'h-44', 'h-28', 'h-56', 'h-36', 'h-48', 'h-28', 'h-40'].map((altura, i) => (
              <Skeleton key={i} className={cx('w-14 shrink-0', altura)} />
            ))}
          </div>
        ) : condominios.isError ? (
          <ErrorState erro={condominios.error} aoTentarDeNovo={() => void condominios.refetch()} />
        ) : (
          <RuaDePredios condominios={condominios.data} linkPara={(id) => `/odrcon/condominios/${id}`} />
        )}
      </section>

      {consulta.isError ? (
        <ErrorState erro={consulta.error} aoTentarDeNovo={() => void consulta.refetch()} className="mb-10" />
      ) : (
        <Atualizando ativo={consulta.isPlaceholderData} className="mb-12 grid gap-x-12 gap-y-10 lg:grid-cols-2">
          <Section
            titulo="Precisam de atenção"
            descricao={dados ? descricaoAtencao(dados) : 'Condomínios que levantaram a bandeira.'}
          >
            {!dados ? <SkeletonTexto linhas={5} /> : <Atencao dados={dados} />}
          </Section>
          <Section titulo="Em números" descricao={`Últimos ${dias} dias, comparados aos ${dias} dias anteriores.`}>
            {!dados ? (
              <SkeletonTexto linhas={9} />
            ) : (
              <DescriptionList variante="pontilhada" itens={numerosDaCarteira(dados, dias, demonstracao)} />
            )}
          </Section>
        </Atualizando>
      )}

      <Section titulo="Condomínios" descricao="Ordene, busque ou mostre só os que precisam de atenção.">
        <TabelaCondominios />
      </Section>
    </>
  )
}

/** Nome da região da rua: quantos condomínios e, deles, quantos são de demonstração. */
function rotuloRua(total: number | undefined, demonstracao: number | undefined): string {
  if (total === undefined) return 'Rua de prédios: os condomínios da carteira'
  const demo = demonstracao ? `, ${formatarNumero(demonstracao)} de demonstração` : ''
  return `Rua de prédios: ${pluralizar(total, 'condomínio', 'condomínios')} da carteira${demo}`
}

function descricaoAtencao(dados: Dados): string {
  return dados.atencao.length === 0
    ? 'Nenhum condomínio levantou a bandeira.'
    : `${pluralizar(dados.atencao.length, 'condomínio levantou', 'condomínios levantaram')} a bandeira.`
}

function Atencao({ dados, compacta }: { dados: Dados; compacta?: boolean | 'celular' }) {
  if (dados.atencao.length === 0) {
    return (
      <EmptyState
        compacto
        icone={CircleCheck}
        titulo="Tudo em ordem"
        descricao="Nenhum condomínio parado, com adesão ou acordo baixos, casos esperando o síndico ou chamados sem resposta."
      />
    )
  }
  return <ListaAtencao itens={dados.atencao} compacta={compacta} />
}

/**
 * Valor com uma linha de apoio embaixo, os dois à direita. Numa coluna estreita (celular) só a
 * linha de apoio quebra, em linhas equilibradas; o número fica inteiro.
 */
function Valor({ children, abaixo }: { children: ReactNode; abaixo?: ReactNode }) {
  return (
    <span className="flex flex-col items-end text-right">
      <span className="whitespace-nowrap">{children}</span>
      {abaixo && <span className="max-w-full text-sm font-normal text-balance text-tinta-2">{abaixo}</span>}
    </span>
  )
}

function numerosDaCarteira(d: Dados, dias: PeriodoDias, demonstracao: number | undefined): ItemDescricao[] {
  const contra = `${dias} dias anteriores`
  return [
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
            <Variacao
              valor={d.resultado.taxaAcordo}
              anterior={d.resultado.taxaAcordoPeriodoAnterior}
              formato="percentual"
              contra={contra}
            />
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
    { termo: 'Casos críticos', valor: formatarNumero(d.criticos.total) },
    {
      termo: 'Chamados sem resposta há mais de 48 h',
      valor: (
        <Valor abaixo={pluralizar(d.suporte.naoLidos, 'não lido', 'não lidos')}>{formatarNumero(d.suporte.semRespostaMaisDe48h)}</Valor>
      ),
    },
  ]
}

// ───────────── Padrão: indicadores, gráficos e listas ─────────────

function LayoutPadrao({ dados, dias, consulta }: PropsLayout) {
  // Os totais somam os condomínios de demonstração: a conta deles vai junto dos números (como no Prédio).
  const condominios = useCondominios()
  const demonstracao = condominios.data?.filter((c) => c.demo).length
  if (consulta.isError) return <ErrorState erro={consulta.error} aoTentarDeNovo={() => void consulta.refetch()} />
  if (!dados) return <CarregandoPadrao />
  const contra = `${dias} dias anteriores`

  return (
    <Atualizando ativo={consulta.isPlaceholderData}>
      <section aria-label="Indicadores da carteira">
        <div className="grid grid-cols-2 gap-x-6 gap-y-6 border-b border-fio pb-6 sm:grid-cols-3 xl:grid-cols-6">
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
            detalhe={`${formatarNumero(dados.resultado.acordos)} de ${pluralizar(dados.resultado.encerrados, 'encerrado', 'encerrados')}`}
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
        </div>
      </section>

      <div className="mt-12 grid gap-x-10 gap-y-12 xl:grid-cols-3">
        <Section titulo="Diálogos por mês" descricao="Abertos e encerrados nos últimos 8 meses." className="xl:col-span-2">
          <SerieMensal serie={dados.serie} titulo="Diálogos por mês na carteira" />
        </Section>
        <Section titulo="Etapas dos diálogos" descricao={`Diálogos abertos nos últimos ${dias} dias.`}>
          <Funil dados={dados.funil} titulo={`Etapas dos diálogos abertos nos últimos ${dias} dias`} />
          <p className="mt-2 text-sm text-tinta-2">
            Acordos na primeira rodada não passam pela proposta da SophIA: por isso pode haver mais acordos do que
            propostas.
          </p>
        </Section>
      </div>

      <div className="mt-12 grid gap-x-10 gap-y-12 xl:grid-cols-3 xl:items-start">
        <Section titulo="Precisam de atenção" descricao={descricaoAtencao(dados)}>
          {/* Coluna de um terço no computador: a marca de demonstração fica só no ícone. */}
          <Atencao dados={dados} compacta />
        </Section>
        <div className="grid min-w-0 gap-x-10 gap-y-12 md:grid-cols-2 xl:col-span-2">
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
          <p className="mt-2 text-sm text-tinta-2">“Parados” conta do último movimento do caso.</p>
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
        <Section
          titulo="Casos críticos"
          descricao="Encerrados pela SophIA por segurança no período. Só a categoria e a contagem; o relato não aparece."
          className="md:col-span-2"
        >
          <BarrasCategoria
            titulo={`Casos críticos por categoria nos últimos ${dias} dias`}
            itens={dados.criticos.porCategoria.map((c) => ({
              chave: c.categoria,
              rotulo: rotuloCategoriaCritico(c.categoria),
              valor: c.total,
            }))}
            vazio="Nenhum caso crítico no período."
          />
        </Section>
        </div>
      </div>
    </Atualizando>
  )
}

function CarregandoPadrao() {
  return (
    <div role="status">
      <span className="sr-only">Carregando a visão geral…</span>
      <div className="grid grid-cols-2 gap-6 border-b border-fio pb-6 sm:grid-cols-3 xl:grid-cols-6">
        {Array.from({ length: 6 }, (_, i) => (
          <div key={i} className="flex flex-col gap-2">
            <Skeleton className="h-4 w-24" />
            <Skeleton className="h-8 w-16" />
          </div>
        ))}
      </div>
      <div className="mt-12 grid gap-10 xl:grid-cols-3">
        <Skeleton className="h-64 w-full xl:col-span-2" />
        <Skeleton className="h-64 w-full" />
      </div>
    </div>
  )
}
