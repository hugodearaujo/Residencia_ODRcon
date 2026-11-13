import { BookText, Building, House, Inbox, LifeBuoy, MessagesSquare, Users } from 'lucide-react'
import { useResumo } from '@/api/sindico'
import { useSessaoAtual } from '@/auth/sessao'
import { ShellArea } from '@/shell/ShellArea'
import type { ItemNav } from '@/shell/NavLista'
import { useCondominioAtual } from './condominio'

/**
 * Moldura da área do síndico: navegação e contadores do resumo. O condomínio atual (no cabeçalho)
 * e a troca de condomínio (no topo da barra) ficam com a moldura.
 */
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

  return <ShellArea area="sindico" sessao={sessao} nomeArea="Painel do síndico" itens={itens} />
}
