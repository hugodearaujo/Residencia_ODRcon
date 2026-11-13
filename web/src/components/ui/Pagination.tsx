import { ChevronLeft, ChevronRight } from 'lucide-react'
import { cn } from 'cn'
import { Button as ButtonShadcn } from '@/components/shadcn/button'
import {
  PaginationContent,
  PaginationEllipsis,
  PaginationItem,
  Pagination as PaginationShadcn,
} from '@/components/shadcn/pagination'
import { formatarNumero } from '@/lib/formato'
import { Button } from './Button'

export interface PaginationProps {
  /** Página atual, começando em 1 (como no contrato). */
  pagina: number
  tamanho: number
  total: number
  aoMudar: (pagina: number) => void
  className?: string
}

type Casa = number | 'antes' | 'depois'

/**
 * As páginas à mostra: todas até 7; acima disso, a primeira, a última e a atual com as vizinhas,
 * sempre em 7 casas, para "Próxima" não mudar de lugar enquanto a pessoa avança.
 */
function casas(atual: number, total: number): Casa[] {
  if (total <= 7) return Array.from({ length: total }, (_, i) => i + 1)
  if (atual <= 4) return [1, 2, 3, 4, 5, 'depois', total]
  if (atual >= total - 3) return [1, 'antes', total - 4, total - 3, total - 2, total - 1, total]
  return [1, 'antes', atual - 1, atual, atual + 1, 'depois', total]
}

// Anterior e Próxima: ghost em tinta, como no Pagination do shadcn. Na ponta da lista ficam
// "indisponíveis" com aria-disabled (não disabled): o foco de quem avançou pelo teclado não se perde.
const CLASSE_PASSO =
  'text-sm text-foreground hover:text-foreground aria-disabled:cursor-not-allowed aria-disabled:opacity-50 aria-disabled:hover:bg-transparent'

/** Paginação de listas do contrato ({ itens, total, pagina, tamanho }). Some quando cabe tudo numa página. */
export function Pagination({ pagina, tamanho, total, aoMudar, className }: PaginationProps) {
  const totalPaginas = Math.max(1, Math.ceil(total / Math.max(1, tamanho)))
  if (total <= tamanho && pagina <= 1) return null
  const inicio = total === 0 ? 0 : (pagina - 1) * tamanho + 1
  const fim = Math.min(total, pagina * tamanho)
  const ir = (destino: number) => {
    if (destino >= 1 && destino <= totalPaginas && destino !== pagina) aoMudar(destino)
  }
  const naPrimeira = pagina <= 1
  const naUltima = pagina >= totalPaginas

  return (
    <PaginationShadcn
      aria-label="Paginação"
      className={cn('mx-0 flex-wrap items-center justify-between gap-x-4 gap-y-3 pt-4', className)}
    >
      <p className="text-sm text-muted-foreground tabular-nums">
        {formatarNumero(inicio)}–{formatarNumero(fim)} de {formatarNumero(total)}
      </p>
      {/* Com letra grande, as casas descem para a linha de baixo em vez de vazar. */}
      <PaginationContent className="flex-wrap">
        <PaginationItem>
          <Button
            variante="discreto"
            icone={ChevronLeft}
            aria-disabled={naPrimeira || undefined}
            onClick={() => ir(pagina - 1)}
            aria-label="Página anterior"
            className={CLASSE_PASSO}
          >
            Anterior
          </Button>
        </PaginationItem>
        {/* No celular, só "2 de 7"; a partir de 640 px, os números (atual em outline, como no shadcn). */}
        <PaginationItem className="px-1 text-sm text-muted-foreground tabular-nums sm:hidden">
          {formatarNumero(pagina)} de {formatarNumero(totalPaginas)}
        </PaginationItem>
        {casas(pagina, totalPaginas).map((casa) =>
          typeof casa === 'number' ? (
            <PaginationItem key={casa} className="max-sm:hidden">
              <ButtonShadcn
                variant={casa === pagina ? 'outline' : 'ghost'}
                size={null}
                aria-current={casa === pagina ? 'page' : undefined}
                aria-label={`Página ${formatarNumero(casa)}`}
                onClick={() => ir(casa)}
                className={cn(
                  'h-9 min-w-9 px-2 text-sm tabular-nums pointer-coarse:h-11 pointer-coarse:min-w-11 focus-visible:outline-hidden',
                  casa === pagina ? 'border-input bg-card' : 'hover:bg-foreground/5',
                )}
              >
                {formatarNumero(casa)}
              </ButtonShadcn>
            </PaginationItem>
          ) : (
            <PaginationItem key={casa} className="max-sm:hidden">
              <PaginationEllipsis className="text-muted-foreground" />
            </PaginationItem>
          ),
        )}
        <PaginationItem>
          <Button
            variante="discreto"
            iconeDireita={ChevronRight}
            aria-disabled={naUltima || undefined}
            onClick={() => ir(pagina + 1)}
            aria-label="Próxima página"
            className={CLASSE_PASSO}
          >
            Próxima
          </Button>
        </PaginationItem>
      </PaginationContent>
    </PaginationShadcn>
  )
}
