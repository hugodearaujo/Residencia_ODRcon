import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { RouterProvider } from 'react-router/dom'
import { consultaSessao } from '@/api/auth'
import { ApiError } from '@/api/http'
import { Toaster } from '@/components/ui/Toast'
import { TooltipProvider } from '@/components/ui/Tooltip'
import { roteador } from '@/roteador'
import './index.css'

const clienteConsultas = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      refetchOnWindowFocus: true,
      // 4xx não melhora tentando de novo; falha de rede e 5xx tentam mais duas vezes.
      retry: (falhas, erro) => {
        if (erro instanceof ApiError && erro.status >= 400 && erro.status < 500) return false
        return falhas < 2
      },
    },
    mutations: { retry: false },
  },
})

// Nas áreas, a sessão é pedida já na partida, enquanto os pedaços da rota (lazy) ainda
// chegam: a guarda da rota e o login encontram a resposta pronta em vez de pedi-la depois.
if (/^\/(sindico|odrcon)(\/|$)/.test(window.location.pathname)) {
  void clienteConsultas.prefetchQuery(consultaSessao)
}

const raiz = document.getElementById('raiz')
if (!raiz) throw new Error('Elemento #raiz não encontrado')

createRoot(raiz).render(
  <StrictMode>
    <QueryClientProvider client={clienteConsultas}>
      <TooltipProvider>
        <RouterProvider router={roteador} />
        <Toaster />
      </TooltipProvider>
    </QueryClientProvider>
  </StrictMode>,
)
