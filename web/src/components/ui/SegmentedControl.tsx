import type { LucideIcon } from 'lucide-react'
import { useRef, type KeyboardEvent } from 'react'
import { cn } from 'cn'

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
  /** md: 36 px de altura com mouse; sm: 32 px. As opções têm 44 px com ponteiro de toque. */
  tamanho?: 'md' | 'sm'
  /** Sobre a placa azul (menu do celular). */
  sobrePlaca?: boolean
  larguraTotal?: boolean
  /** Erro de formulário (ex.: nada escolhido): contorno `destructive` e aria-invalid. */
  invalido?: boolean
  /** Id da mensagem de erro ou da ajuda ligada ao grupo. */
  descritoPor?: string
  className?: string
}

/**
 * Escolha única entre poucas opções curtas, sempre visíveis, com a cara do TabsList do shadcn:
 * trilho rebaixado e a opção escolhida em papel, com sombra. Por dentro continua um radiogroup
 * (as setas mudam a opção), não um ToggleGroup do Radix, que só move o foco e deixa desmarcar.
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
      data-slot="segmented-control"
      className={cn(
        // O trilho do TabsList (p-[3px] = 1 px de fio transparente + 2 px). Com letra grande, as
        // opções descem para a linha de baixo em vez de vazar.
        'flex-wrap items-stretch gap-0.5 rounded-lg border border-transparent p-0.5',
        // Trilho translúcido: rebaixado tanto no chão quanto no papel (o `muted` sumiria no chão).
        sobrePlaca ? 'bg-placa-2' : 'bg-foreground/6',
        invalido && 'border-destructive',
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
            data-state={selecionada ? 'checked' : 'unchecked'}
            className={cn(
              'inline-flex items-center justify-center gap-1.5 rounded-md border border-transparent text-sm font-medium whitespace-nowrap tabular-nums',
              'transition-[color,background-color,border-color,box-shadow] outline-none',
              // Opções de um algarismo ficam quadradas; no toque, 44 px.
              tamanho === 'md' ? 'min-h-7.5 min-w-7.5 px-2.5' : 'min-h-6.5 min-w-6.5 px-2',
              'pointer-coarse:min-h-11 pointer-coarse:min-w-11',
              larguraTotal && 'grow basis-auto',
              'focus-visible:ring-3 focus-visible:outline-hidden',
              sobrePlaca
                ? 'focus-visible:border-luz focus-visible:ring-luz/70'
                : 'focus-visible:border-ring focus-visible:ring-ring/70',
              selecionada
                ? cn(
                    // Só o papel e a sombra não marcariam o estado: a escolhida tem fio `tinta-3`, com 3,9:1
                    // contra o trilho no chão e 4,4:1 no papel (o `input` ficaria em 2,9:1 sobre o trilho).
                    sobrePlaca ? 'bg-gravado text-placa shadow-sm' : 'border-tinta-3 bg-card text-foreground shadow-sm',
                    // No alto contraste do Windows o fundo some: a opção escolhida vira o realce do sistema.
                    'forced-colors:bg-[Highlight] forced-colors:text-[HighlightText] forced-colors:forced-color-adjust-none',
                  )
                : sobrePlaca
                  ? 'text-gravado-2 hover:bg-placa-fio/60 hover:text-gravado'
                  : 'text-muted-foreground hover:text-foreground',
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
