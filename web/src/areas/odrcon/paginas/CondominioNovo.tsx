// Dados: useCriarCondominio() → CondominioDados (navegar para /odrcon/condominios/:id)
import { PageHeader } from '@/components/ui'

export default function CondominioNovo() {
  return (
    <>
      <PageHeader
        titulo="Novo condomínio"
        descricao="Dados do condomínio e geração das unidades (torres, casas ou lista)."
        voltar={{ para: '/odrcon/condominios', rotulo: 'Condomínios' }}
      />
      <p className="text-base text-tinta-2">Aqui vai o formulário de cadastro com o gerador de unidades.</p>
    </>
  )
}
