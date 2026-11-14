import { cn } from 'cn'

/**
 * Bloco no lugar do conteúdo enquanto carrega (o Skeleton do shadcn). Dê altura e largura por
 * className. É um <span> em bloco, e não o <div> do shadcn, porque também aparece dentro de
 * títulos e parágrafos. O cinza é o do trilho das abas: aparece tanto no papel dos cartões quanto no
 * chão. No alto contraste (sem fundos), o bloco vira um contorno. A largura fixa que as páginas dão
 * (w-48, w-72) nunca passa do espaço que há: com a letra do navegador grande, a 320 px, o bloco encolhe.
 */
export function Skeleton({ className }: { className?: string }) {
  return (
    <span
      aria-hidden
      data-slot="skeleton"
      className={cn('block max-w-full animate-pulse rounded-md bg-trilho forced-colors:outline', className)}
    />
  )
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
    <div role="status" className={cn('flex flex-col gap-2.5', className)}>
      <span className="sr-only">{rotulo}</span>
      {Array.from({ length: linhas }, (_, i) => (
        <Skeleton key={i} className={cn('h-4', i === linhas - 1 ? 'w-3/5' : 'w-full')} />
      ))}
    </div>
  )
}
