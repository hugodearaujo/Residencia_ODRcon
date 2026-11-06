// Dados: useConta(), useSalvarConta(), useTrocarSenha() (de @/api/auth)
import { PageHeader } from '@/components/ui'

export default function Conta() {
  return (
    <>
      <PageHeader
        titulo="Minha conta"
        descricao="Seu nome, telefone e senha de acesso."
      />
      <p className="text-base text-tinta-2">Aqui vão os dados da conta e a troca de senha (mínimo de 8 caracteres).</p>
    </>
  )
}
