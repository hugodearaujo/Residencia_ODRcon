import type { LucideIcon } from 'lucide-react'
import type { ComponentProps, MouseEvent, ReactNode } from 'react'
import { Link, type LinkProps } from 'react-router'
import { cn } from 'cn'
import { Button as ButtonShadcn, buttonVariants } from '@/components/shadcn/button'
import { Spinner } from '@/components/shadcn/spinner'

export type VarianteBotao = 'primario' | 'secundario' | 'discreto' | 'perigo' | 'placa'
export type TamanhoBotao = 'md' | 'sm'

type VarianteShadcn = 'default' | 'outline' | 'ghost' | 'destructive'

/** Cada variante do painel parte de uma do shadcn. */
const VARIANTE_SHADCN: Record<VarianteBotao, VarianteShadcn> = {
  primario: 'default',
  secundario: 'outline',
  discreto: 'ghost',
  perigo: 'destructive',
  placa: 'ghost',
}

/** O que muda sobre a variante do shadcn (o `cn` resolve os conflitos a favor destas classes). */
const AJUSTES: Record<VarianteBotao, string> = {
  primario: '',
  // Fio de controle (3:1) no lugar do fio claro, e fundo papel: o botão aparece também sobre o chão.
  secundario: 'border-input bg-card text-foreground',
  // Texto na cor da marca (é uma ação). O hover é o realce (um véu da tinta), visível no chão e no papel.
  discreto: 'text-primary hover:bg-realce hover:text-primary aria-expanded:bg-realce aria-expanded:text-primary',
  // Sólida, não a suave do Vega: a confirmação de uma remoção não pode parecer secundária, e o fundo
  // crítico dá ao botão um limite de 7:1 (texto branco sobre crítico também 7:1; no hover, 6,3:1).
  perigo: 'bg-destructive text-primary-foreground hover:bg-destructive/90 focus-visible:border-ring focus-visible:ring-ring/70',
  // Sobre a placa azul: fio de placa, texto gravado e o foco em âmbar (o azul sumiria na placa).
  placa:
    'border-placa-fio text-gravado hover:bg-placa-2 hover:text-gravado aria-expanded:bg-placa-2 aria-expanded:text-gravado focus-visible:border-luz focus-visible:ring-luz/70',
}

/**
 * Alturas do shadcn com mouse (36 px e 32 px) e 44 px com ponteiro de toque (também de largura: um
 * botão só com o ícone, com o rótulo escondido no celular, fica com 44 × 44). A altura é mínima:
 * abaixo de 1024 px (celular, zoom, letra grande) o rótulo quebra a linha em vez de vazar; no
 * computador fica numa linha. O lado do ícone tem a folga menor, como no shadcn (data-icon).
 */
const TAMANHOS: Record<TamanhoBotao, string> = {
  md: 'min-h-9 gap-1.5 px-3 py-1 text-base has-data-[icon=inline-start]:pl-2.5 has-data-[icon=inline-end]:pr-2.5',
  sm: 'min-h-8 gap-1 px-2.5 py-1 text-sm has-data-[icon=inline-start]:pl-2 has-data-[icon=inline-end]:pr-2',
}

const COMUM =
  'max-w-full text-center whitespace-normal lg:whitespace-nowrap pointer-coarse:min-h-11 pointer-coarse:min-w-11 focus-visible:outline-hidden'

export interface OpcoesClassesBotao {
  variante?: VarianteBotao
  tamanho?: TamanhoBotao
  larguraTotal?: boolean
}

/** Só o que o painel acrescenta à variante do shadcn. */
function ajustes({ variante = 'secundario', tamanho = 'md', larguraTotal }: OpcoesClassesBotao) {
  return cn(COMUM, TAMANHOS[tamanho], AJUSTES[variante], larguraTotal && 'w-full')
}

/** Classes do botão, para estilizar outros elementos (ex.: <a>, gatilho de menu) do mesmo jeito. */
export function classesBotao(opcoes: OpcoesClassesBotao = {}) {
  return buttonVariants({ variant: VARIANTE_SHADCN[opcoes.variante ?? 'secundario'], size: null, className: ajustes(opcoes) })
}

function Conteudo({
  icone: Icone,
  iconeDireita: IconeDireita,
  carregando,
  children,
}: {
  icone?: LucideIcon
  iconeDireita?: LucideIcon
  carregando?: boolean
  children?: ReactNode
}) {
  // Ícones de 16 px (regra do shadcn para svg sem size-*). Carregando, o Spinner toma o lugar do ícone
  // da esquerda; o rótulo fica como está, na mesma cor.
  return (
    <>
      {carregando ? (
        <Spinner data-icon="inline-start" role={undefined} aria-label={undefined} aria-hidden />
      ) : (
        Icone && <Icone data-icon="inline-start" aria-hidden />
      )}
      {children}
      {IconeDireita && !carregando && <IconeDireita data-icon="inline-end" aria-hidden />}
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
 * Botão padrão (Button do shadcn por dentro).
 * variante: primario (default) | secundario (outline, o padrão) | discreto (ghost) | perigo (destructive) | placa.
 * Use type="submit" em formulários (o padrão é "button").
 */
export function Button({
  variante = 'secundario',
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
    <ButtonShadcn
      type={type}
      variant={VARIANTE_SHADCN[variante]}
      size={null}
      aria-busy={carregando || undefined}
      aria-disabled={carregando || undefined}
      className={cn(ajustes({ variante, tamanho, larguraTotal }), carregando && 'cursor-progress', className)}
      onClick={aoClicar}
      {...props}
    >
      <Conteudo icone={icone} iconeDireita={iconeDireita} carregando={carregando}>
        {children}
      </Conteudo>
    </ButtonShadcn>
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
  const { variante = 'secundario', tamanho, larguraTotal, icone, iconeDireita, className, children, ...resto } = props
  const conteudo = (
    <Conteudo icone={icone} iconeDireita={iconeDireita}>
      {children}
    </Conteudo>
  )
  const casca = (filho: ReactNode) => (
    <ButtonShadcn
      asChild
      variant={VARIANTE_SHADCN[variante]}
      size={null}
      className={cn(ajustes({ variante, tamanho, larguraTotal }), className)}
    >
      {filho}
    </ButtonShadcn>
  )
  if ('href' in resto && resto.href !== undefined) {
    const { href, ...anchor } = resto
    return casca(
      <a href={href} target="_blank" rel="noopener noreferrer" {...anchor}>
        {conteudo}
      </a>,
    )
  }
  const { to, ...link } = resto as { to: LinkProps['to'] } & Omit<LinkProps, 'to'>
  return casca(
    <Link to={to} {...link}>
      {conteudo}
    </Link>,
  )
}
