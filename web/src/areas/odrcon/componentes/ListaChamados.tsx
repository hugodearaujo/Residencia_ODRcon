// Caixa de entrada dos chamados: não lidos em destaque, idade sem resposta e situação.

import { Flag, Hourglass } from 'lucide-react'
import { Link } from 'react-router'
import type { ChamadoLinha } from '@/api/tipos'
import { Badge, RelativeTime, StatusChamadoBadge } from '@/components/ui'
import { cx } from '@/lib/cx'
import { formatarHoras } from '@/lib/formato'
import { ROTULO_CATEGORIA_CHAMADO } from '@/lib/rotulos'
import { NomeCondominio } from './comum'

/** Horas desde a última mensagem do síndico sem resposta da ODRCon; 48 h ou mais levanta a bandeira. */
export function SemResposta({ horas, className }: { horas: number; className?: string }) {
  const atrasado = horas >= 48
  return (
    <Badge tom="pendente" icone={atrasado ? Flag : Hourglass} className={cx(atrasado && 'font-semibold', className)}>
      Sem resposta há {formatarHoras(horas)}
    </Badge>
  )
}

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
    <ul className={cx('divide-y divide-fio overflow-hidden rounded-md border border-fio bg-superficie', className)}>
      {chamados.map((c) => (
        <ItemChamado key={c.id} chamado={c} mostrarCondominio={mostrarCondominio} />
      ))}
    </ul>
  )
}

function ItemChamado({ chamado: c, mostrarCondominio }: { chamado: ChamadoLinha; mostrarCondominio: boolean }) {
  return (
    <li
      className={cx(
        'relative flex flex-col gap-2 px-4 py-3.5 transition-colors duration-150 hover:bg-chao sm:flex-row sm:items-start sm:gap-6',
        c.naoLido && 'bg-marca-fundo/45',
      )}
    >
      <div className="flex min-w-0 flex-1 gap-3">
        <span
          aria-hidden
          className={cx('mt-2 size-2 shrink-0 rounded-full', c.naoLido ? 'bg-marca' : 'border border-fio-controle')}
        />
        <div className="min-w-0">
          <Link
            to={`/odrcon/suporte/${c.id}`}
            className={cx(
              'text-tinta decoration-marca/50 underline-offset-4 after:absolute after:inset-0 after:content-[""] hover:underline',
              'focus-visible:outline-none focus-visible:after:outline-2 focus-visible:after:outline-offset-[-2px] focus-visible:after:outline-anel',
              c.naoLido ? 'font-semibold' : 'font-medium',
            )}
          >
            {c.naoLido && <span className="sr-only">Não lido: </span>}
            {c.assunto}
          </Link>
          <p className="mt-0.5 text-sm text-tinta-2">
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
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 pl-5 sm:max-w-[18rem] sm:flex-col sm:items-end sm:pl-0">
        <span className="flex flex-wrap items-center gap-1.5 sm:justify-end">
          {c.semRespostaHaHoras !== null && c.status !== 'resolvido' && <SemResposta horas={c.semRespostaHaHoras} />}
          <StatusChamadoBadge status={c.status} />
        </span>
        <span className="text-sm whitespace-nowrap text-tinta-2">
          Atualizado <RelativeTime em={c.atualizadoEm} />
        </span>
      </div>
    </li>
  )
}
