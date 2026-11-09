// Interruptor liga/desliga (role="switch") com o estado escrito ao lado: nunca só a cor.

import { LoaderCircle } from 'lucide-react'
import { cx } from '@/lib/cx'

export interface InterruptorProps {
  ligado: boolean
  aoMudar: (ligado: boolean) => void
  /** Nome acessível: "Unidade 304 ativa". */
  rotulo: string
  textoLigado?: string
  textoDesligado?: string
  carregando?: boolean
  desabilitado?: boolean
}

export function Interruptor({
  ligado,
  aoMudar,
  rotulo,
  textoLigado = 'Ativa',
  textoDesligado = 'Desativada',
  carregando,
  desabilitado,
}: InterruptorProps) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={ligado}
      aria-label={rotulo}
      aria-busy={carregando || undefined}
      disabled={desabilitado}
      onClick={() => !carregando && aoMudar(!ligado)}
      className={cx(
        'group inline-flex min-h-11 items-center gap-2.5 rounded-sm pr-1.5 text-base lg:min-h-9',
        'disabled:cursor-not-allowed disabled:opacity-55',
        carregando ? 'cursor-progress' : 'cursor-pointer',
      )}
    >
      <span
        aria-hidden
        className={cx(
          'relative inline-flex h-6 w-10 shrink-0 items-center rounded-full border transition-colors duration-150',
          ligado ? 'border-marca bg-marca' : 'border-fio-controle bg-superficie-2 group-hover:border-tinta-2',
        )}
      >
        {/* O botão desliza por translate (composto na GPU), não por left. */}
        <span
          className={cx(
            'absolute top-1/2 left-0.5 flex size-[1.125rem] -translate-y-1/2 items-center justify-center rounded-full transition-[translate,background-color] duration-150 ease-out',
            ligado ? 'translate-x-[0.9375rem] bg-superficie' : 'translate-x-0 bg-fio-controle',
          )}
        >
          {carregando && <LoaderCircle className={cx('size-3 animate-spin', ligado ? 'text-marca' : 'text-superficie')} />}
        </span>
      </span>
      <span className={cx('min-w-[5.5rem] text-left', ligado ? 'text-tinta' : 'text-tinta-2')}>
        {ligado ? textoLigado : textoDesligado}
      </span>
    </button>
  )
}
