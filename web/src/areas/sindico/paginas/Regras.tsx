// Dados: useRegras(cid), useVersoesRegras(cid, tipo), usePublicarRegra(cid) · <DocumentoTexto>
import { PageHeader } from '@/components/ui'

export default function Regras() {
  return (
    <>
      <PageHeader
        titulo="Regras do condomínio"
        descricao="Regimento interno e estatuto. É o texto que a SophIA usa como referência nas mediações."
      />
      <p className="text-base text-tinta-2">Aqui vão as versões em vigor, o histórico de versões e a publicação de uma versão nova.</p>
    </>
  )
}
