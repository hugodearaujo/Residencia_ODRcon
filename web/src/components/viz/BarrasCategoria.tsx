// Barras horizontais por categoria (casos críticos por categoria, casos por situação…).
// Uma cor só por padrão; `tom` usa os passos de estado quando a cor significa situação.
// Valor sempre visível na ponta: os passos claros (pendente) ficam abaixo de 3:1 e o
// número escrito é o que garante a leitura.

import type { CSSProperties } from 'react'
import type { Tom } from '@/lib/rotulos'
import { formatarNumero, formatarPercentual } from '@/lib/formato'
import { cx } from '@/lib/cx'
import { BarrasHorizontais, type LinhaBarra } from './BarrasHorizontais'
import { TabelaDados } from './TabelaDados'
import './viz.css'

export interface ItemCategoria {
  rotulo: string
  valor: number
  /** Cor de situação; sem tom, todas as barras ficam no azul da série. */
  tom?: Tom
  chave?: string
}

export interface BarrasCategoriaProps {
  itens: ItemCategoria[]
  /** O que está sendo medido: vira o rótulo acessível e a legenda da tabela. */
  titulo: string
  /** Maior primeiro (padrão). Use false para manter uma ordem com sentido (ex.: fluxo dos estados). */
  ordenar?: boolean
  /** Mostra a parte de cada item no total ("12 · 34%"). */
  mostrarPercentual?: boolean
  /** Singular e plural do que se conta, para dica e leitor de tela. Padrão: caso/casos. */
  unidade?: [singular: string, plural: string]
  /** Texto quando não há itens ou todos são zero. */
  vazio?: string
  className?: string
}

const COR_TOM: Record<Tom, string> = {
  neutro: 'var(--vz-serie-1)',
  marca: 'var(--vz-serie-1)',
  acordo: 'var(--vz-acordo)',
  pendente: 'var(--vz-pendente)',
  'sem-acordo': 'var(--vz-sem-acordo)',
  critico: 'var(--vz-critico)',
  info: 'var(--vz-info)',
}

export function BarrasCategoria({
  itens,
  titulo,
  ordenar = true,
  mostrarPercentual = false,
  unidade = ['caso', 'casos'],
  vazio = 'Nenhum registro no período.',
  className,
}: BarrasCategoriaProps) {
  const lista = ordenar ? [...itens].sort((a, b) => b.valor - a.valor) : itens
  const total = lista.reduce((s, i) => s + i.valor, 0)
  const nome = (v: number) => (v === 1 ? unidade[0] : unidade[1])

  if (lista.length === 0 || total === 0) {
    return (
      <figure className={cx('vz-grafico', className)}>
        <p className="vz-grafico-vazio">{vazio}</p>
      </figure>
    )
  }

  const linhas: LinhaBarra[] = lista.map((item, i) => {
    const parte = total > 0 ? item.valor / total : null
    const cor = COR_TOM[item.tom ?? 'neutro']
    return {
      chave: item.chave ?? `${item.rotulo}-${i}`,
      rotulo: item.rotulo,
      valor: item.valor,
      cor,
      textoValor: formatarNumero(item.valor),
      complemento: mostrarPercentual && parte !== null ? ` · ${formatarPercentual(parte)}` : undefined,
      dica: (
        <>
          <p className="vz-dica-cabeca">
            <i className="vz-dica-chave" style={{ '--_cor': cor } as CSSProperties} aria-hidden="true" />
            <span className="vz-dica-titulo">{item.rotulo}</span>
          </p>
          <p className="vz-dica-sub">
            <strong className="vz-dica-destaque">{formatarNumero(item.valor)}</strong> {nome(item.valor)}
            {parte !== null && ` · ${formatarPercentual(parte)} do total`}
          </p>
        </>
      ),
    }
  })

  const resumo = `${titulo}: ${lista
    .map((i) => `${i.rotulo}, ${formatarNumero(i.valor)} ${nome(i.valor)}`)
    .join('; ')}. Total: ${formatarNumero(total)} ${nome(total)}.`

  return (
    <figure className={cx('vz-grafico', className)}>
      <BarrasHorizontais linhas={linhas} rotuloAcessivel={resumo} />
      <TabelaDados
        legenda={titulo}
        colunas={['Categoria', 'Quantidade', 'Parte do total']}
        linhas={lista.map((i) => [i.rotulo, formatarNumero(i.valor), formatarPercentual(i.valor / total)])}
      />
    </figure>
  )
}
