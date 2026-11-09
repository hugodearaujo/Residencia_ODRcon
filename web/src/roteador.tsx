import type { ComponentType } from 'react'
import {
  createBrowserRouter,
  Outlet,
  ScrollRestoration,
  useLocation,
  useNavigation,
  type RouteObject,
} from 'react-router'
import { rotasOdrcon } from '@/areas/odrcon/rotas'
import { rotasSindico } from '@/areas/sindico/rotas'
import { LoginPagina } from '@/auth/LoginPagina'
import { TelaCarregando } from '@/components/TelaInteira'
import { EmptyState } from '@/components/ui/EmptyState'
import { pagina } from '@/lib/rotas'
import { Escolha } from '@/paginas/Escolha'
import { ErroRota, NaoEncontrada } from '@/paginas/Erros'

const LOGIN = /^\/(sindico|odrcon)\/entrar\/?$/
const AREA = /^\/(sindico|odrcon)(\/|$)/

/**
 * Do login para dentro da área (entrou agora, ou já tinha sessão): enquanto a casca e a página
 * chegam (as duas vêm sob demanda), o esqueleto do painel, e não o formulário parado nem uma
 * tela vazia. O login em si continua no pedaço de entrada: sob demanda, ele custava ~120 ms a
 * mais de LCP no 4G (um pedido a mais antes do formulário).
 */
function useEntrandoNaArea(): boolean {
  const navegacao = useNavigation()
  const { pathname } = useLocation()
  const destino = navegacao.location?.pathname
  return navegacao.state === 'loading' && LOGIN.test(pathname) && !!destino && AREA.test(destino) && !LOGIN.test(destino)
}

function Raiz() {
  const entrando = useEntrandoNaArea()
  return (
    <>
      {entrando ? <TelaCarregando /> : <Outlet />}
      <ScrollRestoration />
    </>
  )
}

function GaleriaAusente() {
  return (
    <div className="mx-auto max-w-2xl px-4 py-16">
      <EmptyState
        titulo="Galeria ainda não existe"
        descricao="A web-viz cria src/components/viz/Galeria.tsx (export default) com a fachada, a rua de prédios e os gráficos."
      />
    </div>
  )
}

// Só no dev server: /_galeria abre a galeria de visualizações da web-viz, se o arquivo existir.
const rotasDev: RouteObject[] = import.meta.env.DEV
  ? [
      {
        path: '_galeria',
        lazy: async () => {
          const galerias = import.meta.glob<{ default: ComponentType }>('./components/viz/Galeria.tsx')
          const carregar = galerias['./components/viz/Galeria.tsx']
          if (!carregar) return { Component: GaleriaAusente }
          return { Component: (await carregar()).default }
        },
      },
      { path: '_componentes', lazy: pagina(() => import('./paginas/ComponentesDev')) },
    ]
  : []

export const roteador = createBrowserRouter([
  {
    element: <Raiz />,
    errorElement: <ErroRota />,
    hydrateFallbackElement: <TelaCarregando />,
    children: [
      { index: true, element: <Escolha /> },
      { path: 'sindico/entrar', element: <LoginPagina area="sindico" /> },
      { path: 'odrcon/entrar', element: <LoginPagina area="odrcon" /> },
      rotasSindico,
      rotasOdrcon,
      ...rotasDev,
      { path: '*', element: <NaoEncontrada /> },
    ],
  },
])
