// Galeria das visualizações (rota /_galeria, só em desenvolvimento).
// Cada peça com dados sintéticos, na largura de computador e numa coluna de celular.

import { useMemo, useState, type ReactNode } from 'react'
import type { Estado } from '@/api/tipos'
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
  predioVazio,
  serieOitoMesesViradaDeAno,
  serieSeisMeses,
  serieUmMes,
} from './dadosExemplo'
import { Fachada } from './Fachada'
import { Funil } from './Funil'
import { Indicador } from './Indicador'
import { RuaDePredios } from './RuaDePredios'
import { SerieMensal } from './SerieMensal'
import { rotuloUnidade } from './util'

function Secao({ titulo, children }: { titulo: string; children: ReactNode }) {
  return (
    <section className="mt-12 first:mt-0">
      <h2 className="mb-4 text-lg font-semibold text-tinta">{titulo}</h2>
      <div className="flex flex-col gap-6">{children}</div>
    </section>
  )
}

function Par({ children }: { children: ReactNode }) {
  return <div className="flex flex-col gap-6 xl:flex-row xl:items-start">{children}</div>
}

function Quadro({
  titulo,
  nota,
  estreito = false,
  children,
}: {
  titulo: string
  nota?: ReactNode
  estreito?: boolean
  children: ReactNode
}) {
  return (
    <div
      className={
        estreito
          ? 'w-[360px] max-w-full shrink-0 rounded-md border border-fio bg-superficie p-4'
          : 'min-w-0 flex-1 rounded-md border border-fio bg-superficie p-4 sm:p-5'
      }
    >
      <h3 className="mb-4 text-sm font-semibold text-tinta-2">{titulo}</h3>
      {children}
      {nota && <p className="mt-4 text-xs text-tinta-2">{nota}</p>}
    </div>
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

export default function Galeria() {
  const torres = useMemo(predioTorres, [])
  const muitosComVoce = useMemo(predioMuitosComVoce, [])
  const casas = useMemo(predioCasas, [])
  const misto = useMemo(predioMisto, [])
  const vazio = useMemo(predioVazio, [])
  const condominios = useMemo(condominiosExemplo, [])
  const [selecionada, setSelecionada] = useState<string | undefined>('A-1203')
  const [casaSelecionada, setCasaSelecionada] = useState<string | undefined>()
  const [condominio, setCondominio] = useState<string | null>(null)

  return (
    <main className="mx-auto max-w-[1360px] px-4 py-8 sm:px-8">
      <header className="mb-10 max-w-3xl">
        <h1 className="text-2xl font-semibold text-tinta">Galeria das visualizações</h1>
        <p className="mt-1 text-sm text-tinta-2">
          As peças de components/viz com dados sintéticos de demonstração, na largura de computador e numa coluna de
          celular de 360 px. Passe o mouse, toque ou use Tab e as setas.
        </p>
      </header>

      <Secao titulo="Fachada: torres">
        <Par>
          <Quadro
            titulo="Blocos A e B, 15 andares com 4 finais (clique numa janela para selecionar)"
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
          <Quadro titulo="Torre sem bloco, 8 andares com 6 finais, muitos casos com o síndico">
            <Fachada predio={muitosComVoce} />
          </Quadro>
          <Quadro titulo="Compacta, vista pela ODRCon" estreito>
            <Fachada predio={torres} compacta area="odrcon" />
          </Quadro>
        </Par>
      </Secao>

      <Secao titulo="Fachada: casas e unidades fora do padrão">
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
          <Quadro titulo="Misto: bloco, casas e outras unidades">
            <Fachada predio={misto} />
          </Quadro>
          <Quadro titulo="Sem unidades cadastradas" estreito>
            <Fachada predio={vazio} />
          </Quadro>
        </Par>
      </Secao>

      <Secao titulo="Rua de prédios">
        <Quadro
          titulo="Carteira com 12 condomínios (um com adesão 0%, um sem unidades, um sem a marca de demonstração)"
          nota={condominio ? `Abrir condomínio ${condominio}` : 'Clique num prédio para abrir.'}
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
      </Secao>

      <Secao titulo="Diálogos por mês">
        <Par>
          <Quadro titulo="Seis meses, um mês sem abertos">
            <SerieMensal serie={serieSeisMeses} />
          </Quadro>
          <Quadro titulo="Celular" estreito>
            <SerieMensal serie={serieSeisMeses} />
          </Quadro>
        </Par>
        <Par>
          <Quadro titulo="Oito meses, virada de ano e um mês zerado">
            <SerieMensal serie={serieOitoMesesViradaDeAno} titulo="Diálogos por mês na carteira" />
          </Quadro>
          <Quadro titulo="Um mês só" estreito>
            <SerieMensal serie={serieUmMes} />
          </Quadro>
        </Par>
      </Secao>

      <Secao titulo="Funil e categorias">
        <Par>
          <Quadro titulo="Funil dos últimos 30 dias">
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
          <Quadro titulo="Casos por situação (ordem do fluxo)" estreito>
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
      </Secao>

      <Secao titulo="Indicadores">
        <Par>
          <Quadro titulo="Bloco">
            <div className="grid gap-x-10 gap-y-7 sm:grid-cols-2 lg:grid-cols-3">
              <Indicador
                rotulo="Diálogos abertos em novembro"
                valor={13}
                anterior={10}
                rotuloAnterior="outubro"
                melhorQuando="neutro"
                historico={HISTORICO_ABERTOS}
              />
              <Indicador
                rotulo="Taxa de acordo"
                valor={0.8}
                formato="percentual"
                anterior={0.5}
                rotuloAnterior="outubro"
                detalhe="8 acordos em 10 encerrados"
              />
              <Indicador
                rotulo="Tempo mediano até o acordo"
                valor={31}
                formato="horas"
                anterior={52}
                rotuloAnterior="outubro"
                melhorQuando="menor"
              />
              <Indicador rotulo="Casos críticos" valor={2} anterior={0} rotuloAnterior="outubro" melhorQuando="menor" />
              <Indicador rotulo="Adesão" valor={0.62} formato="percentual" detalhe="74 de 120 unidades com morador" />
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
              <Indicador
                variante="linha"
                rotulo="Taxa de acordo"
                valor={0.8}
                formato="percentual"
                anterior={0.5}
                rotuloAnterior="outubro"
              />
              <Indicador variante="linha" rotulo="Tempo mediano até o acordo" valor={null} formato="horas" />
            </div>
          </Quadro>
        </Par>
      </Secao>

      <Secao titulo="Arte do login">
        <Par>
          <div className="sobre-placa h-[340px] min-w-0 flex-1 rounded-md p-6">
            <ArteLogin area="sindico" />
          </div>
          <div className="sobre-placa h-[340px] min-w-0 flex-1 rounded-md p-6">
            <ArteLogin area="odrcon" />
          </div>
        </Par>
      </Secao>
    </main>
  )
}
