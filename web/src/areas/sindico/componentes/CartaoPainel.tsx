// Painel que abre no lugar (cadastro, edição, novo chamado, unidade escolhida na fachada): um
// cartão do shadcn com o mesmo acabamento das seções (folga de 16/24 px), título h2, descrição e o
// botão de fechar no canto. Dentro dele, seções e documentos ficam planos e tabelas vão de ponta a
// ponta (nunca cartão dentro de cartão).

import { X } from 'lucide-react'
import { useId, type ReactNode, type Ref } from 'react'
import { cn } from 'cn'
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/shadcn/card'
import { DentroDeCartao, IconButton } from '@/components/ui'

/** Acabamento comum dos cartões montados à mão no síndico (o mesmo da Section em cartão). */
export const CLASSE_CARTAO =
  'overflow-visible text-base [--card-spacing:--spacing(4)] sm:[--card-spacing:--spacing(6)] forced-colors:border'

export interface CartaoPainelProps {
  /** Para quem aponta para o painel (aria-controls). */
  id?: string
  titulo: ReactNode
  /** Ref do título: quem abre o painel pode levar o foco a ele (o título é focável por programa). */
  refTitulo?: Ref<HTMLHeadingElement>
  refSecao?: Ref<HTMLElement>
  descricao?: ReactNode
  /** Botão de fechar (X) no canto do cartão. */
  fechar?: { rotulo: string; aoFechar: () => void }
  /** Rodapé do cartão (links, ações), separado do conteúdo por um fio. */
  rodape?: ReactNode
  className?: string
  children?: ReactNode
}

export function CartaoPainel({
  id,
  titulo,
  refTitulo,
  refSecao,
  descricao,
  fechar,
  rodape,
  className,
  children,
}: CartaoPainelProps) {
  const idTitulo = useId()
  return (
    <section ref={refSecao} id={id} aria-labelledby={idTitulo} className={cn('min-w-0', className)}>
      <Card className={CLASSE_CARTAO}>
        <CardHeader className="block">
          {/* Título e descrição à esquerda e o X no canto. Sem lugar para os dois lado a lado (coluna
              estreita, letra grande), o X sobe para uma linha só dele, no canto, e o texto fica com a
              largura toda (wrap-reverse: a linha que sobra vai para cima). */}
          <div className="flex flex-wrap-reverse items-end justify-end gap-x-4 gap-y-1">
            <div className="grid min-w-0 flex-[1_1_12rem] gap-1">
              <CardTitle className="text-lg font-semibold wrap-anywhere text-foreground">
                <h2 id={idTitulo} ref={refTitulo} tabIndex={refTitulo ? -1 : undefined} className="focus:outline-none">
                  {titulo}
                </h2>
              </CardTitle>
              {descricao && <CardDescription className="wrap-anywhere">{descricao}</CardDescription>}
            </div>
            {fechar && (
              <div className="-mt-1.5 -mr-2 shrink-0">
                <IconButton icone={X} rotulo={fechar.rotulo} onClick={fechar.aoFechar} />
              </div>
            )}
          </div>
        </CardHeader>
        {children !== undefined && (
          <CardContent className="block min-w-0 wrap-break-word">
            <DentroDeCartao>{children}</DentroDeCartao>
          </CardContent>
        )}
        {rodape && <CardFooter className="block border-t [.border-t]:pt-(--card-spacing)">{rodape}</CardFooter>}
      </Card>
    </section>
  )
}
