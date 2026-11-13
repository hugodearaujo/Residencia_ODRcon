import type { LucideIcon } from 'lucide-react'
import { useRef, type KeyboardEvent } from 'react'
import { cx } from '@/lib/cx'

export interface OpcaoSegmento<V extends string> {
  valor: V
  rotulo: string
  /** Nome para leitores de tela quando o rótulo sozinho é curto ("3" → "3 blocos"); deve conter o rótulo. */
  rotuloAcessivel?: string
  icone?: LucideIcon
}

export interface SegmentedControlProps<V extends string> {
  opcoes: OpcaoSegmento<V>[]
  /** Opção escolhida; '' enquanto nenhuma foi escolhida (a primeira recebe o Tab). */
  valor: V | ''
  aoMudar: (valor: V) => void
  /** Nome acessível do grupo (ex.: "Visual"). */
  rotulo: string
  tamanho?: 'md' | 'sm'
  /** Sobre a placa azul (menu do celular). */
  sobrePlaca?: boolean
  larguraTotal?: boolean
  /** Erro de formulário (ex.: nada escolhido): contorno `critico` e aria-invalid. */
  invalido?: boolean
  /** Id da mensagem de erro ou da ajuda ligada ao grupo. */
  descritoPor?: string
  className?: string
}

/**
 * Escolha única entre poucas opções curtas, sempre visíveis (radiogroup: setas mudam a opção).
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
  invalido,
  descritoPor,
  className,
}: SegmentedControlProps<V>) {
  const refs = useRef<(HTMLButtonElement | null)[]>([])

  const mover = (evento: KeyboardEvent<HTMLDivElement>) => {
    // Sem nada escolhido, a seta para a frente escolhe a primeira opção.
    const atual = opcoes.findIndex((o) => o.valor === valor)
    let proximo = atual
    if (evento.key === 'ArrowRight' || evento.key === 'ArrowDown') proximo = (atual + 1) % opcoes.length
    else if (evento.key === 'ArrowLeft' || evento.key === 'ArrowUp')
      proximo = atual < 0 ? opcoes.length - 1 : (atual - 1 + opcoes.length) % opcoes.length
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
      aria-invalid={invalido || undefined}
      aria-describedby={descritoPor}
      onKeyDown={mover}
      className={cx(
        // Com texto grande, as opções descem para a linha de baixo em vez de vazar.
        'flex-wrap gap-0.5 rounded-sm border p-0.5',
        sobrePlaca ? 'border-placa-fio bg-placa' : invalido ? 'border-critico bg-superficie' : 'border-fio-controle bg-superficie',
        larguraTotal ? 'flex w-full' : 'inline-flex w-fit max-w-full',
        className,
      )}
    >
      {opcoes.map((opcao, i) => {
        const selecionada = opcao.valor === valor
        const alcancavel = selecionada || (valor === '' && i === 0)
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
            aria-label={opcao.rotuloAcessivel}
            tabIndex={alcancavel ? 0 : -1}
            onClick={() => aoMudar(opcao.valor)}
            className={cx(
              'inline-flex items-center justify-center gap-1.5 rounded-xs font-medium whitespace-nowrap transition-colors duration-150',
              // No toque, 44 px; no mouse, a densidade de sempre. Opções de um algarismo ficam quadradas.
              tamanho === 'md' ? 'min-h-10 min-w-10 px-3 text-sm lg:min-h-8 lg:min-w-8' : 'min-h-8 min-w-8 px-2.5 text-sm lg:min-h-7 lg:min-w-7',
              'tabular-nums pointer-coarse:min-h-11 pointer-coarse:min-w-11',
              larguraTotal && 'flex-1',
              selecionada
                ? cx(
                    sobrePlaca ? 'bg-gravado text-placa' : 'bg-placa text-gravado',
                    // No alto contraste do Windows o fundo some: a opção escolhida vira o realce do sistema.
                    'forced-colors:bg-[Highlight] forced-colors:text-[HighlightText] forced-colors:forced-color-adjust-none',
                  )
                : sobrePlaca
                  ? 'text-gravado-2 hover:bg-placa-2 hover:text-gravado'
                  : 'text-tinta-2 hover:bg-superficie-2 hover:text-tinta',
            )}
          >
            {Icone && <Icone className="size-4 shrink-0" aria-hidden />}
            {opcao.rotulo}
          </button>
        )
      })}
    </div>
  )
}
