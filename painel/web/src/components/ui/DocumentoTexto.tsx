import { Printer } from 'lucide-react'
import { useId, useMemo, useRef, type ReactNode } from 'react'
import { cn } from 'cn'
import { Card, CardAction, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/shadcn/card'
import { Button } from './Button'
import { DentroDeCartao, useContextoSecao } from './Section'

export interface DocumentoTextoProps {
  titulo: ReactNode
  /** Linha abaixo do título (versão, vigência, data do acordo). */
  subtitulo?: ReactNode
  /**
   * Texto corrido; quebras de linha são preservadas. Linhas só de "=" ou "-" (os fios do texto
   * puro) viram um separador, e linhas curtas que começam com "Cláusula" viram subtítulos.
   */
  texto?: string
  /** Alternativa a `texto` (ex.: lista numerada do termo de aceite). */
  children?: ReactNode
  /** Mostrar o botão "Imprimir" (padrão: sim). */
  imprimivel?: boolean
  /** Rodapé do documento (assinaturas, data). */
  rodape?: ReactNode
  className?: string
}

type Bloco = { tipo: 'texto'; texto: string } | { tipo: 'separador' } | { tipo: 'clausula'; texto: string }

// O termo vem do bot em texto puro: o título sublinhado com "=====", as cláusulas em maiúsculas
// ("CLÁUSULA 1ª - DO OBJETO") e um "---" antes do rodapé. Uma linha longa que começa com
// "Cláusula" é um parágrafo (um regimento escrito assim), e não um título.
const SEPARADOR = /^\s*[=-]{3,}\s*$/
const CLAUSULA = /^\s*cl[áa]usula\b/i
const TITULO_MAXIMO = 90

/**
 * Parte o texto em blocos (texto, separador, cláusula) sem mudar nenhuma palavra: só as linhas em
 * branco nas pontas de cada trecho saem, porque o espaço em volta do separador e do subtítulo vem
 * da margem deles.
 */
function blocosDoTexto(texto: string): Bloco[] {
  const blocos: Bloco[] = []
  let trecho: string[] = []
  const fechar = () => {
    while (trecho.length && !trecho[0].trim()) trecho.shift()
    while (trecho.length && !trecho[trecho.length - 1].trim()) trecho.pop()
    if (trecho.length) blocos.push({ tipo: 'texto', texto: trecho.join('\n') })
    trecho = []
  }
  for (const linha of texto.split(/\r?\n/)) {
    if (SEPARADOR.test(linha)) {
      fechar()
      blocos.push({ tipo: 'separador' })
    } else if (CLAUSULA.test(linha) && linha.trim().length <= TITULO_MAXIMO) {
      fechar()
      blocos.push({ tipo: 'clausula', texto: linha.trim() })
    } else {
      trecho.push(linha)
    }
  }
  fechar()
  return blocos
}

/**
 * Texto jurídico longo (termo de acordo, termo de aceite, regimento) numa folha: um Card do shadcn
 * com medida confortável, quebras de linha preservadas e impressão só do documento. Dentro de outro
 * cartão a folha perde a moldura (nunca cartão dentro de cartão).
 */
export function DocumentoTexto({ titulo, subtitulo, texto, children, imprimivel = true, rodape, className }: DocumentoTextoProps) {
  const idTitulo = useId()
  const ref = useRef<HTMLElement>(null)
  const { cartao: plano, secao } = useContextoSecao()
  // Dentro de uma seção o documento é uma subseção: h3 e um passo menor que o título do cartão.
  const Titulo = secao ? 'h3' : 'h2'
  const Subtitulo = secao ? 'h4' : 'h3'
  const blocos = useMemo(() => (texto === undefined ? [] : blocosDoTexto(texto)), [texto])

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
    <article ref={ref} aria-labelledby={idTitulo} lang="pt-BR" className={cn('documento min-w-0', className)}>
      <Card
        className={cn(
          // O cartão ocupa a coluna (alinha com os cartões vizinhos); a medida de 58ch (cerca de 65
          // caracteres por linha) vale só para o texto. A folga é maior que a dos outros cartões.
          '[--card-spacing:--spacing(5)] sm:[--card-spacing:--spacing(8)]',
          plano &&
            'gap-5 rounded-none bg-transparent py-0 shadow-none ring-0 [--card-spacing:0px] sm:[--card-spacing:0px] forced-colors:border-0',
          'print:max-w-none print:rounded-none print:bg-transparent print:py-0 print:shadow-none print:ring-0 print:[--card-spacing:0px]',
        )}
      >
        {/* Título e subtítulo juntos; o "Imprimir" desce para baixo deles quando não cabe ao lado. */}
        <CardHeader className="flex flex-wrap items-start justify-between gap-x-4 gap-y-3 border-b [.border-b]:pb-4">
          <div className="grid min-w-0 flex-[1_1_10rem] gap-1 wrap-anywhere">
            <CardTitle className={cn('font-semibold text-foreground', secao ? 'text-base' : 'text-xl')}>
              <Titulo id={idTitulo}>{titulo}</Titulo>
            </CardTitle>
            {subtitulo && <CardDescription>{subtitulo}</CardDescription>}
          </div>
          {imprimivel && (
            <CardAction className="print:hidden">
              <Button tamanho="sm" icone={Printer} onClick={imprimir}>
                Imprimir
              </Button>
            </CardAction>
          )}
        </CardHeader>
        <CardContent className="block">
          <DentroDeCartao>
            {texto !== undefined && (
              <div className="max-w-[58ch] text-base leading-7 text-foreground [hyphens:auto] [text-wrap:pretty] [overflow-wrap:break-word] print:max-w-none">
                {blocos.map((bloco, i) =>
                  bloco.tipo === 'separador' ? (
                    <hr key={i} className="my-4 border-border" />
                  ) : bloco.tipo === 'clausula' ? (
                    <Subtitulo key={i} className="mt-6 mb-1 text-base font-semibold tracking-[0.01em] first:mt-0">
                      {bloco.texto}
                    </Subtitulo>
                  ) : (
                    <div key={i} className="whitespace-pre-line">
                      {bloco.texto}
                    </div>
                  ),
                )}
              </div>
            )}
            {children && <div className="max-w-[58ch] text-base leading-7 text-foreground print:max-w-none">{children}</div>}
          </DentroDeCartao>
        </CardContent>
        {rodape && <CardFooter className="block border-t text-sm text-muted-foreground [.border-t]:pt-4">{rodape}</CardFooter>}
      </Card>
    </article>
  )
}
