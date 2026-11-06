// Dados: useResumo(cid, mes), useComVoce(cid), usePredio(cid), useDialogos(cid, { tamanho: 5 }) · useVisual() decide Prédio | Padrão · cid: useCondominioAtual()
import { PageHeader } from '@/components/ui'

export default function VisaoGeral() {
  return (
    <>
      <PageHeader
        titulo="Visão geral"
        descricao="O prédio, o que está com você agora e o mês em números."
      />
      <p className="text-base text-tinta-2">Aqui vai a fachada do prédio (visual Prédio) ou o painel clássico (visual Padrão), com os casos esperando você, o mês em números e os diálogos recentes.</p>
    </>
  )
}
