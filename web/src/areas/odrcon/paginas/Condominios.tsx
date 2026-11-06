// Dados: useCondominios() → CondominioLinha[] · <Table> + useOrdenacao, <DemoTag>
import { PageHeader } from '@/components/ui'

export default function Condominios() {
  return (
    <>
      <PageHeader
        titulo="Condomínios"
        descricao="Todos os condomínios atendidos, com uso, adesão e motivos de atenção."
      />
      <p className="text-base text-tinta-2">Aqui vai a tabela de condomínios (ordenável) e o botão para cadastrar um condomínio novo.</p>
    </>
  )
}
