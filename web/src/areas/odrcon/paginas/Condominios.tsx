import { Plus } from 'lucide-react'
import { ButtonLink, PageHeader } from '@/components/ui'
import { TabelaCondominios } from '../componentes/TabelaCondominios'

export default function Condominios() {
  return (
    <>
      <PageHeader
        titulo="Condomínios"
        descricao="A carteira inteira: uso da SophIA, adesão dos moradores, resultado das mediações e o que precisa de atenção."
        acoes={
          <ButtonLink to="/odrcon/condominios/novo" variante="primario" icone={Plus}>
            Cadastrar condomínio
          </ButtonLink>
        }
      />
      <TabelaCondominios />
    </>
  )
}
