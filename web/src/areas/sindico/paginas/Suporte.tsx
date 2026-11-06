// Dados: useChamados(cid), useAbrirChamado(cid), useConfigPublica() (WhatsApp) · <StatusChamadoBadge>
import { PageHeader } from '@/components/ui'

export default function Suporte() {
  return (
    <>
      <PageHeader
        titulo="Suporte"
        descricao="Fale com a equipe ODRCon por chamado ou pelo WhatsApp."
      />
      <p className="text-base text-tinta-2">Aqui vão a lista de chamados, a abertura de chamado novo e o atalho para o WhatsApp da ODRCon.</p>
    </>
  )
}
