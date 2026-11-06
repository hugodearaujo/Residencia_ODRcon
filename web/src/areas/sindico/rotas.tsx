import type { RouteObject } from 'react-router'
import { ExigirSessao } from '@/auth/sessao'
import { pagina } from '@/lib/rotas'
import { ErroRota, NaoEncontrada } from '@/paginas/Erros'
import { IrParaCondominio, ValidarCondominio } from './condominio'
import { ShellSindico } from './ShellSindico'

/**
 * Área do síndico. Páginas em ./paginas (um arquivo por rota, export default).
 * Dentro delas: useCondominioAtual() → { cid, condominio }; useParams() para :id.
 */
export const rotasSindico: RouteObject = {
  path: 'sindico',
  element: (
    <ExigirSessao area="sindico">
      <ShellSindico />
    </ExigirSessao>
  ),
  children: [
    {
      errorElement: <ErroRota />,
      children: [
        { index: true, element: <IrParaCondominio /> },
        { path: 'conta', lazy: pagina(() => import('./paginas/Conta')) },
        {
          path: ':cid',
          element: <ValidarCondominio />,
          children: [
            { index: true, lazy: pagina(() => import('./paginas/VisaoGeral')) },
            { path: 'com-voce', lazy: pagina(() => import('./paginas/ComVoce')) },
            { path: 'dialogos', lazy: pagina(() => import('./paginas/Dialogos')) },
            { path: 'dialogos/:id', lazy: pagina(() => import('./paginas/DialogoDetalhe')) },
            { path: 'moradores', lazy: pagina(() => import('./paginas/Moradores')) },
            { path: 'regras', lazy: pagina(() => import('./paginas/Regras')) },
            { path: 'condominio', lazy: pagina(() => import('./paginas/Condominio')) },
            { path: 'suporte', lazy: pagina(() => import('./paginas/Suporte')) },
            { path: 'suporte/:id', lazy: pagina(() => import('./paginas/ChamadoDetalhe')) },
            { path: '*', element: <NaoEncontrada /> },
          ],
        },
      ],
    },
  ],
}
