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
import { useLocation } from 'react-router'
import { useResumo } from '@/api/sindico'
import type { CondominioResumo } from '@/api/tipos'
import { useSessaoAtual } from '@/auth/sessao'
import { DemoTag } from '@/components/ui/Badge'
import { Menu, MenuContent, MenuLabel, MenuLinkItem, MenuTrigger } from '@/components/ui/Menu'
import { cx } from '@/lib/cx'
import { ShellArea } from '@/shell/ShellArea'
import type { ItemNav } from '@/shell/NavLista'
import { useCondominioAtual } from './condominio'

function local(c: CondominioResumo) {
  return [c.cidade, c.uf].filter(Boolean).join(' · ')
}

/** "Condomínio Edifício Costa Serena" → "Edifício Costa Serena" (só onde falta espaço; o nome inteiro fica na dica). */
function nomeCurto(nome: string) {
  return nome.replace(/^condom[ií]nio\s+/i, '') || nome
}

/** Mesma seção em outro condomínio: /sindico/A/dialogos/123 → /sindico/B/dialogos */
function caminhoEmOutroCondominio(pathname: string, cid: string): string {
  const partes = pathname.split('/').filter(Boolean) // ['sindico', ':cid', 'secao', ...]
  const secao = partes[0] === 'sindico' && partes[1] && partes[1] !== 'conta' ? partes[2] : undefined
  return secao ? `/sindico/${cid}/${secao}` : `/sindico/${cid}`
}

function TrocaCondominio({ sobrePlaca }: { sobrePlaca?: boolean }) {
  const sessao = useSessaoAtual()
  const { condominio } = useCondominioAtual()
  const { pathname } = useLocation()
  const varios = sessao.condominios.length > 1

  const nome = (
    <span
      title={condominio.nome}
      className={cx('truncate font-semibold', sobrePlaca ? 'text-base text-gravado' : 'text-lg text-tinta')}
    >
      {sobrePlaca ? nomeCurto(condominio.nome) : condominio.nome}
    </span>
  )

  if (!varios) {
    return (
      <div className="flex min-w-0 items-center gap-3">
        <p className="flex min-w-0 items-baseline gap-3">
          {nome}
          {!sobrePlaca && local(condominio) && (
            <span className="shrink-0 text-sm text-tinta-2 max-xl:hidden">{local(condominio)}</span>
          )}
        </p>
        {condominio.demo && <DemoTag sobrePlaca={sobrePlaca} compacta={sobrePlaca} />}
      </div>
    )
  }

  return (
    <div className="flex min-w-0 items-center gap-3">
      <Menu>
        <MenuTrigger
          aria-label={`Condomínio: ${condominio.nome}. Trocar de condomínio`}
          className={cx(
            'flex min-h-11 min-w-0 items-center gap-2 rounded-sm px-2 transition-colors duration-150 lg:-ml-2 lg:min-h-10',
            sobrePlaca ? 'hover:bg-placa-2' : 'hover:bg-superficie-2',
          )}
        >
          {nome}
          <ChevronsUpDown className={cx('size-4 shrink-0', sobrePlaca ? 'text-gravado-2' : 'text-tinta-2')} aria-hidden />
        </MenuTrigger>
        <MenuContent align="start" className="w-[22rem]">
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
      {condominio.demo && <DemoTag sobrePlaca={sobrePlaca} compacta={sobrePlaca} />}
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
      topoCelular={<TrocaCondominio sobrePlaca />}
    />
  )
}
