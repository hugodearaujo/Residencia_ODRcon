import type { RouteObject } from 'react-router'
import { ExigirSessao } from '@/auth/sessao'
import { pagina } from '@/lib/rotas'
import { ErroRota, NaoEncontrada } from '@/paginas/Erros'
import { ShellOdrcon } from './ShellOdrcon'

/** Área da equipe ODRCon. Páginas em ./paginas (um arquivo por rota, export default). */
export const rotasOdrcon: RouteObject = {
  path: 'odrcon',
  element: (
    <ExigirSessao area="odrcon">
      <ShellOdrcon />
    </ExigirSessao>
  ),
  children: [
    {
      errorElement: <ErroRota />,
      children: [
        { index: true, lazy: pagina(() => import('./paginas/VisaoGeral')) },
        { path: 'condominios', lazy: pagina(() => import('./paginas/Condominios')) },
        { path: 'condominios/novo', lazy: pagina(() => import('./paginas/CondominioNovo')) },
        { path: 'condominios/:id', lazy: pagina(() => import('./paginas/CondominioDetalhe')) },
        { path: 'condominios/:id/editar', lazy: pagina(() => import('./paginas/CondominioEditar')) },
        { path: 'sindicos', lazy: pagina(() => import('./paginas/Sindicos')) },
        { path: 'sindicos/novo', lazy: pagina(() => import('./paginas/SindicoNovo')) },
        { path: 'sindicos/:userId', lazy: pagina(() => import('./paginas/SindicoDetalhe')) },
        { path: 'suporte', lazy: pagina(() => import('./paginas/Suporte')) },
        { path: 'suporte/:id', lazy: pagina(() => import('./paginas/ChamadoDetalhe')) },
        { path: 'conta', lazy: pagina(() => import('./paginas/Conta')) },
        { path: '*', element: <NaoEncontrada /> },
      ],
    },
  ],
}
