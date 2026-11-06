import { ExternalLink } from 'lucide-react'
import type { ComponentProps, ReactNode } from 'react'
import { Link, type LinkProps } from 'react-router'
import { cx } from '@/lib/cx'

const CLASSE_LINK =
  'font-medium text-marca underline decoration-marca/40 underline-offset-[0.2em] transition-colors hover:decoration-marca'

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
      <a href={href} target="_blank" rel="noopener noreferrer" className={cx(CLASSE_LINK, 'inline-flex items-center gap-1', className)} {...anchor}>
        {children}
        <ExternalLink className="size-3.5 shrink-0" aria-label="(abre em nova aba)" />
      </a>
    )
  }
  const { to, ...link } = resto as { to: LinkProps['to'] } & Omit<LinkProps, 'to'>
  return (
    <Link to={to} className={cx(CLASSE_LINK, className)} {...link}>
      {children}
    </Link>
  )
}
