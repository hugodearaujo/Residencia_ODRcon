import { ArrowLeft, RotateCw, SearchX, TriangleAlert } from 'lucide-react'
import type { ReactNode } from 'react'
import { isRouteErrorResponse, useLocation, useRouteError } from 'react-router'
import { ApiError, areaDaUrl } from '@/api/http'
import { MarcaNoClaro, RodapeVersao } from '@/components/TelaInteira'
import { Button, ButtonLink } from '@/components/ui/Button'
import { EmptyState } from '@/components/ui/EmptyState'
import { useTituloDocumento } from '@/components/ui/PageHeader'
import { useDentroDaMoldura } from '@/shell/moldura'

/**
 * Dentro da moldura de uma área, o aviso ocupa o lugar da página. Fora dela (endereço que não é de
 * área nenhuma, ou erro antes de a moldura existir), a tela é das de entrada: a marca acima e a
 * versão embaixo, sobre o chão.
 */
function LugarDoErro({ children }: { children: ReactNode }) {
  const dentro = useDentroDaMoldura()
  if (dentro) return <div className="mx-auto max-w-2xl py-6 lg:py-12">{children}</div>
  return (
    <div className="flex min-h-svh flex-col items-center justify-center gap-6 px-4 py-8 sm:p-6 md:p-10">
      <header className="w-full max-w-xl">
        <MarcaNoClaro subtitulo="Painel de gestão" />
      </header>
      {/* Sozinho no chão, o aviso vira um cartão de papel */}
      <main className="w-full max-w-xl [&>[data-slot=empty]]:bg-card [&>[data-slot=empty]]:shadow-xs">{children}</main>
      <footer className="w-full max-w-xl">
        <RodapeVersao />
      </footer>
    </div>
  )
}

/** Página inexistente (dentro ou fora das áreas). */
export function NaoEncontrada() {
  useTituloDocumento('Página não encontrada')
  const { pathname } = useLocation()
  const inicio = pathname.startsWith('/odrcon') ? '/odrcon' : pathname.startsWith('/sindico') ? '/sindico' : '/'
  return (
    <LugarDoErro>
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
    </LugarDoErro>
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
    <LugarDoErro>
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
    </LugarDoErro>
  )
}
