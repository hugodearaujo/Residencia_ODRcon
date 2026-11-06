// Dados: useDialogo(cid, id) → DialogoDetalhe · <Timeline>, <DocumentoTexto>, <AceiteBadge>
import { useParams } from 'react-router'
import { PageHeader } from '@/components/ui'

export default function DialogoDetalhe() {
  const { cid, id } = useParams()
  return (
    <>
      <PageHeader
        titulo="Diálogo"
        descricao="Situação, termo de aceite e linha do tempo do diálogo."
        voltar={{ para: `/sindico/${cid}/dialogos`, rotulo: 'Diálogos' }}
      />
      <p className="text-base text-tinta-2">Aqui vão a situação, o termo de aceite (quem aceitou e quando), a linha do tempo e, com acordo, o termo de acordo. Quando você é parte, também a descrição e as mensagens.</p>
      <p className="mt-2 text-sm text-tinta-2">Identificador: {id}</p>
    </>
  )
}
