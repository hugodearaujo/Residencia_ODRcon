// Dados: useChamado(cid, id) (marca como lido), useResponderChamado(cid)
import { useParams } from 'react-router'
import { PageHeader } from '@/components/ui'

export default function ChamadoDetalhe() {
  const { cid, id } = useParams()
  return (
    <>
      <PageHeader
        titulo="Chamado"
        descricao="Conversa com a equipe ODRCon sobre este chamado."
        voltar={{ para: `/sindico/${cid}/suporte`, rotulo: 'Suporte' }}
      />
      <p className="text-base text-tinta-2">Aqui vão as mensagens do chamado e a resposta (um chamado resolvido volta a ficar aberto se você responder).</p>
      <p className="mt-2 text-sm text-tinta-2">Identificador: {id}</p>
    </>
  )
}
