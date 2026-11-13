// Caixa de entrada dos chamados: não lidos em destaque, idade sem resposta e situação.

import { Flag, Hourglass } from 'lucide-react'
import { Link } from 'react-router'
import { cn } from 'cn'
import type { ChamadoLinha } from '@/api/tipos'
import { Badge, RelativeTime, StatusChamadoBadge } from '@/components/ui'
import { formatarHoras } from '@/lib/formato'
import { ROTULO_CATEGORIA_CHAMADO } from '@/lib/rotulos'
import { CLASSE_LINHA_LISTA, CLASSE_LISTA, NomeCondominio } from './comum'

/** Horas desde a última mensagem do síndico sem resposta da ODRCon; 48 h ou mais levanta a bandeira. */
export function SemResposta({ horas, className }: { horas: number; className?: string }) {
  const atrasado = horas >= 48
  return (
    <Badge tom="pendente" icone={atrasado ? Flag : Hourglass} className={cn(atrasado && 'font-semibold', className)}>
      Sem resposta há {formatarHoras(horas)}
    </Badge>
  )
}

/**
 * Lista de chamados. Fora de cartão (a página Suporte) fica num contêiner com fio, como a tabela;
 * dentro de um cartão (o condomínio) vai de ponta a ponta, sem borda nem fundo próprios.
 */
export function ListaChamados({
  chamados,
  mostrarCondominio = true,
  className,
}: {
  chamados: ChamadoLinha[]
  mostrarCondominio?: boolean
  className?: string
}) {
  return (
    // Contêiner: numa lista estreita (celular pequeno, letra grande) o ponto de não lido entra na
    // linha do assunto, para o texto ficar com a largura toda.
    <ul className={cn(CLASSE_LISTA, '@container/chamados', className)}>
      {chamados.map((c) => (
        <ItemChamado key={c.id} chamado={c} mostrarCondominio={mostrarCondominio} />
      ))}
    </ul>
  )
}

function ItemChamado({ chamado: c, mostrarCondominio }: { chamado: ChamadoLinha; mostrarCondominio: boolean }) {
  return (
    <li
      className={cn(
        'relative flex flex-col gap-2 py-3.5 transition-colors duration-150 sm:flex-row sm:items-start sm:gap-6',
        CLASSE_LINHA_LISTA,
        c.naoLido ? 'bg-marca-fundo/45 hover:bg-marca-fundo/60' : 'hover:bg-muted/50',
      )}
    >
      <div className="flex min-w-0 flex-1 gap-3">
        <span
          aria-hidden
          className={cn(
            'mt-2 hidden size-2 shrink-0 rounded-full @[20rem]/chamados:block',
            c.naoLido ? 'bg-marca' : 'border border-fio-controle',
          )}
        />
        <div className="min-w-0 wrap-anywhere">
          <span
            aria-hidden
            className={cn(
              'mr-2 inline-block size-2 rounded-full align-middle @[20rem]/chamados:hidden',
              c.naoLido ? 'bg-marca' : 'border border-fio-controle',
            )}
          />
          <Link
            to={`/odrcon/suporte/${c.id}`}
            className={cn(
              'text-foreground decoration-primary/50 underline-offset-4 after:absolute after:inset-0 after:content-[""] hover:underline',
              'focus-visible:outline-none focus-visible:after:outline-2 focus-visible:after:outline-offset-[-2px] focus-visible:after:outline-anel',
              c.naoLido ? 'font-semibold' : 'font-medium',
            )}
          >
            {c.naoLido && <span className="sr-only">Não lido: </span>}
            {c.assunto}
          </Link>
          <p className="mt-0.5 text-sm text-muted-foreground">
            {mostrarCondominio && (
              <>
                <NomeCondominio nome={c.condominio.nome} demo={c.condominio.demo} compacta="celular" />
                {' · '}
              </>
            )}
            {ROTULO_CATEGORIA_CHAMADO[c.categoria]} · aberto <RelativeTime em={c.abertoEm} />
          </p>
        </div>
      </div>
      {/* Situação e idade à direita no computador; no celular, embaixo, alinhadas com o assunto.
          "Atualizado há N dias" quebra a linha quando não cabe (letra grande), em vez de ser cortado. */}
      <div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1.5 @[20rem]/chamados:max-sm:pl-5 sm:max-w-[18rem] sm:shrink-0 sm:flex-col sm:items-end">
        <span className="flex max-w-full flex-wrap items-center gap-1.5 sm:justify-end">
          {c.semRespostaHaHoras !== null && c.status !== 'resolvido' && <SemResposta horas={c.semRespostaHaHoras} />}
          <StatusChamadoBadge status={c.status} />
        </span>
        <span className="text-sm text-muted-foreground sm:whitespace-nowrap">
          Atualizado <RelativeTime em={c.atualizadoEm} />
        </span>
      </div>
    </li>
  )
}
