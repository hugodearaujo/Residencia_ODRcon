// Dados: useCondominioPainel(id), usePredioOdrcon(id), useSindicos(id), useRegrasOdrcon(id), useUnidadesOdrcon(id), useChamadosOdrcon({ condominioId: id }) · useVisual()
import { useParams } from 'react-router'
import { PageHeader } from '@/components/ui'

export default function CondominioDetalhe() {
  const { id } = useParams()
  return (
    <>
      <PageHeader
        titulo="Condomínio"
        descricao="Uso, resultado das mediações, síndicos e chamados deste condomínio."
        voltar={{ para: '/odrcon/condominios', rotulo: 'Condomínios' }}
      />
      <p className="text-base text-tinta-2">Aqui vão o topo do condomínio (fachada no visual Prédio, números no visual Padrão), a série mensal, as situações, os síndicos, as regras e as unidades.</p>
      <p className="mt-2 text-sm text-tinta-2">Identificador: {id}</p>
    </>
  )
}
