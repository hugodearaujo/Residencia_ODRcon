import { createContext, useContext, useId, type ReactNode } from 'react'
import { cn } from 'cn'
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/shadcn/card'

// Onde a seção está: dentro de um cartão (a seção vira plana, nunca cartão dentro de cartão) e
// dentro de outra seção (o título desce para h3).
interface Contexto {
  cartao: boolean
  secao: boolean
}

const ContextoSecao = createContext<Contexto>({ cartao: false, secao: false })

/**
 * Marca o conteúdo como já estando dentro de um cartão (um Card do shadcn montado à mão, um
 * painel): Section e DocumentoTexto lá dentro ficam planos.
 */
export function DentroDeCartao({ children }: { children: ReactNode }) {
  const contexto = useContext(ContextoSecao)
  return <ContextoSecao.Provider value={{ ...contexto, cartao: true }}>{children}</ContextoSecao.Provider>
}

/** true quando o componente está dentro de um cartão (Section em cartão, DocumentoTexto, DentroDeCartao). */
export function useDentroDeCartao(): boolean {
  return useContext(ContextoSecao).cartao
}

/** Onde o componente está: dentro de um cartão e/ou de uma Section (para descer o título para h3). */
export function useContextoSecao(): Contexto {
  return useContext(ContextoSecao)
}

export interface SectionProps {
  titulo: ReactNode
  descricao?: ReactNode
  acoes?: ReactNode
  /**
   * cartao (padrão): Card do shadcn sobre o chão, com o título, a descrição e as ações no cabeçalho.
   * plana: sem cartão, título e conteúdo direto no fundo (subseção, ou conteúdo que já é a
   * moldura da página).
   * painel: nome antigo do cartão, aceito por compatibilidade.
   * Dentro de outro cartão (ou de outra seção em cartão) a seção é sempre plana.
   */
  variante?: 'cartao' | 'plana' | 'painel'
  /** Nível do título: 2, ou 3 para subseções (padrão: 3 dentro de outra seção, 2 fora). */
  nivel?: 2 | 3
  id?: string
  className?: string
  children: ReactNode
}

/** Região da página com título: um cartão do shadcn ou, aninhada, uma subseção plana. */
export function Section({ titulo, descricao, acoes, variante = 'cartao', nivel, id, className, children }: SectionProps) {
  const idTitulo = useId()
  const contexto = useContext(ContextoSecao)
  const plana = variante === 'plana' || contexto.cartao
  const nivelTitulo = nivel ?? (contexto.secao ? 3 : 2)
  const Titulo = nivelTitulo === 2 ? 'h2' : 'h3'
  const conteudo = (
    <ContextoSecao.Provider value={{ cartao: !plana || contexto.cartao, secao: true }}>{children}</ContextoSecao.Provider>
  )

  // O título (e a descrição) ficam juntos à esquerda; as ações descem para baixo deles quando
  // não cabem ao lado (coluna estreita, celular, letra grande).
  const classeCabecalho = 'flex flex-wrap items-start justify-between gap-x-4 gap-y-3'
  // Palavra longa com letra grande, em tela estreita, quebra em vez de passar da borda.
  const classeTextos = 'grid min-w-0 flex-[1_1_14rem] gap-1 wrap-anywhere'
  const classeTitulo = cn('font-semibold text-foreground', nivelTitulo === 2 ? 'text-lg' : 'text-base')

  if (plana) {
    return (
      <section id={id} aria-labelledby={idTitulo} data-slot="secao" data-variante="plana" className={cn('min-w-0', className)}>
        <div className={classeCabecalho}>
          <div className={classeTextos}>
            <Titulo id={idTitulo} className={classeTitulo}>
              {titulo}
            </Titulo>
            {descricao && <p className="text-sm text-muted-foreground">{descricao}</p>}
          </div>
          {acoes && <div className="flex flex-wrap items-center gap-2">{acoes}</div>}
        </div>
        <div className="mt-4 wrap-break-word">{conteudo}</div>
      </section>
    )
  }

  return (
    <section id={id} aria-labelledby={idTitulo} data-slot="secao" data-variante="cartao" className={cn('min-w-0', className)}>
      <Card
        className={cn(
          // 16 px de folga no celular, 24 px a partir de 640 px; o corpo em text-base, como o resto da página.
          // Sem o overflow-hidden do Card: o anel de foco perto da borda não é cortado e um conteúdo
          // largo demais continua alcançável (em vez de sumir dentro do cartão).
          'h-full overflow-visible text-base [--card-spacing:--spacing(4)] sm:[--card-spacing:--spacing(6)]',
          // Alto contraste apaga sombras (e o anel do cartão é uma sombra): lá ele ganha um fio de verdade.
          'forced-colors:border',
          // Se mesmo assim cair dentro de um Card montado à mão, perde a cara de cartão.
          'in-data-[slot=card]:rounded-none in-data-[slot=card]:bg-transparent in-data-[slot=card]:py-0 in-data-[slot=card]:shadow-none in-data-[slot=card]:ring-0 in-data-[slot=card]:[--card-spacing:0px] in-data-[slot=card]:gap-4',
        )}
      >
        <CardHeader className={classeCabecalho}>
          <div className={classeTextos}>
            <CardTitle className={classeTitulo}>
              <Titulo id={idTitulo}>{titulo}</Titulo>
            </CardTitle>
            {descricao && <CardDescription>{descricao}</CardDescription>}
          </div>
          {acoes && <CardAction className="flex flex-wrap items-center gap-2">{acoes}</CardAction>}
        </CardHeader>
        {/* block: o conteúdo segue o fluxo normal (margens e espaços das páginas), sem o flex com gap do CardContent. */}
        <CardContent className="block min-w-0 wrap-break-word">{conteudo}</CardContent>
      </Card>
    </section>
  )
}
