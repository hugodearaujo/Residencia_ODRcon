// Dados: useComVoce(cid) → ItemComVoce[] (já na ordem do contrato) · rótulos: rotuloOrigem(), ROTULO_ESTADO
import { PageHeader } from '@/components/ui'

export default function ComVoce() {
  return (
    <>
      <PageHeader
        titulo="Com você"
        descricao="Casos direcionados a você ou levados a você depois de um diálogo sem acordo."
      />
      <p className="text-base text-tinta-2">Aqui vai a lista do que espera sua resposta (mais antigo primeiro), depois o que aguarda o morador e os encerrados dos últimos 30 dias.</p>
    </>
  )
}
