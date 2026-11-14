// Galeria das visualizações (rota /_galeria, só em desenvolvimento).
// Cada peça com dados sintéticos, como as páginas as mostram: dentro de cartões brancos (Section)
// sobre o chão, na largura de computador e numa coluna de celular de 360 px. Os indicadores são
// cartões eles mesmos e vão numa grade com gap-4, como no layout "Padrão".

import { useMemo, useState, type ReactNode } from 'react'
import type { Estado } from '@/api/tipos'
import { Section } from '@/components/ui'
import { formatarMesCurto } from '@/lib/formato'
import { ESTADOS, ROTULO_ESTADO, TOM_ESTADO, rotuloCategoriaCritico } from '@/lib/rotulos'
import { ArteLogin } from './ArteLogin'
import { BarrasCategoria } from './BarrasCategoria'
import {
  condominiosExemplo,
  funilExemplo,
  funilVazio,
  predioCasas,
  predioMisto,
  predioMuitosComVoce,
  predioTorres,
  predioTresBlocos,
  predioVazio,
  serieOitoMesesViradaDeAno,
  serieSeisMeses,
  serieUmMes,
} from './dadosExemplo'
import { Fachada } from './Fachada'
import { Funil } from './Funil'
import { Indicador, IndicadorEsqueleto } from './Indicador'
import { RuaDePredios } from './RuaDePredios'
import { SerieMensal } from './SerieMensal'
import { rotuloUnidade } from './util'

function Grupo({ titulo, descricao, children }: { titulo: string; descricao?: ReactNode; children: ReactNode }) {
  return (
    <section className="mt-14 first:mt-0">
      <h2 className="text-xl font-semibold text-balance wrap-break-word text-foreground">{titulo}</h2>
      {descricao && <p className="mt-1 max-w-3xl text-sm text-pretty text-muted-foreground">{descricao}</p>}
      <div className="mt-5 flex flex-col gap-6">{children}</div>
    </section>
  )
}

function Par({ children }: { children: ReactNode }) {
  return <div className="flex flex-col gap-6 xl:flex-row xl:items-start">{children}</div>
}

/** Um cartão de página (Section): título, descrição, a peça e uma nota embaixo. */
function Quadro({
  titulo,
  descricao,
  nota,
  estreito = false,
  className,
  children,
}: {
  titulo: string
  descricao?: ReactNode
  nota?: ReactNode
  estreito?: boolean
  className?: string
  children: ReactNode
}) {
  return (
    <Section
      titulo={titulo}
      descricao={descricao}
      nivel={3}
      className={className ?? (estreito ? 'w-[360px] max-w-full shrink-0' : 'min-w-0 flex-1')}
    >
      {children}
      {nota && <p className="mt-4 text-sm text-muted-foreground">{nota}</p>}
    </Section>
  )
}

const CRITICOS = [
  { categoria: 'recusado', total: 7 },
  { categoria: 'violencia', total: 5 },
  { categoria: 'discriminacao', total: 4 },
  { categoria: 'crime', total: 3 },
  { categoria: 'risco', total: 2 },
  { categoria: 'sexual', total: 1 },
]

const ESTADOS_CONTAGEM: Record<Estado, number> = {
  AGUARDANDO_REQUERIDO_ACEITAR: 6,
  AGUARDANDO_REQUERENTE_AVALIAR: 3,
  AGUARDANDO_REQUERIDO_PROPOSTA: 2,
  ENCERRADO_COM_ACORDO: 41,
  ENCERRADO_SEM_ACORDO: 13,
}

const HISTORICO_ABERTOS = serieSeisMeses.map((p) => ({ rotulo: formatarMesCurto(p.mes), valor: p.abertos }))
const HISTORICO_TAXA = serieSeisMeses.map((p) => ({
  rotulo: formatarMesCurto(p.mes),
  valor: p.acordos + p.semAcordo > 0 ? p.acordos / (p.acordos + p.semAcordo) : null,
}))

/** Os quatro do síndico no layout "Padrão". */
function IndicadoresSindico() {
  return (
    <>
      <Indicador
        rotulo="Diálogos no mês"
        valor={13}
        anterior={10}
        rotuloAnterior="1 a 13 de outubro"
        melhorQuando="neutro"
        historico={HISTORICO_ABERTOS}
      />
      <Indicador rotulo="Em andamento" valor={9} detalhe="Abertos agora, de qualquer mês" />
      <Indicador
        rotulo="Taxa de acordo"
        formato="percentual"
        valor={0}
        anterior={0.23}
        rotuloAnterior="1 a 13 de outubro"
        historico={HISTORICO_TAXA}
        detalhe="Nenhum diálogo encerrado no mês"
      />
      <Indicador rotulo="Com você" valor={4} detalhe="O mais antigo espera há 9 dias" />
    </>
  )
}

