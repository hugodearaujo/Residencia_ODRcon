// Dados: useSindico(userId) (sai da lista), useEditarSindico(), useGerarSenhaSindico(), useVincularSindico(), useDesvincularSindico()
import { useParams } from 'react-router'
import { PageHeader } from '@/components/ui'

export default function SindicoDetalhe() {
  const { userId } = useParams()
  return (
    <>
      <PageHeader
        titulo="Síndico"
        descricao="Contato, condomínios vinculados, acesso e pendências."
        voltar={{ para: '/odrcon/sindicos', rotulo: 'Síndicos' }}
      />
      <p className="text-base text-tinta-2">Aqui vão os dados do síndico, os vínculos com condomínios e a geração de senha temporária.</p>
      <p className="mt-2 text-sm text-tinta-2">Identificador: {userId}</p>
    </>
  )
}
