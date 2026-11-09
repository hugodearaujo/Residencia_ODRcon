import { createContext, useContext, type ReactNode } from 'react'
import { Navigate, useLocation } from 'react-router'
import { useSessaoQuery } from '@/api/auth'
import type { Area, Sessao } from '@/api/tipos'
import { TelaCarregando, TelaFalha } from '@/components/TelaInteira'

const ContextoSessao = createContext<Sessao | null>(null)

/**
 * Sessão de uma área: { sessao, carregando, erro }. `sessao` só vem preenchida se o login atual
 * for desta área (quem entrou como síndico não tem sessão na área da ODRCon).
 */
export function useSessao(area: Area) {
  const consulta = useSessaoQuery()
  const sessao = consulta.data && consulta.data.area === area ? consulta.data : null
  return {
    sessao,
    carregando: consulta.isPending,
    erro: consulta.isError ? consulta.error : null,
    recarregar: consulta.refetch,
  }
}

/** Sessão já validada pela rota protegida. Só funciona dentro de <ExigirSessao>. */
export function useSessaoAtual(): Sessao {
  const sessao = useContext(ContextoSessao)
  if (!sessao) throw new Error('useSessaoAtual() usado fora de <ExigirSessao>')
  return sessao
}

/** Guarda de rota: sem sessão da área → login da área com ?voltar=<caminho atual>. */
export function ExigirSessao({ area, children }: { area: Area; children: ReactNode }) {
  const { sessao, carregando, erro, recarregar } = useSessao(area)
  const local = useLocation()

  if (carregando) return <TelaCarregando />
  if (erro) return <TelaFalha erro={erro} aoTentarDeNovo={() => void recarregar()} />
  if (!sessao) {
    const voltar = encodeURIComponent(local.pathname + local.search)
    // O esqueleto fica na tela até o login aparecer (nada de página vazia no meio do caminho).
    return (
      <>
        <TelaCarregando />
        <Navigate to={`/${area}/entrar?voltar=${voltar}`} replace />
      </>
    )
  }
  return <ContextoSessao.Provider value={sessao}>{children}</ContextoSessao.Provider>
}

/** Destino depois do login: o ?voltar= (se for desta área) ou a página inicial da área. */
export function destinoAposLogin(sessao: Sessao, voltar: string | null): string {
  const area = sessao.area
  if (voltar && voltar.startsWith(`/${area}`) && !voltar.startsWith(`/${area}/entrar`) && !voltar.startsWith('//')) {
    return voltar
  }
  if (area === 'odrcon') return '/odrcon'
  const primeiro = sessao.condominios[0]
  return primeiro ? `/sindico/${primeiro.id}` : '/sindico'
}
