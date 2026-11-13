// Motivos de atenção de um condomínio (texto pronto do servidor) e a lista "Precisam de atenção".
// A bandeira é a mesma da rua de prédios: condomínio que levantou a bandeira.

import { ArrowRight, Flag } from 'lucide-react'
import { Link } from 'react-router'
import { cn } from 'cn'
import type { ItemAtencao } from '@/api/tipos'
import { Badge } from '@/components/ui'
import { CLASSE_LINHA_LISTA, CLASSE_LISTA, NomeCondominio } from './comum'

/** Versão curta para a tabela; o texto completo fica na dica e no rótulo acessível. */
export function rotuloCurtoMotivo(motivo: string): string {
  const acordo = /^acordo abaixo de (\d+\s*%)/i.exec(motivo)
  if (acordo) return `Acordo abaixo de ${acordo[1]}`
  if (/esperando o s[ií]ndico/i.test(motivo)) return 'Esperando o síndico'
  if (/^chamado sem resposta/i.test(motivo)) return 'Chamado sem resposta'
  return motivo
}

/**
 * Motivos como etiquetas com bandeira. `curtos` para caber na tabela (o texto completo vai na dica).
 * `decorativo` quando o mesmo texto já está no rótulo acessível em volta (ex.: link da linha).
 */
export function MotivosAtencao({
  motivos,
  curtos,
  decorativo,
  className,
}: {
  motivos: string[]
  curtos?: boolean
  decorativo?: boolean
  className?: string
}) {
  if (motivos.length === 0) return null
  return (
    <ul
      aria-label={decorativo ? undefined : 'Precisa de atenção'}
      aria-hidden={decorativo || undefined}
      className={cn('flex flex-wrap gap-1.5', className)}
    >
      {motivos.map((motivo) => (
        <li key={motivo} className="max-w-full">
          <Badge tom="pendente" icone={Flag} title={curtos ? motivo : undefined}>
            {curtos ? rotuloCurtoMotivo(motivo) : motivo}
          </Badge>
        </li>
      ))}
    </ul>
  )
}

/**
 * "Precisam de atenção": uma linha por condomínio, com a bandeira, o nome (que leva ao condomínio)
 * e os motivos por extenso logo abaixo, um atrás do outro. Dentro do cartão a lista vai de ponta a
 * ponta, como as linhas da tabela. `compacta`: como a marca de demonstração aparece (padrão: só o
 * ícone abaixo de 1024 px; `true`: só o ícone sempre).
 */
export function ListaAtencao({
  itens,
  compacta = 'celular',
  className,
}: {
  itens: ItemAtencao[]
  compacta?: boolean | 'celular'
  className?: string
}) {
  return (
    // Contêiner: numa lista estreita (celular pequeno, letra grande) a bandeira entra na linha do
    // nome e a seta sai, para o texto ficar com a largura toda em vez de partir as palavras.
    <ul className={cn(CLASSE_LISTA, '@container/atencao', className)}>
      {itens.map((item) => (
        <li
          key={item.condominioId}
          className={cn(
            'group relative flex items-start gap-3 py-3 transition-colors duration-150 hover:bg-muted/50',
            CLASSE_LINHA_LISTA,
          )}
        >
          <Flag className="mt-1 hidden size-4 shrink-0 text-pendente @[20rem]/atencao:block" strokeWidth={2.25} aria-hidden />
          {/* Palavra longa com a letra grande, em tela estreita, quebra em vez de passar da borda. */}
          <div className="min-w-0 flex-1 wrap-anywhere">
            <Link
              to={`/odrcon/condominios/${item.condominioId}`}
              className="font-semibold text-foreground decoration-primary/50 underline-offset-4 after:absolute after:inset-0 after:content-[''] hover:underline focus-visible:outline-none focus-visible:after:outline-2 focus-visible:after:outline-offset-[-2px] focus-visible:after:outline-anel"
            >
              <Flag
                className="mr-1.5 inline size-4 align-[-0.125em] text-pendente @[20rem]/atencao:hidden"
                strokeWidth={2.25}
                aria-hidden
              />
              <NomeCondominio nome={item.nome} demo={item.demo} compacta={compacta} />
            </Link>
            {/* Os motivos seguidos, separados por "·" (preso ao motivo de antes: nenhuma linha começa com ele). */}
            <ul className="mt-0.5 text-sm text-muted-foreground">
              {item.motivos.map((motivo, i) => (
                <li key={motivo} className="inline">
                  {motivo}
                  {i < item.motivos.length - 1 && <span aria-hidden>{' · '}</span>}
                </li>
              ))}
            </ul>
          </div>
          <ArrowRight
            className="mt-1 hidden size-4 shrink-0 text-muted-foreground transition-transform duration-150 group-hover:translate-x-0.5 @[20rem]/atencao:block"
            aria-hidden
          />
        </li>
      ))}
    </ul>
  )
}
