import { useSyncExternalStore } from 'react'
import { formatarData, formatarDataHora, formatarRelativo } from '@/lib/formato'

// Um único relógio para a página inteira, atualizado a cada minuto.
let agora = Date.now()
const ouvintes = new Set<() => void>()
let intervalo: number | undefined

function assinar(ouvinte: () => void) {
  ouvintes.add(ouvinte)
  if (intervalo === undefined) {
    intervalo = window.setInterval(() => {
      agora = Date.now()
      for (const o of ouvintes) o()
    }, 60_000)
  }
  return () => {
    ouvintes.delete(ouvinte)
    if (ouvintes.size === 0 && intervalo !== undefined) {
      window.clearInterval(intervalo)
      intervalo = undefined
    }
  }
}

/** Instante atual que se atualiza a cada minuto (para idades como "há 5 h"). */
export function useAgora(): number {
  return useSyncExternalStore(
    assinar,
    () => agora,
    () => agora,
  )
}

export interface RelativeTimeProps {
  /** ISO-8601 */
  em: string | null | undefined
  /** "relativo" (padrão): "há 5 h". "data": "06/11/2026". "dataHora": "06/11/2026 às 14:03". */
  formato?: 'relativo' | 'data' | 'dataHora'
  className?: string
}

/** <time> com o tempo relativo ("há 5 h") e a data completa na dica. */
export function RelativeTime({ em, formato = 'relativo', className }: RelativeTimeProps) {
  const instante = useAgora()
  if (!em) return <span className={className}>—</span>
  const texto =
    formato === 'data' ? formatarData(em) : formato === 'dataHora' ? formatarDataHora(em) : formatarRelativo(em, instante)
  return (
    <time dateTime={em} title={formatarDataHora(em)} className={className}>
      {texto}
    </time>
  )
}
