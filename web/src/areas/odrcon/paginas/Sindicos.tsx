// Dados: useSindicos(condominioId?) → SindicoLinha[] · <Table> + useOrdenacao
import { PageHeader } from '@/components/ui'

export default function Sindicos() {
  return (
    <>
      <PageHeader
        titulo="Síndicos"
        descricao="Quem administra cada condomínio, último acesso e casos pendentes."
      />
      <p className="text-base text-tinta-2">Aqui vai a tabela de síndicos e o botão para cadastrar um síndico novo.</p>
    </>
  )
}
