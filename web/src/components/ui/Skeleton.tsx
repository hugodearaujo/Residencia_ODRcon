import { cx } from '@/lib/cx'

/** Bloco cinza no lugar do conteúdo enquanto carrega. Dê altura e largura por className. */
export function Skeleton({ className }: { className?: string }) {
  return <span aria-hidden className={cx('block animate-pulse rounded-xs bg-superficie-2', className)} />
}

/** Várias linhas de texto falsas, anunciadas como "Carregando" para leitores de tela. */
export function SkeletonTexto({
  linhas = 3,
  rotulo = 'Carregando…',
  className,
}: {
  linhas?: number
  rotulo?: string
  className?: string
}) {
  return (
    <div role="status" className={cx('flex flex-col gap-2.5', className)}>
      <span className="sr-only">{rotulo}</span>
      {Array.from({ length: linhas }, (_, i) => (
        <Skeleton key={i} className={cx('h-4', i === linhas - 1 ? 'w-3/5' : 'w-full')} />
      ))}
    </div>
  )
}
