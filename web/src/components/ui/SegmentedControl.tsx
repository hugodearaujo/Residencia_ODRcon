import type { LucideIcon } from 'lucide-react'
import { useRef, type KeyboardEvent } from 'react'
import { cx } from '@/lib/cx'

export interface OpcaoSegmento<V extends string> {
  valor: V
  rotulo: string
  icone?: LucideIcon
}

export interface SegmentedControlProps<V extends string> {
  opcoes: OpcaoSegmento<V>[]
  valor: V
  aoMudar: (valor: V) => void
  /** Nome acessível do grupo (ex.: "Visual"). */
  rotulo: string
  tamanho?: 'md' | 'sm'
  /** Sobre a placa azul (menu do celular). */
  sobrePlaca?: boolean
  larguraTotal?: boolean
  className?: string
}

/**
 * Escolha única entre 2–4 opções sempre visíveis (radiogroup: setas mudam a opção).
 * <SegmentedControl rotulo="Visual" opcoes={[...]} valor={v} aoMudar={setV} />
 */
export function SegmentedControl<V extends string>({
  opcoes,
  valor,
  aoMudar,
  rotulo,
  tamanho = 'md',
  sobrePlaca,
  larguraTotal,
  className,
}: SegmentedControlProps<V>) {
  const refs = useRef<(HTMLButtonElement | null)[]>([])

  const mover = (evento: KeyboardEvent<HTMLDivElement>) => {
    const atual = opcoes.findIndex((o) => o.valor === valor)
    let proximo = atual
    if (evento.key === 'ArrowRight' || evento.key === 'ArrowDown') proximo = (atual + 1) % opcoes.length
    else if (evento.key === 'ArrowLeft' || evento.key === 'ArrowUp') proximo = (atual - 1 + opcoes.length) % opcoes.length
    else if (evento.key === 'Home') proximo = 0
    else if (evento.key === 'End') proximo = opcoes.length - 1
    else return
    evento.preventDefault()
    aoMudar(opcoes[proximo].valor)
    refs.current[proximo]?.focus()
  }

  return (
    <div
      role="radiogroup"
      aria-label={rotulo}
      onKeyDown={mover}
      className={cx(
        'gap-0.5 rounded-sm border p-0.5',
        sobrePlaca ? 'border-placa-fio bg-placa' : 'border-fio-controle bg-superficie',
        larguraTotal ? 'flex w-full' : 'inline-flex w-fit',
        className,
      )}
    >
      {opcoes.map((opcao, i) => {
        const selecionada = opcao.valor === valor
        const Icone = opcao.icone
        return (
          <button
            key={opcao.valor}
            ref={(el) => {
              refs.current[i] = el
            }}
            type="button"
            role="radio"
            aria-checked={selecionada}
            tabIndex={selecionada ? 0 : -1}
            onClick={() => aoMudar(opcao.valor)}
            className={cx(
              'inline-flex items-center justify-center gap-1.5 rounded-xs font-medium whitespace-nowrap transition-colors duration-150',
              tamanho === 'md' ? 'min-h-10 px-3 text-sm lg:min-h-8' : 'min-h-8 px-2.5 text-sm lg:min-h-7',
              larguraTotal && 'flex-1',
              selecionada
                ? sobrePlaca
                  ? 'bg-gravado text-placa'
                  : 'bg-placa text-gravado'
                : sobrePlaca
                  ? 'text-gravado-2 hover:bg-placa-2 hover:text-gravado'
                  : 'text-tinta-2 hover:bg-superficie-2 hover:text-tinta',
            )}
          >
            {Icone && <Icone className="size-4" aria-hidden />}
            {opcao.rotulo}
          </button>
        )
      })}
    </div>
  )
}
