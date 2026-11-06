import type { Area } from '@/api/tipos'

/**
 * Espaço da ilustração no painel azul do login (a fachada do síndico, a rua de prédios da ODRCon).
 * Por enquanto não desenha nada: a web-viz pode preencher com um componente de src/components/viz/.
 * O painel do login funciona com ou sem ele; fica abaixo do texto, na largura do painel.
 */
export function MotivoLogin({ area }: { area: Area }) {
  void area
  return null
}
