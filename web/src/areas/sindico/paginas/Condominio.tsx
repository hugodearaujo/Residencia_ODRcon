// Dados: useDadosCondominio(cid), useSalvarDadosCondominio(cid) · máscaras: mascararCep, mascararTelefone
import { PageHeader } from '@/components/ui'

export default function Condominio() {
  return (
    <>
      <PageHeader
        titulo="Condomínio"
        descricao="Endereço e contatos do condomínio. Nome e CNPJ só a ODRCon altera."
      />
      <p className="text-base text-tinta-2">Aqui vai o formulário com os dados do condomínio.</p>
    </>
  )
}