/** Os seis da ODRCon no layout "Padrão". */
function IndicadoresOdrcon() {
  return (
    <>
      <Indicador rotulo="Condomínios" valor={11} detalhe="10 de demonstração, 1.060 unidades" />
      <Indicador rotulo="Adesão" valor={0.73} formato="percentual" detalhe="886 moradores, 702 com WhatsApp" />
      <Indicador
        rotulo="Diálogos no período"
        valor={106}
        anterior={92}
        rotuloAnterior="30 dias anteriores"
        detalhe="10,0 por 100 unidades"
      />
      <Indicador
        rotulo="Taxa de acordo"
        valor={0.71}
        formato="percentual"
        anterior={0.52}
        rotuloAnterior="30 dias anteriores"
        detalhe="35 de 49 encerrados"
      />
      <Indicador rotulo="Aceite do convite" valor={0.94} formato="percentual" detalhe="Vizinhos que responderam" />
      <Indicador
        rotulo="Tempo até o acordo"
        valor={79}
        formato="horas"
        anterior={52}
        rotuloAnterior="30 dias anteriores"
        melhorQuando="menor"
        detalhe="Mediana, da abertura ao acordo"
      />
    </>
  )
}

export default function Galeria() {
  const torres = useMemo(predioTorres, [])
  const tresBlocos = useMemo(predioTresBlocos, [])
  const muitosComVoce = useMemo(predioMuitosComVoce, [])
  const casas = useMemo(predioCasas, [])
  const misto = useMemo(predioMisto, [])
  const vazio = useMemo(predioVazio, [])
  const condominios = useMemo(condominiosExemplo, [])
  const [selecionada, setSelecionada] = useState<string | undefined>('A-1203')
  const [casaSelecionada, setCasaSelecionada] = useState<string | undefined>()
  const [condominio, setCondominio] = useState<string | null>(null)

  return (
    <main className="mx-auto max-w-[1176px] px-4 py-8 sm:px-8">
      <header className="mb-10 max-w-3xl">
        <h1 className="text-2xl font-semibold text-balance wrap-break-word text-foreground">Galeria das visualizações</h1>
        <p className="mt-1 text-sm text-pretty text-muted-foreground">
          As peças de components/viz com dados sintéticos de demonstração, dentro de cartões como nas páginas, na
          largura de computador (até 1112 px, a do painel com a barra aberta) e numa coluna de celular de 360 px. Passe o
          mouse, toque ou use Tab e as setas.
        </p>
      </header>

      <Grupo
        titulo="Indicadores"
        descricao="O layout Padrão põe os cartões numa grade com gap-4: quatro no síndico, seis na ODRCon."
      >
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <IndicadoresSindico />
        </div>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <IndicadoresOdrcon />
        </div>
        {/* Duas colunas só a partir de 24rem: com letra grande a 320 px, uma coluna. */}
        <div className="grid grid-cols-1 gap-4 min-[24rem]:grid-cols-2 sm:grid-cols-3 xl:grid-cols-6">
          <IndicadoresOdrcon />
        </div>
        {/* Os cinco do detalhe do condomínio: dois sem variação nem detalhe fecham no número. */}
        <div className="grid grid-cols-1 gap-4 min-[24rem]:grid-cols-2 sm:grid-cols-3 xl:grid-cols-5">
          <Indicador rotulo="Adesão" valor={0.88} formato="percentual" detalhe="158 de 180 unidades com morador" />
          <Indicador rotulo="Diálogos em 30 dias" valor={25} detalhe="13,9 por 100 unidades" />
          <Indicador rotulo="Acordo em 90 dias" valor={0.84} formato="percentual" />
          <Indicador rotulo="Aguardando o síndico" valor={3} melhorQuando="menor" detalhe="Síndico acessou agora" />
          <Indicador rotulo="Chamados abertos" valor={2} melhorQuando="menor" />
        </div>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <IndicadorEsqueleto />
          <IndicadorEsqueleto />
          <IndicadorEsqueleto linhasRodape={2} />
          <IndicadorEsqueleto linhasRodape={0} />
        </div>
        <Par>
          <Quadro
            titulo="Adesão"
            descricao="Dentro de um cartão o indicador vira bloco: nunca cartão dentro de cartão."
          >
            <div className="flex flex-col gap-5">
              <Indicador
                rotulo="Unidades com morador cadastrado"
                formato="percentual"
                valor={0.84}
                detalhe="121 de 144 unidades"
              />
              <Indicador rotulo="Moradores com WhatsApp" formato="percentual" valor={0.92} detalhe="128 de 139 moradores" />
              <Indicador
                rotulo="Moradores que já usaram a SophIA"
                formato="percentual"
                valor={0.41}
                anterior={0.36}
                rotuloAnterior="outubro"
                detalhe="57 de 139 moradores"
              />
            </div>
          </Quadro>
          <Quadro titulo="Linha: o mês em números" estreito>
            <div className="flex flex-col gap-3">
              <Indicador
                variante="linha"
                rotulo="Abertos"
                valor={13}
                anterior={10}
                rotuloAnterior="outubro"
                melhorQuando="neutro"
              />
              <Indicador variante="linha" rotulo="Acordos" valor={8} anterior={4} rotuloAnterior="outubro" />
              <Indicador
                variante="linha"
                rotulo="Sem acordo"
                valor={2}
                anterior={4}
                rotuloAnterior="outubro"
                melhorQuando="menor"
              />
              <Indicador variante="linha" rotulo="Tempo mediano até o acordo" valor={null} formato="horas" />
            </div>
          </Quadro>
          <div className="flex w-[360px] max-w-full shrink-0 flex-col gap-4">
            <Indicador
              rotulo="Diálogos na carteira"
              valor={1284}
              anterior={1284}
              historico={[
                { rotulo: 'jun', valor: 980 },
                { rotulo: 'jul', valor: 1104 },
                { rotulo: 'ago', valor: 0 },
                { rotulo: 'set', valor: 1210 },
                { rotulo: 'out', valor: 1284 },
                { rotulo: 'nov', valor: 1284 },
              ]}
            />
            <Indicador rotulo="Casos críticos" valor={2} anterior={0} rotuloAnterior="outubro" melhorQuando="menor" />
          </div>
        </Par>
      </Grupo>

      <Grupo titulo="Fachada: torres">
        <Par>
          <Quadro
            titulo="O prédio"
            descricao="Blocos A e B, 15 andares com 4 finais. Clique numa janela para selecionar."
            nota={
              selecionada ? (
                <span id="galeria-unidade-escolhida">
                  Selecionada: {rotuloUnidade(selecionada)}.{' '}
                  <button type="button" className="underline" onClick={() => setSelecionada(undefined)}>
                    Limpar seleção
                  </button>
                </span>
              ) : (
                'Nenhuma unidade selecionada.'
              )
            }
          >
            <Fachada
              predio={torres}
              unidadeSelecionada={selecionada}
              idPainelUnidade="galeria-unidade-escolhida"
              aoSelecionarUnidade={(u) => setSelecionada((atual) => (atual === u.nome ? undefined : u.nome))}
            />
          </Quadro>
          <Quadro titulo="Celular" estreito>
            <Fachada predio={torres} />
          </Quadro>
        </Par>
        <Par>
          <Quadro titulo="Torre sem bloco" descricao="8 andares com 6 finais, muitos casos com o síndico.">
            <Fachada predio={muitosComVoce} />
          </Quadro>
          <Quadro titulo="Compacta, vista pela ODRCon" estreito>
            <Fachada predio={torres} compacta area="odrcon" />
          </Quadro>
        </Par>
        <Par>
          <Quadro
            titulo="Três blocos"
            descricao="Casos com o síndico só nos blocos B e C. Na coluna estreita, a fachada abre no bloco B."
          >
            <Fachada predio={tresBlocos} />
          </Quadro>
          <Quadro titulo="Três blocos no celular" estreito>
            <Fachada predio={tresBlocos} />
          </Quadro>
        </Par>
      </Grupo>

      <Grupo titulo="Fachada: casas e unidades fora do padrão">
        <Par>
          <Quadro
            titulo="Condomínio de 40 casas"
            nota={casaSelecionada ? `Selecionada: ${casaSelecionada}.` : 'Clique numa casa para selecionar.'}
          >
            <Fachada
              predio={casas}
              unidadeSelecionada={casaSelecionada}
              aoSelecionarUnidade={(u) => setCasaSelecionada((atual) => (atual === u.nome ? undefined : u.nome))}
            />
          </Quadro>
          <Quadro titulo="Celular" estreito>
            <Fachada predio={casas} />
          </Quadro>
        </Par>
        <Par>
          <Quadro titulo="Misto" descricao="Bloco, casas e outras unidades (escolhíveis).">
            <Fachada predio={misto} aoSelecionarUnidade={() => undefined} />
          </Quadro>
          <Quadro titulo="Sem unidades cadastradas" estreito>
            <Fachada predio={vazio} />
          </Quadro>
        </Par>
      </Grupo>

      <Grupo titulo="Rua de prédios">
        <Quadro
          titulo="Carteira com 12 condomínios"
          descricao="Um com adesão 0%, um sem unidades, um sem a marca de demonstração."
          nota={condominio ? `Abrir condomínio ${condominio}` : 'Clique num prédio para abrir.'}
          className="min-w-0"
        >
          <RuaDePredios condominios={condominios} aoSelecionar={setCondominio} />
        </Quadro>
        <Par>
          <Quadro
            titulo="Quatro condomínios, com links"
            nota="Cada prédio é um link para /odrcon/condominios/:id (Ctrl ou ⌘ abre em outra aba)."
          >
            <RuaDePredios condominios={condominios.slice(0, 4)} linkPara={(id) => `/odrcon/condominios/${id}`} />
          </Quadro>
          <Quadro titulo="Celular" estreito>
            <RuaDePredios condominios={condominios} />
          </Quadro>
        </Par>
      </Grupo>

      <Grupo titulo="Diálogos por mês">
        <Par>
          <Quadro titulo="Diálogos por mês" descricao="Seis meses, um mês sem abertos.">
            <SerieMensal serie={serieSeisMeses} />
          </Quadro>
          <Quadro titulo="Celular" estreito>
            <SerieMensal serie={serieSeisMeses} />
          </Quadro>
        </Par>
        <Par>
          <Quadro titulo="Diálogos por mês na carteira" descricao="Oito meses, virada de ano e um mês zerado.">
            <SerieMensal serie={serieOitoMesesViradaDeAno} titulo="Diálogos por mês na carteira" />
          </Quadro>
          <Quadro titulo="Um mês só" estreito>
            <SerieMensal serie={serieUmMes} />
          </Quadro>
        </Par>
      </Grupo>

      <Grupo titulo="Funil e categorias">
        <Par>
          <Quadro titulo="Etapas dos diálogos" descricao="Diálogos abertos nos últimos 30 dias.">
            <Funil dados={funilExemplo} />
          </Quadro>
          <Quadro titulo="Celular" estreito>
            <Funil dados={funilExemplo} />
          </Quadro>
        </Par>
        <Par>
          <Quadro titulo="Casos críticos por categoria">
            <BarrasCategoria
              titulo="Casos críticos por categoria"
              itens={CRITICOS.map((c) => ({ rotulo: rotuloCategoriaCritico(c.categoria), valor: c.total }))}
            />
          </Quadro>
          <Quadro titulo="Casos por situação" descricao="Na ordem do fluxo." estreito>
            <BarrasCategoria
              titulo="Casos por situação"
              ordenar={false}
              mostrarPercentual
              itens={ESTADOS.map((e) => ({ rotulo: ROTULO_ESTADO[e], valor: ESTADOS_CONTAGEM[e], tom: TOM_ESTADO[e] }))}
            />
          </Quadro>
        </Par>
        <Par>
          <Quadro titulo="Funil sem diálogos">
            <Funil dados={funilVazio} />
          </Quadro>
          <Quadro titulo="Categorias vazias" estreito>
            <BarrasCategoria titulo="Casos críticos por categoria" itens={[]} vazio="Nenhum caso crítico no período." />
          </Quadro>
        </Par>
        <Par>
          <Quadro
            titulo="Poucos casos"
            descricao="Dois e um: a barra cheia vale pelo menos 10, então nenhuma ocupa a largura toda."
          >
            <BarrasCategoria
              titulo="Casos críticos por categoria"
              itens={[
                { rotulo: rotuloCategoriaCritico('violencia'), valor: 2 },
                { rotulo: rotuloCategoriaCritico('risco'), valor: 1 },
              ]}
            />
          </Quadro>
          <Quadro titulo="Uma categoria só" descricao="Sem barra: fica o número." estreito>
            <BarrasCategoria
              titulo="Casos críticos por categoria"
              itens={[{ rotulo: rotuloCategoriaCritico('violencia'), valor: 1 }]}
            />
          </Quadro>
        </Par>
      </Grupo>

      <Grupo titulo="Arte do login">
        <Par>
          <div className="sobre-placa h-[340px] min-w-0 flex-1 rounded-xl p-6">
            <ArteLogin area="sindico" />
          </div>
          <div className="sobre-placa h-[340px] min-w-0 flex-1 rounded-xl p-6">
            <ArteLogin area="odrcon" />
          </div>
        </Par>
      </Grupo>
    </main>
  )
}
