import { ArrowLeft, RotateCw, SearchX, TriangleAlert } from 'lucide-react'
import { isRouteErrorResponse, useLocation, useRouteError } from 'react-router'
import { ApiError, areaDaUrl } from '@/api/http'
import { Button, ButtonLink } from '@/components/ui/Button'
import { EmptyState } from '@/components/ui/EmptyState'
import { useTituloDocumento } from '@/components/ui/PageHeader'

/** Página inexistente (dentro ou fora das áreas). */
export function NaoEncontrada() {
  useTituloDocumento('Página não encontrada')
  const { pathname } = useLocation()
  const inicio = pathname.startsWith('/odrcon') ? '/odrcon' : pathname.startsWith('/sindico') ? '/sindico' : '/'
  return (
    <div className="mx-auto max-w-2xl px-4 py-16">
      <EmptyState
        icone={SearchX}
        titulo="Página não encontrada"
        descricao="O endereço pode ter mudado ou estar incompleto. Volte ao início e siga pelo menu."
        acao={
          <ButtonLink to={inicio} variante="primario" icone={ArrowLeft}>
            Voltar ao início
          </ButtonLink>
        }
      />
    </div>
  )
}

/** Erro inesperado numa rota (inclusive falha ao baixar uma página depois de uma atualização). */
export function ErroRota() {
  const erro = useRouteError()
  const { pathname } = useLocation()
  useTituloDocumento('Algo deu errado')

  if (isRouteErrorResponse(erro) && erro.status === 404) return <NaoEncontrada />
  if (import.meta.env.DEV) console.error(erro)

  const falhaDeCarga =
    erro instanceof Error && /dynamically imported module|Importing a module script failed|error loading/i.test(erro.message)
  const area = areaDaUrl(pathname)

  return (
    <div className="mx-auto max-w-2xl px-4 py-16">
      <EmptyState
        icone={TriangleAlert}
        titulo={falhaDeCarga ? 'O painel foi atualizado' : 'Algo deu errado nesta página'}
        descricao={
          falhaDeCarga
            ? 'Recarregue a página para usar a versão nova.'
            : erro instanceof ApiError
              ? erro.erro
              : 'Recarregue a página. Se continuar, avise a ODRCon pelo Suporte.'
        }
        acao={
          <>
            <Button variante="primario" icone={RotateCw} onClick={() => window.location.reload()}>
              Recarregar
            </Button>
            <ButtonLink to={`/${area}`}>Ir para o início</ButtonLink>
          </>
        }
      />
    </div>
  )
}
