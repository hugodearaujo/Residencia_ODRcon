// Dados: useMoradores(cid, { busca, unidade }), useUnidades(cid), useCriarMorador(cid), useEditarMorador(cid), useAdicionarUnidadeMorador(cid), useRemoverUnidadeMorador(cid), useCriarUnidades(cid), useAlterarUnidade(cid)
import { PageHeader } from '@/components/ui'

export default function Moradores() {
  return (
    <>
      <PageHeader
        titulo="Moradores"
        descricao="Quem mora em cada unidade e quem já usou a SophIA."
      />
      <p className="text-base text-tinta-2">Aqui vão a busca, a lista de moradores com unidades e o cadastro de morador novo (em linha, sem modal).</p>
    </>
  )
}
