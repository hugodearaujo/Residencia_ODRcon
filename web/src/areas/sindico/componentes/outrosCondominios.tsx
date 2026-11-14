// "Com você" nos outros condomínios de quem é síndico de mais de um: o vazio daqui não pode
// parecer um "tudo certo" quando há caso parado no condomínio ao lado.

import { Inbox } from 'lucide-react'
import { cn } from 'cn'
import { TextLink, useAgora } from '@/components/ui'
import { formatarRelativo, nomeCurto, pluralizar } from '@/lib/formato'
import { useComVoceEmOutros, type ComVoceNoCondominio } from '../condominio'

/** "3 casos, o mais antigo há 12 dias" · "1 caso, esperando há 2 dias" */
export function fraseComVoce({ total, maisAntigoDesde }: Pick<ComVoceNoCondominio, 'total' | 'maisAntigoDesde'>, agora?: number): string {
  const n = total ?? 0
  const casos = pluralizar(n, 'caso', 'casos')
  if (!maisAntigoDesde) return casos
  const ha = formatarRelativo(maisAntigoDesde, agora)
  return n === 1 ? `${casos}, esperando ${ha}` : `${casos}, o mais antigo ${ha}`
}

/**
 * Uma linha por condomínio com caso esperando: "Em Parque das Acácias: 3 casos, o mais antigo há
 * 12 dias. Abrir lá". Nada quando nenhum outro tem pendência (ou ainda não se sabe).
 */
export function ComVoceEmOutros({ cid, centralizar, className }: { cid: string; centralizar?: boolean; className?: string }) {
  const outros = useComVoceEmOutros(cid)
  const agora = useAgora()
  if (outros.length === 0) return null
  return (
    <div className={cn('flex flex-col gap-2', className)}>
      {outros.map((outro) => {
        const nome = nomeCurto(outro.condominio.nome)
        return (
          <p
            key={outro.condominio.id}
            className={cn('flex items-start gap-2 text-base text-pretty text-foreground', centralizar && 'justify-center text-center')}
          >
            <Inbox className="mt-0.5 size-5 shrink-0 text-pendente" aria-hidden />
            <span className="min-w-0">
              Em <strong className="font-semibold">{nome}</strong>: {fraseComVoce(outro, agora)}.{' '}
              <TextLink to={`/sindico/${outro.condominio.id}/com-voce`} aria-label={`Abrir lá: Com você em ${nome}`}>
                Abrir lá
              </TextLink>
            </span>
          </p>
        )
      })}
    </div>
  )
}

/** Há caso esperando em outro condomínio? (para o vazio daqui dizer "neste condomínio") */
export function useTemComVoceEmOutros(cid: string): boolean {
  return useComVoceEmOutros(cid).length > 0
}
