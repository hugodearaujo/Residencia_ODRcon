// Unidades como placas de porta: numeral condensado numa plaquinha com fio de 1px.
// O síndico ganha a placa azul da administração, para o caso com ele saltar na lista.

import { ArrowRight } from 'lucide-react'
import type { DialogoLinha } from '@/api/tipos'
import { rotuloUnidade } from '@/components/viz/util'
import { cx } from '@/lib/cx'

export type TamanhoPlaca = 'sm' | 'md' | 'lg'

const TAMANHO_PLACA: Record<TamanhoPlaca, string> = {
  sm: 'px-1 text-sm leading-5',
  md: 'min-w-9 justify-center px-1.5 text-base leading-6',
  lg: 'min-w-12 justify-center px-2 text-2xl leading-9',
}

const TAMANHO_SINDICO: Record<TamanhoPlaca, string> = {
  sm: 'px-1 text-xs leading-5',
  md: 'px-1.5 text-sm leading-6',
  lg: 'px-2.5 text-xl leading-9',
}

const TAMANHO_SETA: Record<TamanhoPlaca, string> = {
  sm: 'size-3.5',
  md: 'size-4',
  lg: 'size-6',
}

/** "304" → "Apto 304" · "Casa 12" fica igual. */
export function nomeUnidade(nome: string | null | undefined): string {
  return nome ? rotuloUnidade(nome) : 'Unidade não informada'
}

export function PlacaUnidade({
  nome,
  tamanho = 'md',
  className,
}: {
  nome: string | null | undefined
  tamanho?: TamanhoPlaca
  className?: string
}) {
  return (
    <span
      className={cx(
        'placa-numero inline-flex shrink-0 items-center rounded-xs border border-input/60 bg-muted/50 text-foreground',
        TAMANHO_PLACA[tamanho],
        className,
      )}
    >
      <span className="sr-only">{nome ? 'Unidade ' : ''}</span>
      {nome ?? '—'}
    </span>
  )
}

/** Placa da administração: o síndico como parte do diálogo. */
export function PlacaSindico({ tamanho = 'md', voce }: { tamanho?: TamanhoPlaca; voce?: boolean }) {
  return (
    <span
      className={cx(
        'inline-flex shrink-0 items-center rounded-xs border border-placa bg-placa font-semibold text-gravado',
        TAMANHO_SINDICO[tamanho],
      )}
    >
      {voce ? 'Você' : 'Síndico'}
    </span>
  )
}

/** Texto corrido do par, para rótulos acessíveis e títulos: "Apto 304 com Apto 204". */
export function textoPar(d: Pick<DialogoLinha, 'unidadeRequerente' | 'unidadeRequerida'>): string {
  const outra = d.unidadeRequerida ? nomeUnidade(d.unidadeRequerida) : 'o síndico'
  return `${nomeUnidade(d.unidadeRequerente)} com ${outra}`
}

/** "304 → 204" ou "304 → Síndico": quem abriu o diálogo e com quem. */
export function ParDeUnidades({
  dialogo,
  tamanho = 'md',
  className,
}: {
  dialogo: Pick<DialogoLinha, 'unidadeRequerente' | 'unidadeRequerida'>
  tamanho?: TamanhoPlaca
  className?: string
}) {
  // Sem lugar (letra grande no celular), a segunda placa desce em vez de passar da tela.
  return (
    <span
      className={cx(
        'inline-flex max-w-full flex-wrap items-center gap-y-1',
        tamanho === 'lg' ? 'gap-x-2.5' : 'gap-x-1.5',
        className,
      )}
    >
      <PlacaUnidade nome={dialogo.unidadeRequerente} tamanho={tamanho} />
      <ArrowRight className={cx('shrink-0 text-muted-foreground', TAMANHO_SETA[tamanho])} aria-hidden />
      <span className="sr-only">com</span>
      {dialogo.unidadeRequerida ? (
        <PlacaUnidade nome={dialogo.unidadeRequerida} tamanho={tamanho} />
      ) : (
        <PlacaSindico tamanho={tamanho} />
      )}
    </span>
  )
}
