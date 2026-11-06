import type { ComponentType } from 'react'
import { createBrowserRouter, Outlet, ScrollRestoration, type RouteObject } from 'react-router'
import { rotasOdrcon } from '@/areas/odrcon/rotas'
import { rotasSindico } from '@/areas/sindico/rotas'
import { LoginPagina } from '@/auth/LoginPagina'
import { TelaCarregando } from '@/components/TelaInteira'
import { EmptyState } from '@/components/ui/EmptyState'
import { pagina } from '@/lib/rotas'
import { Escolha } from '@/paginas/Escolha'
import { ErroRota, NaoEncontrada } from '@/paginas/Erros'

function Raiz() {
  return (
    <>
      <Outlet />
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
