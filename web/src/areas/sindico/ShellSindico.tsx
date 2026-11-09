import {
  BookText,
  Building,
  ChevronsUpDown,
  House,
  Inbox,
  LifeBuoy,
  MessagesSquare,
  Users,
} from 'lucide-react'
import { useMemo } from 'react'
import { useLocation } from 'react-router'
import { useResumo } from '@/api/sindico'
import type { CondominioResumo } from '@/api/tipos'
import { useSessaoAtual } from '@/auth/sessao'
import { DemoTag } from '@/components/ui/Badge'
import { Menu, MenuContent, MenuLabel, MenuLinkItem, MenuTrigger } from '@/components/ui/Menu'
import { medirTexto, pxDeRem, useFontesProntas, useLargura } from '@/components/viz/util'
import { cx } from '@/lib/cx'
import { nomeCurto } from '@/lib/formato'
import { ShellArea } from '@/shell/ShellArea'
import type { ItemNav } from '@/shell/NavLista'
import { useCondominioAtual } from './condominio'

function local(c: CondominioResumo) {
  return [c.cidade, c.uf].filter(Boolean).join(' · ')
}

/** Mesma seção em outro condomínio: /sindico/A/dialogos/123 → /sindico/B/dialogos */
function caminhoEmOutroCondominio(pathname: string, cid: string): string {
  const partes = pathname.split('/').filter(Boolean) // ['sindico', ':cid', 'secao', ...]
  const secao = partes[0] === 'sindico' && partes[1] && partes[1] !== 'conta' ? partes[2] : undefined
  return secao ? `/sindico/${cid}/${secao}` : `/sindico/${cid}`
}

/**
 * O que cabe na barra do computador, medido no lugar que sobra: o nome inteiro e, se ainda
 * houver lugar, a cidade; sem lugar, o nome curto ("Mirante do Atlântico"), para a parte que
 * identifica o condomínio nunca ser a cortada. Antes da primeira medida vale o nome inteiro.
 */
function useCabeNaBarra(condominio: CondominioResumo, disponivel: number, varios: boolean) {
  const fontes = useFontesProntas()
  return useMemo(() => {
    void fontes
    if (disponivel <= 0) return { inteiro: true, cidade: false }
    // Etiqueta de demonstração: texto + ícone, folgas e borda (30 px) e o vão até o nome (12 px).
    const demo = condominio.demo ? medirTexto('demonstração', pxDeRem(0.8125), 500) + 30 + 12 : 0
    const troca = varios ? 40 : 0 // folga do botão de troca e o ícone
    const espaco = disponivel - demo - troca - 2
    const nome = medirTexto(condominio.nome, pxDeRem(1.0625), 600)
    const cidade = local(condominio) ? medirTexto(local(condominio), pxDeRem(0.875)) + 12 : 0
    return { inteiro: nome <= espaco, cidade: cidade > 0 && nome + cidade <= espaco }
  }, [condominio, disponivel, varios, fontes])
}

/**
 * Condomínio atual na barra azul (gravado em branco), com a troca quando há mais de um.
 * O nome inteiro fica sempre na dica. `celular`: nome curto e a etiqueta de demonstração só
 * com o ícone.
 */
function TrocaCondominio({ celular }: { celular?: boolean }) {
  const sessao = useSessaoAtual()
  const { condominio } = useCondominioAtual()
  const { pathname } = useLocation()
  const varios = sessao.condominios.length > 1
  const [medir, largura] = useLargura<HTMLDivElement>()
  const cabe = useCabeNaBarra(condominio, celular ? 0 : largura, varios)
  const cidade = !celular && cabe.cidade ? local(condominio) : ''

  const nome = (
    <span title={condominio.nome} className={cx('truncate font-semibold text-gravado', celular ? 'text-base' : 'text-lg')}>
      {!celular && cabe.inteiro ? condominio.nome : nomeCurto(condominio.nome)}
    </span>
  )
  const demo = condominio.demo && <DemoTag sobrePlaca compacta={celular} />
  const raiz = cx('flex min-w-0 items-center gap-3', !celular && 'w-full')

  if (!varios) {
    return (
      <div ref={celular ? undefined : medir} className={raiz}>
        <p className="flex min-w-0 items-baseline gap-3">
          {nome}
          {cidade && <span className="shrink-0 text-sm text-gravado-2">{cidade}</span>}
        </p>
        {demo}
      </div>
    )
  }

  return (
    <div ref={celular ? undefined : medir} className={raiz}>
      <Menu>
        <MenuTrigger
          aria-label={`Condomínio: ${condominio.nome}. Trocar de condomínio`}
          className="flex min-h-11 min-w-0 items-center gap-2 rounded-sm px-2 transition-colors duration-150 hover:bg-placa-2 lg:-ml-2 lg:min-h-10"
        >
          {nome}
          <ChevronsUpDown className="size-4 shrink-0 text-gravado-2" aria-hidden />
        </MenuTrigger>
        <MenuContent align="start" className="w-[min(22rem,calc(100vw-1rem))]">
          <MenuLabel>Seus condomínios</MenuLabel>
          {sessao.condominios.map((c) => (
            <MenuLinkItem key={c.id} to={caminhoEmOutroCondominio(pathname, c.id)} atual={c.id === condominio.id}>
              <span className="flex min-w-0 flex-col gap-0.5 py-2">
                <span className="font-medium [overflow-wrap:anywhere]">{c.nome}</span>
                {(local(c) || c.demo) && (
                  <span className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-tinta-2">
                    {local(c)}
                    {c.demo && <DemoTag />}
                  </span>
                )}
              </span>
            </MenuLinkItem>
          ))}
        </MenuContent>
      </Menu>
      {demo}
    </div>
  )
}

/** Moldura da área do síndico: navegação, condomínio atual e contadores do resumo. */
export function ShellSindico() {
  const sessao = useSessaoAtual()
  const { cid } = useCondominioAtual()
  const { data: resumo } = useResumo(cid)
  const comVoce = resumo?.comVoce.total ?? 0
  const naoLidos = resumo?.chamados.naoLidos ?? 0
  const base = `/sindico/${cid}`

  const itens: ItemNav[] = [
    { para: base, rotulo: 'Visão geral', icone: House, exato: true },
    {
      para: `${base}/com-voce`,
      rotulo: 'Com você',
      icone: Inbox,
      contador: comVoce,
      rotuloContador: `${comVoce} ${comVoce === 1 ? 'caso esperando' : 'casos esperando'} você`,
    },
    { para: `${base}/dialogos`, rotulo: 'Diálogos', icone: MessagesSquare },
    { para: `${base}/moradores`, rotulo: 'Moradores', icone: Users },
    { para: `${base}/regras`, rotulo: 'Regras', icone: BookText },
    { para: `${base}/condominio`, rotulo: 'Condomínio', icone: Building },
    {
      para: `${base}/suporte`,
      rotulo: 'Suporte',
      icone: LifeBuoy,
      contador: naoLidos,
      rotuloContador: `${naoLidos} ${naoLidos === 1 ? 'resposta não lida' : 'respostas não lidas'}`,
    },
  ]

  return (
    <ShellArea
      area="sindico"
      sessao={sessao}
      nomeArea="Painel do síndico"
      itens={itens}
      topo={<TrocaCondominio />}
      topoCelular={<TrocaCondominio celular />}
    />
  )
}
