import { Building, House, LifeBuoy, UserRoundCog } from 'lucide-react'
import { useChamadosOdrcon } from '@/api/odrcon'
import { useSessaoAtual } from '@/auth/sessao'
import { ShellArea } from '@/shell/ShellArea'
import type { ItemNav } from '@/shell/NavLista'

/** Moldura da área da equipe ODRCon. */
export function ShellOdrcon() {
  const sessao = useSessaoAtual()
  const { data: chamados } = useChamadosOdrcon()
  const naoLidos = chamados?.filter((c) => c.naoLido).length ?? 0

  const itens: ItemNav[] = [
    { para: '/odrcon', rotulo: 'Visão geral', icone: House, exato: true },
    { para: '/odrcon/condominios', rotulo: 'Condomínios', icone: Building },
    { para: '/odrcon/sindicos', rotulo: 'Síndicos', icone: UserRoundCog },
    {
      para: '/odrcon/suporte',
      rotulo: 'Suporte',
      icone: LifeBuoy,
      contador: naoLidos,
      rotuloContador: `${naoLidos} ${naoLidos === 1 ? 'chamado não lido' : 'chamados não lidos'}`,
    },
  ]

  return (
    <ShellArea
      area="odrcon"
      sessao={sessao}
      nomeArea="Equipe ODRCon"
      itens={itens}
      topo={<p className="truncate text-base text-gravado-2">Carteira de condomínios atendidos pela SophIA</p>}
      topoCelular={<p className="truncate text-base font-semibold text-gravado">Equipe ODRCon</p>}
    />
  )
}
