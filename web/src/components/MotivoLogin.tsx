import type { Area } from '@/api/tipos'
import { ArteLogin } from '@/components/viz/ArteLogin'

/**
 * Ilustração do painel azul do login: a fachada (síndico) ou a rua de prédios (ODRCon),
 * desenhadas pela web-viz em src/components/viz/ArteLogin.tsx. Decorativa: preenche a caixa que a recebe.
 */
export function MotivoLogin({ area }: { area: Area }) {
  return <ArteLogin area={area} className="h-full w-full" />
}
