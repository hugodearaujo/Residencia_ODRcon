// Dados: useCriarSindico() → { sindico, senhaTemporaria } · useCondominios() para escolher o condomínio
import { PageHeader } from '@/components/ui'

export default function SindicoNovo() {
  return (
    <>
      <PageHeader
        titulo="Novo síndico"
        descricao="Cria o acesso do síndico e vincula a um condomínio."
        voltar={{ para: '/odrcon/sindicos', rotulo: 'Síndicos' }}
      />
      <p className="text-base text-tinta-2">Aqui vai o formulário de cadastro; a senha temporária aparece uma única vez depois de salvar.</p>
    </>
  )
}
