import { cx } from '@/lib/cx'

/** Símbolo: um prédio de três andares com janelas acesas e apagadas, desenhado para a placa azul. */
export function SimboloPredio({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 28 32" className={cx('h-8 w-7 shrink-0', className)} aria-hidden focusable="false">
      <rect x="1" y="1" width="26" height="30" rx="2.5" fill="none" stroke="var(--gravado-2)" strokeWidth="1.5" />
      <rect x="6" y="6" width="6" height="5" rx="1" fill="var(--luz)" />
      <rect x="16" y="6" width="6" height="5" rx="1" fill="var(--placa-fio)" />
      <rect x="6" y="14" width="6" height="5" rx="1" fill="var(--placa-fio)" />
      <rect x="16" y="14" width="6" height="5" rx="1" fill="var(--luz)" />
      <rect x="6" y="22" width="6" height="5" rx="1" fill="var(--luz)" />
      <rect x="16" y="22" width="6" height="9" rx="1" fill="var(--placa-fio)" />
    </svg>
  )
}

/** Assinatura "ODRCon" + nome da área, sobre a placa. */
export function Marca({ subtitulo, className }: { subtitulo?: string; className?: string }) {
  return (
    <div className={cx('flex items-center gap-3', className)}>
      <SimboloPredio />
      <div className="flex min-w-0 flex-col leading-tight">
        <span className="text-lg font-bold tracking-[-0.01em] text-gravado">ODRCon</span>
        {subtitulo && <span className="truncate text-sm text-gravado-2">{subtitulo}</span>}
      </div>
    </div>
  )
}
