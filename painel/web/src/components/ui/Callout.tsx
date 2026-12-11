import type { LucideIcon } from 'lucide-react'
import { CircleAlert, CircleCheck, Info, RotateCw, TriangleAlert } from 'lucide-react'
import type { ReactNode } from 'react'
import { cn } from 'cn'
import { Alert, AlertDescription, AlertTitle } from '@/components/shadcn/alert'
import { mensagemDeErro } from '@/api/http'
import { Button } from './Button'
import { SUPERFICIE_TOM } from './tons'

export type TomCallout = 'info' | 'aviso' | 'erro' | 'sucesso'

// O Alert do shadcn pinta o ícone com a cor do texto (*:[svg]:text-current); aqui o texto fica
// em foreground e só o ícone leva o tom, sobre o fundo claro do tom com o fio no tom.
const ESTILO: Record<TomCallout, { caixa: string; icone: string; Icone: LucideIcon }> = {
  info: { caixa: SUPERFICIE_TOM.info, icone: '*:[svg]:text-info', Icone: Info },
  aviso: { caixa: SUPERFICIE_TOM.pendente, icone: '*:[svg]:text-pendente', Icone: TriangleAlert },
  erro: { caixa: SUPERFICIE_TOM.critico, icone: '*:[svg]:text-destructive', Icone: CircleAlert },
  sucesso: { caixa: SUPERFICIE_TOM.acordo, icone: '*:[svg]:text-acordo', Icone: CircleCheck },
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

/** Aviso em linha (Alert do shadcn) no tom: info, aviso, erro ou sucesso. */
export function Callout({ tom = 'info', titulo, children, acao, anunciar, icone, className }: CalloutProps) {
  const estilo = ESTILO[tom]
  const Icone = icone ?? estilo.Icone
  const anuncia = anunciar ?? tom === 'erro'
  return (
    <Alert
      // O Alert do shadcn é sempre role="alert"; aqui só o erro interrompe, o resto é status ou nada.
      role={anuncia ? (tom === 'erro' ? 'alert' : 'status') : undefined}
      data-tom={tom}
      className={cn(
        'text-foreground wrap-anywhere',
        estilo.caixa,
        estilo.icone,
        // Com ação: uma terceira coluna à direita a partir de 640 px; abaixo disso, a ação desce
        // para baixo do texto, alinhada com ele.
        acao && 'sm:has-[>svg]:grid-cols-[auto_1fr_auto]',
        className,
      )}
    >
      <Icone aria-hidden />
      {titulo && <AlertTitle className="font-semibold">{titulo}</AlertTitle>}
      {children && <AlertDescription className="col-start-2 text-foreground">{children}</AlertDescription>}
      {acao && (
        // Como o AlertAction do shadcn, a ação acompanha a primeira linha: a margem negativa
        // centraliza o botão pequeno (32 px) na linha de 20 px sem esticar o aviso.
        <div className="col-start-2 mt-2 flex flex-wrap gap-2 sm:col-start-3 sm:row-span-2 sm:row-start-1 sm:-my-1.5 sm:ml-3 sm:self-start">
          {acao}
        </div>
      )}
    </Alert>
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
