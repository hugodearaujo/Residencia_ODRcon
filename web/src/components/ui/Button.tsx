import type { LucideIcon } from 'lucide-react'
import { LoaderCircle } from 'lucide-react'
import type { ComponentProps, MouseEvent, ReactNode } from 'react'
import { Link, type LinkProps } from 'react-router'
import { cx } from '@/lib/cx'

export type VarianteBotao = 'primario' | 'secundario' | 'discreto' | 'perigo' | 'placa'
export type TamanhoBotao = 'md' | 'sm'

const VARIANTES: Record<VarianteBotao, string> = {
  primario: 'bg-marca text-superficie hover:bg-marca-forte active:bg-marca-forte',
  secundario: 'border border-fio-controle bg-superficie text-tinta hover:bg-superficie-2 active:bg-fio',
  discreto: 'text-marca hover:bg-superficie-2 active:bg-fio',
  perigo: 'bg-critico text-superficie hover:brightness-[0.9] active:brightness-[0.85]',
  /** Sobre a placa azul (barra lateral, painel do login) */
  placa: 'border border-placa-fio text-gravado hover:bg-placa-2 active:bg-placa-2',
}

// O pequeno tem 44 px no toque (alvo do celular) e mantém 36/32 px com mouse. A folga vertical só
// aparece quando o rótulo quebra em duas linhas: numa linha (mesmo com o fio de 1px), a altura mínima manda.
const TAMANHOS: Record<TamanhoBotao, string> = {
  md: 'min-h-11 px-4 py-1.5 text-base lg:min-h-10',
  sm: 'min-h-9 px-3 py-1 text-sm lg:min-h-8 pointer-coarse:min-h-11',
}

export interface OpcoesClassesBotao {
  variante?: VarianteBotao
  tamanho?: TamanhoBotao
  larguraTotal?: boolean
}

/** Classes do botão, para estilizar outros elementos (ex.: <a>) do mesmo jeito. */
export function classesBotao({ variante = 'secundario', tamanho = 'md', larguraTotal }: OpcoesClassesBotao = {}) {
  return cx(
    // Abaixo de 1024 px (celular, zoom, texto grande) o rótulo quebra quando a linha não comporta o
    // botão inteiro, em vez de vazar; no computador fica numa linha, como sempre.
    'inline-flex max-w-full shrink-0 select-none items-center justify-center gap-2 rounded-sm text-center font-medium lg:whitespace-nowrap',
    'transition-[background-color,color,filter] duration-150 ease-out',
    'disabled:pointer-events-none disabled:opacity-55',
    TAMANHOS[tamanho],
    VARIANTES[variante],
    larguraTotal && 'w-full',
  )
}

function Conteudo({
  icone: Icone,
  iconeDireita: IconeDireita,
  carregando,
  children,
  tamanho = 'md',
}: {
  icone?: LucideIcon
  iconeDireita?: LucideIcon
  carregando?: boolean
  children?: ReactNode
  tamanho?: TamanhoBotao
}) {
  const classeIcone = cx('shrink-0', tamanho === 'sm' ? 'size-4' : 'size-[1.125rem]')
  return (
    <>
      {carregando ? (
        <LoaderCircle className={cx(classeIcone, 'animate-spin')} aria-hidden />
      ) : (
        Icone && <Icone className={classeIcone} aria-hidden />
      )}
      {children}
      {IconeDireita && !carregando && <IconeDireita className={classeIcone} aria-hidden />}
    </>
  )
}

export interface ButtonProps extends ComponentProps<'button'>, OpcoesClassesBotao {
  icone?: LucideIcon
  iconeDireita?: LucideIcon
  /** Mostra o indicador e ignora cliques, sem perder a cor (o rótulo continua legível). */
  carregando?: boolean
}

/**
 * Botão padrão. variante: primario | secundario (padrão) | discreto | perigo | placa.
 * Use type="submit" em formulários (o padrão é "button").
 */
export function Button({
  variante,
  tamanho,
  larguraTotal,
  icone,
  iconeDireita,
  carregando,
  className,
  children,
  type = 'button',
  onClick,
  ...props
}: ButtonProps) {
  const aoClicar = (evento: MouseEvent<HTMLButtonElement>) => {
    if (carregando) {
      evento.preventDefault()
      return
    }
    onClick?.(evento)
  }
  return (
    <button
      type={type}
      aria-busy={carregando || undefined}
      aria-disabled={carregando || undefined}
      className={cx(classesBotao({ variante, tamanho, larguraTotal }), carregando && 'cursor-progress', className)}
      onClick={aoClicar}
      {...props}
    >
      <Conteudo icone={icone} iconeDireita={iconeDireita} carregando={carregando} tamanho={tamanho}>
        {children}
      </Conteudo>
    </button>
  )
}

type ButtonLinkProps = OpcoesClassesBotao & {
  icone?: LucideIcon
  iconeDireita?: LucideIcon
  className?: string
  children?: ReactNode
} & (
    | ({ to: LinkProps['to']; href?: never } & Omit<LinkProps, 'to' | 'className' | 'children'>)
    | ({ href: string; to?: never } & Omit<ComponentProps<'a'>, 'href' | 'className' | 'children'>)
  )

/** Link com cara de botão: `to` para rotas internas, `href` para links externos (abre em nova aba). */
export function ButtonLink(props: ButtonLinkProps) {
  const { variante, tamanho, larguraTotal, icone, iconeDireita, className, children, ...resto } = props
  const classes = cx(classesBotao({ variante, tamanho, larguraTotal }), className)
  const conteudo = (
    <Conteudo icone={icone} iconeDireita={iconeDireita} tamanho={tamanho}>
      {children}
    </Conteudo>
  )
  if ('href' in resto && resto.href !== undefined) {
    const { href, ...anchor } = resto
    return (
      <a href={href} target="_blank" rel="noopener noreferrer" className={classes} {...anchor}>
        {conteudo}
      </a>
    )
  }
  const { to, ...link } = resto as { to: LinkProps['to'] } & Omit<LinkProps, 'to'>
  return (
    <Link to={to} className={classes} {...link}>
      {conteudo}
    </Link>
  )
}
