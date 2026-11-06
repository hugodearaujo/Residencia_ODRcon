// Dados: useDialogos(cid, { estado, tipo, mes, unidade, pagina, tamanho }) → Pagina<DialogoLinha> · <Table>, <Pagination>, <StatusBadge>
import { PageHeader } from '@/components/ui'

export default function Dialogos() {
  return (
    <>
      <PageHeader
        titulo="Diálogos"
        descricao="Todas as mediações do condomínio. A conversa entre vizinhos é privada: aqui aparecem só unidades, datas e situação."
      />
      <p className="text-base text-tinta-2">Aqui vai a lista paginada de diálogos com filtros por situação, tipo, mês e unidade.</p>
    </>
  )
}
