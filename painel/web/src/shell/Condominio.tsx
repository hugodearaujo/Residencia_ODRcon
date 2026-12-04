import { Building2, ChevronsUpDown, Inbox } from 'lucide-react'
import { useMemo } from 'react'
import { useLocation } from 'react-router'
import { cn } from 'cn'
import type { CondominioResumo } from '@/api/tipos'
import { useComVoceNosCondominios, useCondominioAtual, type ComVoceNoCondominio } from '@/areas/sindico/condominio'
import { useSessaoAtual } from '@/auth/sessao'
import { SidebarMenu, SidebarMenuButton, SidebarMenuItem, useSidebar } from '@/components/shadcn/sidebar'
import { DemoTag } from '@/components/ui/Badge'
import { Menu, MenuContent, MenuLabel, MenuLinkItem, MenuTrigger } from '@/components/ui/Menu'
import { medirTexto, pxDeRem, useFontesProntas, useLargura } from '@/components/viz/util'
import { nomeCurto } from '@/lib/formato'

/** "Aracaju · SE" */
function local(c: CondominioResumo): string {
  return [c.cidade, c.uf].filter(Boolean).join(' · ')
}

/** Mesma seção em outro condomínio: /sindico/A/dialogos/123 → /sindico/B/dialogos */
function caminhoEmOutroCondominio(pathname: string, cid: string): string {
  const partes = pathname.split('/').filter(Boolean) // ['sindico', ':cid', 'secao', ...]
  const secao = partes[0] === 'sindico' && partes[1] && partes[1] !== 'conta' ? partes[2] : undefined
  return secao ? `/sindico/${cid}/${secao}` : `/sindico/${cid}`
}

/** "Parque das Acácias (3)" · "Parque das Acácias (3) e Jardim (1)" */
function listaFalada(itens: ComVoceNoCondominio[]): string {
  const partes = itens.map((i) => `${nomeCurto(i.condominio.nome)} (${i.total})`)
  return partes.length > 1 ? `${partes.slice(0, -1).join(', ')} e ${partes[partes.length - 1]}` : (partes[0] ?? '')
}

/**
 * Ponto no botão fechado: algum outro condomínio tem caso esperando o síndico. Na placa, como o
 * contador da barra recolhida (gravado com o aro da placa); no alto contraste, um disco de verdade.
 */
const CLASSE_PONTO =
  'size-2.5 rounded-full bg-sidebar-primary ring-2 ring-sidebar forced-colors:border-[5px] forced-colors:border-[CanvasText]'

/**
 * Troca de condomínio no topo da barra (como o TeamSwitcher do shadcn), só para quem é síndico de
 * mais de um. Leva para a mesma seção no outro condomínio. Recolhida a barra, fica o ícone.
 * Cada condomínio mostra quantos casos esperam o síndico; fechado, o botão ganha um ponto quando é
 * outro condomínio que tem pendência (o contador da barra só conta o aberto).
 */
