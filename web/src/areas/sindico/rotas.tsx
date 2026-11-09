import type { RouteObject } from 'react-router'
import { ExigirSessao } from '@/auth/sessao'
import { pagina } from '@/lib/rotas'
import { ErroRota, NaoEncontrada } from '@/paginas/Erros'
import { IrParaCondominio, ValidarCondominio } from './condominio'

/**
 * Área do síndico. Páginas em ./paginas (um arquivo por rota, export default).
 * Dentro delas: useCondominioAtual() → { cid, condominio }; useParams() para :id.
 * A casca (barras e menus) também vem sob demanda: o login não baixa o Radix dos menus, e o
 * React Router busca a casca e a página juntas, em paralelo.
 */
export const rotasSindico: RouteObject = {
  path: 'sindico',
  lazy: async () => {
    const { ShellSindico } = await import('./ShellSindico')
    return {
      Component: function AreaSindico() {
        return (
          <ExigirSessao area="sindico">
            <ShellSindico />
          </ExigirSessao>
        )
      },
    }
  },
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
