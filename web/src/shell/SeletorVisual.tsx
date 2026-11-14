import { Building, LayoutGrid } from 'lucide-react'
import type { Area } from '@/api/tipos'
import { SegmentedControl } from '@/components/ui/SegmentedControl'
import { cx } from '@/lib/cx'
import { useVisualControle, type Visual } from '@/lib/visual'

const OPCOES = [
  { valor: 'predio' as const, rotulo: 'Prédio', icone: Building },
  { valor: 'padrao' as const, rotulo: 'Padrão', icone: LayoutGrid },
]

/**
 * "Visual: Prédio | Padrão", nas ações do cabeçalho das páginas que ele muda (a visão geral das duas
 * áreas e o detalhe do condomínio na ODRCon), e só nelas:
 *   <PageHeader titulo="Visão geral" acoes={<SeletorVisual area="sindico" />} />
 * Na altura dos botões ao lado (36 px; 44 px no toque). Sem lugar ao lado do rótulo (letra grande,
 * celular estreito), as opções descem para a linha de baixo.
 */
export function SeletorVisual({ area, className }: { area?: Area; className?: string }) {
  const [visual, definir] = useVisualControle(area)
  return (
    <div className={cx('flex flex-wrap items-center gap-x-2.5 gap-y-1.5', className)}>
      <span aria-hidden className="text-sm text-muted-foreground">
        Visual
      </span>
      <SegmentedControl<Visual> rotulo="Visual da página" opcoes={OPCOES} valor={visual} aoMudar={definir} />
    </div>
  )
}
