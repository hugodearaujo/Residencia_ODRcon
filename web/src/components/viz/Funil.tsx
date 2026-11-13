// Funil do período: abertos → responderam → chegaram à proposta → acordos.
// Rampa ordinal de um só azul (a ordem das etapas aparece na cor), valor na ponta da barra
// e percentual sobre os abertos. Acordos podem vir sem proposta da SophIA (acordo na
// primeira rodada), então a conversão "da etapa anterior" só aparece quando faz sentido.

import type { CSSProperties } from 'react'
import type { VisaoGeral } from '@/api/tipos'
import { formatarNumero, formatarPercentual, pluralizar } from '@/lib/formato'
import { cx } from '@/lib/cx'
import { BarrasHorizontais, type LinhaBarra } from './BarrasHorizontais'
import { TabelaDados } from './TabelaDados'
import './viz.css'

export type DadosFunil = VisaoGeral['funil']

export interface FunilProps {
  dados: DadosFunil
  /** Nome do gráfico para o leitor de tela e a tabela. */
  titulo?: string
  className?: string
}

const ETAPAS: { chave: keyof DadosFunil; rotulo: string; cor: string; verbo: string }[] = [
  { chave: 'abertos', rotulo: 'Abertos', cor: 'var(--vz-ordinal-1)', verbo: 'abertos' },
  { chave: 'responderam', rotulo: 'Responderam', cor: 'var(--vz-ordinal-2)', verbo: 'em que a outra parte respondeu' },
  {
    chave: 'chegaramAProposta',
    rotulo: 'Chegaram à proposta',
    cor: 'var(--vz-ordinal-3)',
    verbo: 'que chegaram à proposta da SophIA',
  },
  { chave: 'acordos', rotulo: 'Acordos', cor: 'var(--vz-ordinal-4)', verbo: 'com acordo' },
]

function fracao(parte: number, todo: number): number | null {
  return todo > 0 ? parte / todo : null
}

export function Funil({ dados, titulo = 'Funil dos diálogos no período', className }: FunilProps) {
  const abertos = dados.abertos
  const linhas: LinhaBarra[] = ETAPAS.map((etapa, i) => {
    const valor = dados[etapa.chave]
    const anterior = i > 0 ? dados[ETAPAS[i - 1].chave] : null
    const dosAbertos = i > 0 ? fracao(valor, abertos) : null
    const daAnterior = anterior !== null && valor <= anterior ? fracao(valor, anterior) : null
    return {
      chave: etapa.chave,
      rotulo: etapa.rotulo,
      valor,
      cor: etapa.cor,
      textoValor: formatarNumero(valor),
      complemento: dosAbertos !== null ? ` · ${formatarPercentual(dosAbertos)}` : undefined,
      dica: (
        <>
          <p className="vz-dica-cabeca">
            <i className="vz-dica-chave" style={{ '--_cor': etapa.cor } as CSSProperties} aria-hidden="true" />
            <span className="vz-dica-titulo">{etapa.rotulo}</span>
          </p>
          <div className="vz-dica-tabela vz-sem-chave">
            <span className="vz-dica-rotulo">Diálogos</span>
            <span className="vz-dica-valor">{formatarNumero(valor)}</span>
            {dosAbertos !== null && (
              <>
                <span className="vz-dica-rotulo">Dos abertos</span>
                <span className="vz-dica-valor">{formatarPercentual(dosAbertos)}</span>
              </>
            )}
            {daAnterior !== null && (
              <>
                <span className="vz-dica-rotulo">Da etapa anterior</span>
                <span className="vz-dica-valor">{formatarPercentual(daAnterior)}</span>
              </>
            )}
          </div>
        </>
      ),
    }
  })

  const resumo =
    abertos === 0
      ? `${titulo}: nenhum diálogo aberto no período.`
      : `${titulo}: ${ETAPAS.map((e) => `${formatarNumero(dados[e.chave])} ${e.verbo}`).join(', ')}. ${formatarPercentual(
          fracao(dados.acordos, abertos),
        )} dos abertos terminaram em acordo.`

  return (
    <figure className={cx('vz-grafico', className)}>
      <BarrasHorizontais linhas={linhas} rotuloAcessivel={resumo} maximo={abertos} />
      <figcaption className="vz-grafico-nota">
        {abertos === 0
          ? 'Nenhum diálogo aberto no período.'
          : `Percentuais sobre os ${pluralizar(abertos, 'diálogo aberto', 'diálogos abertos')} no período.`}
      </figcaption>
      <TabelaDados
        legenda={titulo}
        colunas={['Etapa', 'Diálogos', 'Dos abertos', 'Da etapa anterior']}
        linhas={ETAPAS.map((etapa, i) => {
          const valor = dados[etapa.chave]
          const anterior = i > 0 ? dados[ETAPAS[i - 1].chave] : null
          return [
            etapa.rotulo,
            formatarNumero(valor),
            formatarPercentual(fracao(valor, abertos)),
            anterior !== null && valor <= anterior ? formatarPercentual(fracao(valor, anterior)) : '—',
          ]
        })}
      />
    </figure>
  )
}
