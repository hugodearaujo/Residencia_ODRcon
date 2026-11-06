import type { LucideIcon } from 'lucide-react'
import { CircleAlert, CircleCheck, Info, RotateCw, TriangleAlert } from 'lucide-react'
import type { ReactNode } from 'react'
import { mensagemDeErro } from '@/api/http'
import { cx } from '@/lib/cx'
import { Button } from './Button'

export type TomCallout = 'info' | 'aviso' | 'erro' | 'sucesso'

const ESTILO: Record<TomCallout, { caixa: string; icone: string; Icone: LucideIcon }> = {
  info: { caixa: 'border-info/35 bg-info-fundo', icone: 'text-info', Icone: Info },
  aviso: { caixa: 'border-pendente/35 bg-pendente-fundo', icone: 'text-pendente', Icone: TriangleAlert },
  erro: { caixa: 'border-critico/35 bg-critico-fundo', icone: 'text-critico', Icone: CircleAlert },
  sucesso: { caixa: 'border-acordo/35 bg-acordo-fundo', icone: 'text-acordo', Icone: CircleCheck },
}

export interface CalloutProps {
  tom?: TomCallout
  titulo?: ReactNode
  children?: ReactNode
  /** Botão à direita (ou abaixo, no celular). */
  acao?: ReactNode
  /** Anunciar a leitores de tela ao aparecer (padrão: só erros). */
  anunciar?: boolean
  icone?: LucideIcon
  className?: string
}

/** Aviso em linha com borda de 1px no tom. */
export function Callout({ tom = 'info', titulo, children, acao, anunciar, icone, className }: CalloutProps) {
  const estilo = ESTILO[tom]
  const Icone = icone ?? estilo.Icone
  const anuncia = anunciar ?? tom === 'erro'
  return (
    <div
      role={anuncia ? (tom === 'erro' ? 'alert' : 'status') : undefined}
      className={cx('flex flex-col gap-3 rounded-md border px-4 py-3 sm:flex-row sm:items-start', estilo.caixa, className)}
    >
      <div className="flex min-w-0 flex-1 gap-3">
        <Icone className={cx('mt-0.5 size-5 shrink-0', estilo.icone)} aria-hidden />
        <div className="min-w-0 flex-1 text-base text-tinta">
          {titulo && <p className="font-semibold">{titulo}</p>}
          {children && <div className={cx(titulo && 'mt-0.5', 'text-tinta')}>{children}</div>}
        </div>
      </div>
      {acao && <div className="shrink-0 pl-8 sm:pl-0">{acao}</div>}
    </div>
  )
}

export interface ErrorStateProps {
  erro: unknown
  aoTentarDeNovo?: () => void
  titulo?: ReactNode
  className?: string
}

/** Falha ao carregar: mensagem do servidor (ApiError.erro) e botão de tentar de novo. */
export function ErrorState({ erro, aoTentarDeNovo, titulo = 'Não foi possível carregar', className }: ErrorStateProps) {
  return (
    <Callout
      tom="erro"
      titulo={titulo}
      className={className}
      acao={
        aoTentarDeNovo && (
          <Button tamanho="sm" icone={RotateCw} onClick={() => aoTentarDeNovo()}>
            Tentar de novo
          </Button>
        )
      }
    >
      {mensagemDeErro(erro)}
    </Callout>
  )
}
