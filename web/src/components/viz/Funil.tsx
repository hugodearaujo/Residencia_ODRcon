// Etapas dos diálogos do período: abertos, responderam, chegaram à proposta e acordos.
// Não é um funil: acordo na primeira rodada não passa pela proposta da SophIA, então pode haver
// mais acordos que propostas. Cada etapa é um medidor independente sobre a mesma base, os
// abertos (o trilho claro de cada linha), num tom só, com o número e a parte dos abertos.
// Nada de conversão de uma etapa para a outra, que prometeria uma queda que o dado não cumpre.
// O nome do componente (Funil) fica pelas páginas que já o importam.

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

const ETAPAS: { chave: keyof DadosFunil; rotulo: string; verbo: string }[] = [
  { chave: 'abertos', rotulo: 'Abertos', verbo: 'abertos' },
  { chave: 'responderam', rotulo: 'Responderam', verbo: 'em que a outra parte respondeu' },
  { chave: 'chegaramAProposta', rotulo: 'Chegaram à proposta', verbo: 'que chegaram à proposta da SophIA' },
  { chave: 'acordos', rotulo: 'Acordos', verbo: 'com acordo' },
]

/** Um tom só (o azul da série dos diálogos): a cor não sugere ordem nem queda entre as etapas. */
const COR = 'var(--vz-serie-1)'

function fracao(parte: number, todo: number): number | null {
  return todo > 0 ? parte / todo : null
}

export function Funil({ dados, titulo = 'Etapas dos diálogos no período', className }: FunilProps) {
  const abertos = dados.abertos
  const linhas: LinhaBarra[] = ETAPAS.map((etapa, i) => {
    const valor = dados[etapa.chave]
    const dosAbertos = i > 0 ? fracao(valor, abertos) : null
    return {
      chave: etapa.chave,
      rotulo: etapa.rotulo,
      valor,
      cor: COR,
      textoValor: formatarNumero(valor),
      complemento: dosAbertos !== null ? ` · ${formatarPercentual(dosAbertos)}` : undefined,
      dica: (
        <>
          <p className="vz-dica-cabeca">
            <i className="vz-dica-chave" style={{ '--_cor': COR } as CSSProperties} aria-hidden="true" />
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
          </div>
        </>
      ),
    }
  })

  const resumo =
    abertos === 0
      ? `${titulo}: nenhum diálogo aberto no período.`
      : `${titulo}: ${pluralizar(abertos, 'diálogo aberto', 'diálogos abertos')}. Dos abertos, ${ETAPAS.slice(1)
          .map((e) => `${formatarNumero(dados[e.chave])} ${e.verbo} (${formatarPercentual(fracao(dados[e.chave], abertos))})`)
          .join(', ')}.`

  return (
    <figure className={cx('vz-grafico', className)}>
      <BarrasHorizontais linhas={linhas} rotuloAcessivel={resumo} maximo={abertos} trilho={abertos > 0} />
      <figcaption className="vz-grafico-nota">
        {abertos === 0
          ? 'Nenhum diálogo aberto no período.'
          : abertos === 1
            ? 'Percentuais sobre 1 diálogo aberto no período.'
            : `Percentuais sobre os ${formatarNumero(abertos)} diálogos abertos no período.`}
      </figcaption>
      <TabelaDados
        legenda={titulo}
        colunas={['Etapa', 'Diálogos', 'Dos abertos']}
        linhas={ETAPAS.map((etapa) => {
          const valor = dados[etapa.chave]
          return [etapa.rotulo, formatarNumero(valor), formatarPercentual(fracao(valor, abertos))]
        })}
      />
    </figure>
  )
}
