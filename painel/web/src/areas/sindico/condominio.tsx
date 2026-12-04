import { useQueries } from '@tanstack/react-query'
import { Building } from 'lucide-react'
import { useEffect } from 'react'
import { Navigate, Outlet, useParams } from 'react-router'
import { chaves } from '@/api/chaves'
import { apiSindico } from '@/api/sindico'
import type { CondominioResumo } from '@/api/tipos'
import { useSessaoAtual } from '@/auth/sessao'
import { ButtonLink } from '@/components/ui/Button'
import { EmptyState } from '@/components/ui/EmptyState'
import { gravarArmazenado, lerArmazenado } from '@/lib/armazenamento'

const CHAVE_ULTIMO = 'sindico:condominio'

export interface ComVoceNoCondominio {
  condominio: CondominioResumo
  /** Casos na vez do síndico; null enquanto o resumo do condomínio não chegou (ou se falhou). */
  total: number | null
  /** Desde quando o mais antigo espera. */
  maisAntigoDesde: string | null
}

/**
 * "Com você" em cada condomínio da sessão, para quem é síndico de mais de um: o resumo do mês de
 * cada um, pedidos em paralelo e na mesma chave do useResumo(cid) (o do condomínio aberto vem do
 * mesmo cache da barra). Com um condomínio só, é a mesma consulta da barra: nada a mais.
 */
export function useComVoceNosCondominios(): ComVoceNoCondominio[] {
  const sessao = useSessaoAtual()
  return useQueries({
    queries: sessao.condominios.map((c) => ({
      queryKey: chaves.sindico.resumo(c.id),
      queryFn: () => apiSindico.resumo(c.id),
    })),
    combine: (resultados) =>
      sessao.condominios.map((condominio, i) => {
        const resumo = resultados[i]?.data
        return {
          condominio,
          total: resumo ? resumo.comVoce.total : null,
          maisAntigoDesde: resumo?.comVoce.maisAntigoDesde ?? null,
        }
      }),
  })
}

function instante(data: string | null): number {
  const t = data ? Date.parse(data) : NaN
  return Number.isNaN(t) ? Infinity : t
}

/** Os outros condomínios da sessão com caso esperando o síndico, o que espera há mais tempo primeiro. */
export function useComVoceEmOutros(cid: string): ComVoceNoCondominio[] {
  return useComVoceNosCondominios()
    .filter((c) => c.condominio.id !== cid && (c.total ?? 0) > 0)
    .sort((a, b) => instante(a.maisAntigoDesde) - instante(b.maisAntigoDesde))
}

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
