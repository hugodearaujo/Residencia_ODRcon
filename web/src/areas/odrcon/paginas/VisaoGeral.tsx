// Dados: useVisaoGeral(dias: 7 | 30 | 90), useCondominios() · useVisual() decide Prédio | Padrão
import { PageHeader } from '@/components/ui'

export default function VisaoGeral() {
  return (
    <>
      <PageHeader
        titulo="Visão geral"
        descricao="Uso, adesão e resultado das mediações em toda a carteira."
      />
      <p className="text-base text-tinta-2">Aqui vai a rua de prédios (visual Prédio) ou o painel clássico (visual Padrão), com filtros de período e a tabela de condomínios que pedem atenção.</p>
    </>
  )
}