export function TrocaCondominio() {
  const sessao = useSessaoAtual()
  const { condominio } = useCondominioAtual()
  const { pathname } = useLocation()
  const { isMobile } = useSidebar()
  const comVoce = useComVoceNosCondominios()
  if (sessao.condominios.length < 2) return null

  const curto = nomeCurto(condominio.nome)
  const cidade = local(condominio)
  const demonstracao = condominio.demo ? ' (demonstração)' : ''
  const outros = comVoce.filter((c) => c.condominio.id !== condominio.id && (c.total ?? 0) > 0)
  const aviso = outros.length > 0 ? `Casos esperando você em ${listaFalada(outros)}.` : ''
  const porId = new Map(comVoce.map((c) => [c.condominio.id, c]))

  return (
    <SidebarMenu>
      <SidebarMenuItem>
        <Menu>
          <MenuTrigger asChild>
            <SidebarMenuButton
              size="lg"
              variant="outline"
              className="@container h-auto min-h-12 py-1.5 group-data-[collapsible=icon]:min-h-0"
              aria-label={`Condomínio: ${condominio.nome}${demonstracao}. Trocar de condomínio.${aviso ? ` ${aviso}` : ''}`}
              tooltip={`Trocar de condomínio · ${curto}${aviso ? ` · ${aviso}` : ''}`}
            >
              <span className="relative flex size-8 shrink-0 items-center justify-center rounded-md bg-sidebar-accent text-sidebar-primary @max-[12rem]:hidden group-data-[collapsible=icon]:flex!">
                <Building2 className="size-[1.125rem]" aria-hidden />
                {outros.length > 0 && <span aria-hidden className={cn(CLASSE_PONTO, 'absolute -top-1 -right-1')} />}
              </span>
              <span className="grid min-w-0 flex-1 leading-tight">
                <span className="flex min-w-0 flex-wrap items-center gap-x-1.5 gap-y-0.5">
                  <span className="line-clamp-2 font-medium [overflow-wrap:anywhere] text-sidebar-primary">{curto}</span>
                  {condominio.demo && <DemoTag sobrePlaca compacta />}
                </span>
                <span className="truncate text-sm">{cidade || 'Trocar de condomínio'}</span>
              </span>
              {/* Sem lugar para o ícone (painel estreito, letra grande), o ponto fica junto da seta. */}
              {outros.length > 0 && (
                <span aria-hidden className={cn(CLASSE_PONTO, 'hidden shrink-0 @max-[12rem]:block group-data-[collapsible=icon]:hidden!')} />
              )}
              <ChevronsUpDown className="ml-auto size-4" aria-hidden />
            </SidebarMenuButton>
          </MenuTrigger>
          <MenuContent
            align="start"
            side={isMobile ? 'bottom' : 'right'}
            sideOffset={8}
            className="w-[min(22rem,calc(100vw-1rem))]"
          >
            <MenuLabel>Seus condomínios</MenuLabel>
            {sessao.condominios.map((c) => {
              const total = porId.get(c.id)?.total ?? null
              return (
                <MenuLinkItem key={c.id} to={caminhoEmOutroCondominio(pathname, c.id)} atual={c.id === condominio.id}>
                  <span className="flex min-w-0 flex-col gap-0.5 py-2">
                    <span className="font-medium [overflow-wrap:anywhere]">{c.nome}</span>
                    {(local(c) || c.demo) && (
                      <span className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-muted-foreground">
                        {local(c)}
                        {c.demo && <DemoTag />}
                      </span>
                    )}
                    {/* Quantos casos esperam o síndico lá (o ícone e o texto dizem; a cor só reforça). */}
                    {total !== null &&
                      (total > 0 ? (
                        <span className="mt-0.5 inline-flex items-center gap-1.5 text-sm font-semibold text-foreground">
                          <Inbox className="size-4 shrink-0 text-pendente" aria-hidden />
                          {total} esperando você
                        </span>
                      ) : (
                        <span className="mt-0.5 text-sm text-muted-foreground">Nada esperando você</span>
                      ))}
                  </span>
                </MenuLinkItem>
              )
            })}
          </MenuContent>
        </Menu>
      </SidebarMenuItem>
    </SidebarMenu>
  )
}

/**
 * Condomínio atual no cabeçalho do painel (fundo claro), com o que cabe no lugar que sobra: o nome
 * inteiro e, se ainda houver lugar, a cidade; sem lugar, o nome curto ("Mirante do Atlântico"), para
 * a parte que identifica o condomínio nunca ser a cortada. Num celular estreito é quase sempre o
 * curto; no tablet e no computador, o inteiro. No celular a etiqueta de demonstração fica só com o
 * ícone. O nome inteiro fica sempre na dica.
 */
export function CondominioNoCabecalho() {
  const { condominio } = useCondominioAtual()
  const { isMobile } = useSidebar()
  const [medirArea, larguraArea] = useLargura<HTMLDivElement>()
  const [medirDemo, larguraDemo] = useLargura<HTMLSpanElement>()
  const fontes = useFontesProntas()
  const cidade = local(condominio)

  const cabe = useMemo(() => {
    void fontes
    // Antes da primeira medida vale o nome curto no celular e o inteiro no computador.
    if (larguraArea <= 0) return { inteiro: !isMobile, cidade: false }
    const espaco = larguraArea - (condominio.demo ? larguraDemo + 12 : 0) - 2
    // A letra do nome: 15 px no celular, 17 px a partir de 1024 px (text-base / lg:text-lg).
    const nome = medirTexto(condominio.nome, pxDeRem(isMobile ? 0.9375 : 1.0625), 600)
    const lugar = cidade ? medirTexto(cidade, pxDeRem(0.875)) + 12 : 0
    return { inteiro: nome <= espaco, cidade: lugar > 0 && nome + lugar <= espaco }
  }, [condominio, cidade, isMobile, larguraArea, larguraDemo, fontes])

  return (
    <div ref={medirArea} className="flex min-w-0 flex-1 items-center gap-3">
      <p className="flex min-w-0 items-baseline gap-3">
        <span
          title={condominio.nome}
          className="line-clamp-2 text-base leading-tight font-semibold [overflow-wrap:anywhere] text-foreground lg:text-lg lg:leading-tight"
        >
          {cabe.inteiro ? condominio.nome : nomeCurto(condominio.nome)}
        </span>
        {cabe.cidade && <span className="shrink-0 text-sm text-muted-foreground">{cidade}</span>}
      </p>
      {condominio.demo && (
        <span ref={medirDemo} className="inline-flex shrink-0">
          <DemoTag compacta={isMobile} />
        </span>
      )}
    </div>
  )
}
