import { Building, LayoutGrid } from 'lucide-react'
import type { Area } from '@/api/tipos'
import { SegmentedControl } from '@/components/ui/SegmentedControl'
import { cx } from '@/lib/cx'
import { useVisualControle, type Visual } from '@/lib/visual'

const OPCOES = [
  { valor: 'predio' as const, rotulo: 'Prédio', icone: Building },
  { valor: 'padrao' as const, rotulo: 'Padrão', icone: LayoutGrid },
]

/** "Visual: Prédio | Padrão" — muda a visão geral (e o topo do detalhe do condomínio na ODRCon). */
export function SeletorVisual({ area, sobrePlaca, larguraTotal }: { area: Area; sobrePlaca?: boolean; larguraTotal?: boolean }) {
  const [visual, definir] = useVisualControle(area)
  return (
    <div className={cx('flex items-center gap-2.5', larguraTotal && 'flex-col items-stretch gap-1.5')}>
      <span aria-hidden className={cx('text-sm', sobrePlaca ? 'text-gravado-2' : 'text-tinta-2')}>
        Visual
      </span>
      <SegmentedControl<Visual>
        rotulo="Visual da visão geral"
        opcoes={OPCOES}
        valor={visual}
        aoMudar={definir}
        tamanho="sm"
        sobrePlaca={sobrePlaca}
        larguraTotal={larguraTotal}
        // Na largura toda, as opções partem do tamanho do conteúdo (e não de zero): com a letra grande
        // num painel estreito, a segunda desce para a linha de baixo em vez de passar por cima da primeira.
        className={larguraTotal ? '[&>[role=radio]]:basis-auto' : undefined}
      />
    </div>
  )
}
