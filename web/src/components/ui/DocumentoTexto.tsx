import { Printer } from 'lucide-react'
import { useId, useRef, type ReactNode } from 'react'
import { cx } from '@/lib/cx'
import { Button } from './Button'

export interface DocumentoTextoProps {
  titulo: ReactNode
  /** Linha abaixo do título (versão, vigência, data do acordo). */
  subtitulo?: ReactNode
  /** Texto corrido; quebras de linha são preservadas. */
  texto?: string
  /** Alternativa a `texto` (ex.: lista numerada do termo de aceite). */
  children?: ReactNode
  /** Mostrar o botão "Imprimir" (padrão: sim). */
  imprimivel?: boolean
  /** Rodapé do documento (assinaturas, data). */
  rodape?: ReactNode
  className?: string
}

/**
 * Texto jurídico longo (termo de acordo, termo de aceite, regimento): medida confortável,
 * quebras de linha preservadas e impressão só do documento.
 */
export function DocumentoTexto({ titulo, subtitulo, texto, children, imprimivel = true, rodape, className }: DocumentoTextoProps) {
  const idTitulo = useId()
  const ref = useRef<HTMLElement>(null)

  const imprimir = () => {
    const el = ref.current
    if (!el) return
    el.classList.add('imprimindo')
    document.body.classList.add('modo-impressao')
    const limpar = () => {
      el.classList.remove('imprimindo')
      document.body.classList.remove('modo-impressao')
      window.removeEventListener('afterprint', limpar)
    }
    window.addEventListener('afterprint', limpar)
    window.print()
  }

  return (
    <article
      ref={ref}
      aria-labelledby={idTitulo}
      lang="pt-BR"
      className={cx(
        // A medida vale para o texto (box-content: a folga fica por fora dos 58ch), cerca de 65 caracteres por linha.
        'documento box-content max-w-[58ch] rounded-md border border-fio bg-superficie px-5 py-6 sm:px-8 lg:px-10 lg:py-9',
        'print:max-w-none print:border-0 print:bg-transparent print:p-0',
        className,
      )}
    >
      <header className="mb-5 flex flex-wrap items-start justify-between gap-3 border-b border-fio pb-4">
        <div className="min-w-0 flex-1">
          <h2 id={idTitulo} className="text-xl font-semibold text-tinta">
            {titulo}
          </h2>
          {subtitulo && <p className="mt-1 text-sm text-tinta-2">{subtitulo}</p>}
        </div>
        {imprimivel && (
          <Button tamanho="sm" icone={Printer} onClick={imprimir} className="print:hidden">
            Imprimir
          </Button>
        )}
      </header>
      {texto !== undefined && (
        <div className="text-base leading-7 whitespace-pre-line text-tinta [hyphens:auto] [text-wrap:pretty] [overflow-wrap:break-word]">
          {texto}
        </div>
      )}
      {children && <div className="text-base leading-7 text-tinta">{children}</div>}
      {rodape && <footer className="mt-6 border-t border-fio pt-4 text-sm text-tinta-2">{rodape}</footer>}
    </article>
  )
}
