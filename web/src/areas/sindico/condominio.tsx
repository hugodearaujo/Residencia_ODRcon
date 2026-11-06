import { Building } from 'lucide-react'
import { useEffect } from 'react'
import { Navigate, Outlet, useParams } from 'react-router'
import type { CondominioResumo } from '@/api/tipos'
import { useSessaoAtual } from '@/auth/sessao'
import { ButtonLink } from '@/components/ui/Button'
import { EmptyState } from '@/components/ui/EmptyState'
import { gravarArmazenado, lerArmazenado } from '@/lib/armazenamento'

const CHAVE_ULTIMO = 'sindico:condominio'

/** Condomínio em foco: o da URL (/sindico/:cid/...) ou, fora dela (Minha conta), o último aberto. */
export function useCondominioAtual(): { cid: string; condominio: CondominioResumo } {
  const sessao = useSessaoAtual()
  const { cid: cidUrl } = useParams()
  const lista = sessao.condominios
  const escolhido =
    lista.find((c) => c.id === cidUrl) ?? lista.find((c) => c.id === lerArmazenado(CHAVE_ULTIMO)) ?? lista[0]
  if (!escolhido) throw new Error('Síndico sem condomínio na sessão')
  return { cid: escolhido.id, condominio: escolhido }
}

/** /sindico → abre o último condomínio usado (ou o primeiro). */
export function IrParaCondominio() {
  const sessao = useSessaoAtual()
  const ultimo = lerArmazenado(CHAVE_ULTIMO)
  const destino = sessao.condominios.find((c) => c.id === ultimo) ?? sessao.condominios[0]
  if (!destino) {
    return (
      <EmptyState
        icone={Building}
        titulo="Nenhum condomínio ligado à sua conta"
        descricao="Peça à ODRCon para vincular seu acesso ao condomínio. Use Suporte no WhatsApp."
      />
    )
  }
  return <Navigate to={`/sindico/${destino.id}`} replace />
}

/** Rotas /sindico/:cid/*: só abre condomínios da sessão e lembra o último aberto. */
export function ValidarCondominio() {
  const sessao = useSessaoAtual()
  const { cid } = useParams()
  const valido = sessao.condominios.some((c) => c.id === cid)

  useEffect(() => {
    if (valido && cid) gravarArmazenado(CHAVE_ULTIMO, cid)
  }, [valido, cid])

  if (!valido) {
    const primeiro = sessao.condominios[0]
    return (
      <EmptyState
        icone={Building}
        titulo="Este condomínio não está na sua conta"
        descricao="O endereço aponta para um condomínio do qual você não é síndico."
        acao={
          primeiro && (
            <ButtonLink to={`/sindico/${primeiro.id}`} variante="primario">
              Abrir {primeiro.nome}
            </ButtonLink>
          )
        }
      />
    )
  }
  return <Outlet />
}
