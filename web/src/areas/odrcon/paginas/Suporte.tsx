// Dados: useChamadosOdrcon({ status, condominioId }) → ChamadoLinha[] · <StatusChamadoBadge>
import { PageHeader } from '@/components/ui'

export default function Suporte() {
  return (
    <>
      <PageHeader
        titulo="Suporte"
        descricao="Chamados dos síndicos: não lidos primeiro."
      />
      <p className="text-base text-tinta-2">Aqui vai a fila de chamados com filtros por status e condomínio.</p>
    </>
  )
}
