import { ArrowLeft } from 'lucide-react'
import { useEffect, useSyncExternalStore, type ReactNode } from 'react'
import { Link } from 'react-router'
import { cn } from 'cn'

// Último título que uma página definiu. O anunciador de rota (ShellArea) ouve daqui, então anuncia
// o título de verdade quando ele chega (detalhes só o têm depois dos dados), nunca o genérico.
export interface TituloDaPagina {
  texto: string
  /** Conta as definições: o mesmo texto definido de novo também é uma mudança. */
  vez: number
}

let tituloAtual: TituloDaPagina | null = null
const ouvintesTitulo = new Set<() => void>()

function assinarTitulo(ouvinte: () => void) {
  ouvintesTitulo.add(ouvinte)
  return () => {
    ouvintesTitulo.delete(ouvinte)
  }
}

/** O último título definido por useTituloDocumento (null até a primeira página definir um). */
export function useTituloDaPagina(): TituloDaPagina | null {
  return useSyncExternalStore(
    assinarTitulo,
    () => tituloAtual,
    () => null,
  )
}

/** Define o título da aba do navegador: "Diálogos · Painel ODRCon". */
export function useTituloDocumento(titulo: string | undefined) {
  useEffect(() => {
    if (!titulo) return
    const anterior = document.title
    document.title = `${titulo} · Painel ODRCon`
    tituloAtual = { texto: titulo, vez: (tituloAtual?.vez ?? 0) + 1 }
    for (const ouvinte of ouvintesTitulo) ouvinte()
    return () => {
      document.title = anterior
    }
  }, [titulo])
}

export interface PageHeaderProps {
  titulo: ReactNode
  descricao?: ReactNode
  /** Botões à direita (no celular, abaixo do título). */
  acoes?: ReactNode
  /** Link de volta para a lista (detalhes): { para: '..', rotulo: 'Diálogos' } */
  voltar?: { para: string; rotulo: string }
  /** Linha extra abaixo da descrição (badges, metadados). */
  children?: ReactNode
  /** Título da aba, quando `titulo` não é texto. */
  tituloDocumento?: string
  className?: string
}

/**
 * Cabeçalho de página no estilo shadcn: título forte (h1), descrição em muted-foreground, ações à
 * direita (no celular, abaixo) e o fio separando do conteúdo. O "voltar" é um link discreto acima
 * do título, como a trilha do shadcn: ele leva de volta a quem abriu a página (uma lista, a visão
 * geral, outro diálogo), por isso é uma volta e não uma trilha de hierarquia.
 */
export function PageHeader({ titulo, descricao, acoes, voltar, children, tituloDocumento, className }: PageHeaderProps) {
  useTituloDocumento(tituloDocumento ?? (typeof titulo === 'string' ? titulo : undefined))
  return (
    <header
      data-slot="page-header"
      className={cn(
        'mb-6 flex flex-col gap-4 border-b pb-5 lg:mb-8 lg:flex-row lg:items-end lg:justify-between lg:gap-8',
        className,
      )}
    >
      <div className="min-w-0">
        {voltar && (
          <Link
            to={voltar.para}
            className="-ml-1.5 mb-2 inline-flex min-h-8 items-center gap-1.5 rounded-md px-1.5 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground hover:underline pointer-coarse:mb-1 pointer-coarse:min-h-11"
          >
            <ArrowLeft className="size-4 shrink-0" aria-hidden />
            {voltar.rotulo}
          </Link>
        )}
        {/* Uma palavra longa ("Condomínios") com a letra do navegador grande, a 320 px, quebra em vez de vazar. */}
        <h1 className="text-2xl font-semibold tracking-[-0.015em] wrap-break-word text-foreground lg:text-3xl">{titulo}</h1>
        {descricao && <p className="mt-1.5 max-w-[58ch] text-base text-pretty text-muted-foreground">{descricao}</p>}
        {children && <div className="mt-3 flex flex-wrap items-center gap-2">{children}</div>}
      </div>
      {acoes && <div className="flex shrink-0 flex-wrap items-center gap-2">{acoes}</div>}
    </header>
  )
}
