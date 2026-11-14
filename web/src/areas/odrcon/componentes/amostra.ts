// Números honestos: uma taxa de acordo com 1 ou 2 diálogos encerrados não diz nada (0% ou 100%
// com um caso). Abaixo de AMOSTRA_MINIMA encerrados a tela mostra a contagem ("0 de 1") ou "—",
// nunca a taxa sozinha.
//
// A API não manda quantos diálogos cada condomínio encerrou em 90 dias, só a taxa. O que dá para
// saber sem adivinhar:
// - pela regra do servidor: o motivo "Acordo abaixo de 50% em 90 dias" só aparece com pelo menos
//   5 encerrados, então uma taxa abaixo de 50% sem esse motivo veio de menos de 5;
// - no detalhe do condomínio, pela série mensal (encerramentos por mês, no fuso de Sergipe): a
//   conta é exata quando o mês em que a janela de 90 dias começa não teve encerramento, e um
//   intervalo nos outros casos.

import type { CondominioLinha, PontoSerie } from '@/api/tipos'
import { diaNoFuso, formatarNumero, formatarPercentual, pluralizar } from '@/lib/formato'

/** A mesma de "Acordo abaixo de 50%" no servidor e da amostra mínima do Indicador. */
export const AMOSTRA_MINIMA = 5

const DIA = 86_400_000

export interface AmostraAcordo {
  /** Menos de AMOSTRA_MINIMA encerrados em 90 dias (certeza; false também quando não dá para saber). */
  poucos: boolean
  /** Encerrados e acordos em 90 dias, quando a conta é exata. */
  encerrados: number | null
  acordos: number | null
}

const SEM_AMOSTRA: AmostraAcordo = { poucos: false, encerrados: null, acordos: null }

/** Pela regra do motivo: taxa abaixo de 50% sem "Acordo abaixo de 50%" ⇒ menos de 5 encerrados. */
function poucosPelaRegra(linha: CondominioLinha): boolean {
  const taxa = linha.taxaAcordo90d
  return taxa !== null && taxa < 0.5 && !linha.motivosAtencao.some((m) => /^acordo abaixo/i.test(m))
}

/** Encerrados (e acordos) nos últimos 90 dias pela série mensal: exato ou só um intervalo. */
function pelaSerie(serie: PontoSerie[], agora: number): { minimo: number; maximo: number; acordos: number | null } | null {
  // A janela do servidor: de 00:00 de (hoje − 89 dias) até agora, no fuso de Sergipe.
  const inicio = diaNoFuso(new Date(agora - 89 * DIA))
  if (!inicio) return null
  const mesInicio = inicio.slice(0, 7)
  const doPrimeiroDia = inicio.endsWith('-01')
  const primeiroDaSerie = serie[0]?.mes
  // A série precisa alcançar o mês em que a janela começa.
  if (!primeiroDaSerie || primeiroDaSerie > mesInicio) return null
  let dentro = 0
  let acordosDentro = 0
  let doMesDoInicio = 0
  for (const ponto of serie) {
    const encerrados = ponto.acordos + ponto.semAcordo
    if (ponto.mes > mesInicio || (ponto.mes === mesInicio && doPrimeiroDia)) {
      dentro += encerrados
      acordosDentro += ponto.acordos
    } else if (ponto.mes === mesInicio) {
      doMesDoInicio = encerrados
    }
  }
  return { minimo: dentro, maximo: dentro + doMesDoInicio, acordos: doMesDoInicio === 0 ? acordosDentro : null }
}

/**
 * Quanto sustenta a taxa de acordo em 90 dias de um condomínio. Com a série (detalhe do
 * condomínio), a contagem exata quando dá; sem ela (tabela), só a regra do motivo.
 */
export function amostraAcordo90d(linha: CondominioLinha, serie?: PontoSerie[], agora = Date.now()): AmostraAcordo {
  if (linha.taxaAcordo90d === null) return SEM_AMOSTRA
  const conta = serie ? pelaSerie(serie, agora) : null
  if (conta && conta.minimo === conta.maximo) {
    return { poucos: conta.minimo < AMOSTRA_MINIMA, encerrados: conta.minimo, acordos: conta.acordos }
  }
  const poucos = poucosPelaRegra(linha) || (conta !== null && conta.maximo < AMOSTRA_MINIMA)
  return { poucos, encerrados: null, acordos: null }
}

/** A taxa de acordo em 90 dias que a tabela pode ordenar: some quando sustentada por poucos casos. */
export function taxaAcordoConfiavel(linha: CondominioLinha): number | null {
  return poucosPelaRegra(linha) ? null : linha.taxaAcordo90d
}

/**
 * Texto da taxa de acordo em 90 dias: "71%"; com poucos casos, "0 de 1 encerrado" (acordos de
 * encerrados) quando a conta é exata e "—" quando não é. `curto` (tabela) e `longo` (lista do
 * detalhe) dizem por quê; `frase` junta os dois, para o rodapé do indicador.
 */
export function textoAcordo90d(
  amostra: AmostraAcordo,
  taxa: number | null,
): { valor: string; curto: string | null; longo: string | null; frase: string | null } {
  if (!amostra.poucos) return { valor: formatarPercentual(taxa), curto: null, longo: null, frase: null }
  const motivo = 'poucos casos para uma taxa'
  if (amostra.encerrados !== null && amostra.acordos !== null) {
    const valor = `${formatarNumero(amostra.acordos)} de ${pluralizar(amostra.encerrados, 'encerrado', 'encerrados')}`
    return { valor, curto: 'poucos\u00a0casos', longo: motivo, frase: `${valor}: ${motivo}` }
  }
  const menos = `menos de ${AMOSTRA_MINIMA} encerrados`
  return { valor: '—', curto: 'poucos\u00a0casos', longo: `${menos}: ${motivo}`, frase: `Menos de ${AMOSTRA_MINIMA} encerrados: ${motivo}` }
}
