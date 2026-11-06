import { useNavigate } from 'react-router'
import { useSair } from '@/api/auth'
import type { Area } from '@/api/tipos'

/** Encerra a sessão e volta para o login da área (mesmo se o servidor não responder). */
export function useSairDaConta(area: Area) {
  const sair = useSair()
  const navegar = useNavigate()
  return {
    sair: () =>
      sair.mutate(undefined, {
        onSettled: () => navegar(`/${area}/entrar`, { replace: true }),
      }),
    saindo: sair.isPending,
  }
}
