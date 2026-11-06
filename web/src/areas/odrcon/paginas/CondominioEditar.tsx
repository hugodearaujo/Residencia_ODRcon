// Dados: useDadosCondominioOdrcon(id), useSalvarDadosCondominioOdrcon(id)
import { useParams } from 'react-router'
import { PageHeader } from '@/components/ui'

export default function CondominioEditar() {
  const { id } = useParams()
  return (
    <>
      <PageHeader
        titulo="Editar condomínio"
        descricao="Nome, CNPJ, endereço e contatos."
        voltar={{ para: `/odrcon/condominios/${id}`, rotulo: 'Condomínio' }}
      />
      <p className="text-base text-tinta-2">Aqui vai o formulário de edição dos dados do condomínio.</p>
      <p className="mt-2 text-sm text-tinta-2">Identificador: {id}</p>
    </>
  )
}
