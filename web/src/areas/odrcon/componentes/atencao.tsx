// Motivos de atenção de um condomínio (texto pronto do servidor) e a lista "Precisam de atenção".
// A bandeira é a mesma da rua de prédios: condomínio que levantou a bandeira.

import { ArrowRight, Flag } from 'lucide-react'
import { Link } from 'react-router'
import type { ItemAtencao } from '@/api/tipos'
import { Badge } from '@/components/ui'
import { cx } from '@/lib/cx'
import { NomeCondominio } from './comum'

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
      className={cx('flex flex-wrap gap-1.5', className)}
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
 * "Precisam de atenção": condomínio e motivos, cada um levando ao condomínio. `compacta`: como a
 * marca de demonstração aparece (padrão: só o ícone abaixo de 1024 px). Em coluna estreita, `true`
 * deixa só o ícone sempre, para a etiqueta não empurrar o nome para várias linhas.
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
    <ul className={cx('divide-y divide-fio border-y border-fio', className)}>
      {itens.map((item) => (
        <li key={item.condominioId} className="group relative flex items-start gap-3 py-3 transition-colors duration-150 hover:bg-superficie">
          <Flag className="mt-1 size-4 shrink-0 text-pendente" strokeWidth={2.25} aria-hidden />
          <div className="min-w-0 flex-1">
            <Link
              to={`/odrcon/condominios/${item.condominioId}`}
              className="font-semibold text-tinta decoration-marca/50 underline-offset-4 after:absolute after:inset-0 after:content-[''] hover:underline focus-visible:outline-none focus-visible:after:outline-2 focus-visible:after:outline-offset-[-2px] focus-visible:after:outline-anel"
            >
              <NomeCondominio nome={item.nome} demo={item.demo} compacta={compacta} />
            </Link>
            <ul className="mt-1 flex flex-col gap-0.5 text-base text-tinta-2">
              {item.motivos.map((motivo) => (
                <li key={motivo}>{motivo}</li>
              ))}
            </ul>
          </div>
          <ArrowRight
            className="mt-1 size-4 shrink-0 text-tinta-2 transition-transform duration-150 group-hover:translate-x-0.5"
            aria-hidden
          />
        </li>
      ))}
    </ul>
  )
}
