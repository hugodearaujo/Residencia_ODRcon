// Dados: useChamadoOdrcon(id) (marca como lido), useResponderChamadoOdrcon(), useAlterarStatusChamado()
import { useParams } from 'react-router'
import { PageHeader } from '@/components/ui'

export default function ChamadoDetalhe() {
  const { id } = useParams()
  return (
    <>
      <PageHeader
        titulo="Chamado"
        descricao="Conversa com o síndico e status do chamado."
        voltar={{ para: '/odrcon/suporte', rotulo: 'Suporte' }}
      />
      <p className="text-base text-tinta-2">Aqui vão as mensagens, a resposta e a mudança de status (aberto, em atendimento, resolvido).</p>
      <p className="mt-2 text-sm text-tinta-2">Identificador: {id}</p>
    </>
  )
}
