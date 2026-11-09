import { ChevronLeft, ChevronRight } from 'lucide-react'
import { formatarNumero } from '@/lib/formato'
import { cx } from '@/lib/cx'
import { Button } from './Button'

export interface PaginationProps {
  /** Página atual, começando em 1 (como no contrato). */
  pagina: number
  tamanho: number
  total: number
  aoMudar: (pagina: number) => void
  className?: string
}

/** Paginação de listas do contrato ({ itens, total, pagina, tamanho }). Some quando cabe tudo numa página. */
export function Pagination({ pagina, tamanho, total, aoMudar, className }: PaginationProps) {
  const totalPaginas = Math.max(1, Math.ceil(total / Math.max(1, tamanho)))
  if (total <= tamanho && pagina <= 1) return null
  const inicio = total === 0 ? 0 : (pagina - 1) * tamanho + 1
  const fim = Math.min(total, pagina * tamanho)

  return (
    <nav aria-label="Paginação" className={cx('flex flex-wrap items-center justify-between gap-3 pt-4', className)}>
      <p className="text-sm text-tinta-2 tabular-nums">
        {formatarNumero(inicio)}–{formatarNumero(fim)} de {formatarNumero(total)}
      </p>
      {/* Com texto grande, "Próxima" desce para a linha de baixo em vez de vazar. */}
      <div className="flex flex-wrap items-center gap-2">
        <Button
          tamanho="sm"
          icone={ChevronLeft}
          disabled={pagina <= 1}
          onClick={() => aoMudar(pagina - 1)}
          aria-label="Página anterior"
        >
          Anterior
        </Button>
        <span className="px-1 text-sm text-tinta-2 tabular-nums" aria-current="page">
          {pagina} de {totalPaginas}
        </span>
        <Button
          tamanho="sm"
          iconeDireita={ChevronRight}
          disabled={pagina >= totalPaginas}
          onClick={() => aoMudar(pagina + 1)}
          aria-label="Próxima página"
        >
          Próxima
        </Button>
      </div>
    </nav>
  )
}
