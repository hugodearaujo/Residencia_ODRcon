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

  // O cabeçalho mostra o nome da área e, no computador largo, a frase ao lado (cortada com
  // reticências se faltar espaço, nunca vazando).
  return (
    <ShellArea
      area="odrcon"
      sessao={sessao}
      nomeArea="Equipe ODRCon"
      itens={itens}
      descricao="Carteira de condomínios atendidos pela SophIA"
    />
  )
}
