import { ExternalLink } from 'lucide-react'
import type { ComponentProps, ReactNode } from 'react'
import { Link, type LinkProps } from 'react-router'
import { cn } from 'cn'

/**
 * Link no meio do texto, com o acabamento do shadcn (sublinhado a 4 px do texto). O sublinhado fica
 * sempre à vista, para o link não depender só da cor (o azul da marca e o nanquim do texto ficam
 * abaixo de 3:1 entre si); no hover ele fecha na cor cheia. O foco é o contorno global (anel de 2 px).
 */
const CLASSE_LINK =
  'rounded-xs font-medium text-primary underline decoration-primary/60 underline-offset-4 transition-colors hover:decoration-primary'

type TextLinkProps = { className?: string; children: ReactNode } & (
  | ({ to: LinkProps['to']; href?: never } & Omit<LinkProps, 'to' | 'className' | 'children'>)
  | ({ href: string; to?: never } & Omit<ComponentProps<'a'>, 'href' | 'className' | 'children'>)
)

/** Link no meio do texto: `to` para rotas internas, `href` para externos (nova aba, com ícone). */
export function TextLink(props: TextLinkProps) {
  const { className, children, ...resto } = props
  if ('href' in resto && resto.href !== undefined) {
    const { href, ...anchor } = resto
    return (
      <a
        href={href}
        target="_blank"
        rel="noopener noreferrer"
        className={cn(CLASSE_LINK, 'inline-flex items-center gap-1', className)}
        {...anchor}
      >
        {children}
        <ExternalLink className="size-3.5 shrink-0" role="img" aria-label="(abre em nova aba)" />
      </a>
    )
  }
  const { to, ...link } = resto as { to: LinkProps['to'] } & Omit<LinkProps, 'to'>
  return (
    <Link to={to} className={cn(CLASSE_LINK, className)} {...link}>
      {children}
    </Link>
  )
}
