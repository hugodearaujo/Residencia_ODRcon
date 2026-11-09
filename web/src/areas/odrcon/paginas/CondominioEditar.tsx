import { Save } from 'lucide-react'
import { useRef, useState, type FormEvent } from 'react'
import { useNavigate, useParams } from 'react-router'
import { useDadosCondominioOdrcon, useSalvarDadosCondominioOdrcon } from '@/api/odrcon'
import type { CondominioDados } from '@/api/tipos'
import { Button, ButtonLink, DemoTag, ErrorState, PageHeader, Skeleton, toast } from '@/components/ui'
import { formatarData } from '@/lib/formato'
import { CamposDadosCondominio } from '../componentes/CamposDadosCondominio'
import { AvisoDeErro, camposDoErro } from '../componentes/comum'
import {
  CAMPOS_DADOS,
  formDeDados,
  paraEntrada,
  validarDados,
  type ErrosDados,
  type FormDados,
} from '../componentes/dadosCondominio'
import { focarPrimeiroErro } from '../componentes/foco'

export default function CondominioEditar() {
  const { id = '' } = useParams()
  const consulta = useDadosCondominioOdrcon(id)
  const voltar = { para: `/odrcon/condominios/${id}`, rotulo: consulta.data?.nome ?? 'Condomínio' }

  if (consulta.isPending) {
    return (
      <>
        <PageHeader titulo="Editar condomínio" voltar={voltar} />
        <div role="status" className="flex max-w-[42rem] flex-col gap-6">
          <span className="sr-only">Carregando os dados do condomínio…</span>
          {Array.from({ length: 5 }, (_, i) => (
            <div key={i} className="flex flex-col gap-2">
              <Skeleton className="h-4 w-32" />
              <Skeleton className="h-10 w-full" />
            </div>
          ))}
        </div>
      </>
    )
  }

  if (consulta.isError) {
    return (
      <>
        <PageHeader titulo="Editar condomínio" voltar={voltar} />
        <ErrorState erro={consulta.error} aoTentarDeNovo={() => void consulta.refetch()} />
      </>
    )
  }

  return <FormularioEdicao key={consulta.data.id} dados={consulta.data} />
}

function FormularioEdicao({ dados }: { dados: CondominioDados }) {
  const navigate = useNavigate()
  const salvar = useSalvarDadosCondominioOdrcon(dados.id)
  const form = useRef<HTMLFormElement>(null)
  const [valor, setValor] = useState<FormDados>(() => formDeDados(dados))
  const [tentou, setTentou] = useState(false)
  const [errosServidor, setErrosServidor] = useState<Record<string, string>>({})
  const paginaDoCondominio = `/odrcon/condominios/${dados.id}`

  // O telefone gravado passa como está se ninguém o mudar (demonstração usa DDD 00).
  const validar = (f: FormDados) => validarDados(f, dados.telefone)
  const erros: ErrosDados = { ...errosServidor, ...(tentou ? validar(valor) : {}) }

  const mudar = (novo: FormDados) => {
    setErrosServidor((atual) =>
      Object.fromEntries(
        Object.entries(atual).filter(([campo]) => novo[campo as keyof FormDados] === valor[campo as keyof FormDados]),
      ),
    )
    setValor(novo)
  }

  const enviar = (evento: FormEvent<HTMLFormElement>) => {
    evento.preventDefault()
    setTentou(true)
    if (Object.keys(validar(valor)).length > 0) {
      focarPrimeiroErro(form.current)
      return
    }
    salvar.mutate(paraEntrada(valor), {
      onSuccess: (salvo) => {
        toast({ titulo: 'Dados do condomínio salvos', descricao: salvo.nome })
        navigate(paginaDoCondominio)
      },
      onError: (erro) => {
        setErrosServidor(camposDoErro(erro))
        focarPrimeiroErro(form.current)
      },
    })
  }

  return (
    <>
      <PageHeader
        titulo="Editar condomínio"
        descricao={`Cadastrado em ${formatarData(dados.criadoEm)}. Nome e CNPJ só a ODRCon altera; o síndico edita o contato e o endereço.`}
        voltar={{ para: paginaDoCondominio, rotulo: dados.nome }}
      >
        {dados.demo && <DemoTag />}
      </PageHeader>
      <form ref={form} onSubmit={enviar} noValidate className="flex max-w-[42rem] flex-col gap-10">
        <CamposDadosCondominio valor={valor} aoMudar={mudar} erros={erros} />
        <div className="flex flex-col gap-4 border-t border-fio pt-6">
          <AvisoDeErro erro={salvar.error} camposVisiveis={CAMPOS_DADOS} />
          <div className="flex flex-wrap items-center gap-3">
            <Button type="submit" variante="primario" icone={Save} carregando={salvar.isPending}>
              Salvar alterações
            </Button>
            <ButtonLink to={paginaDoCondominio} variante="discreto">
              Cancelar
            </ButtonLink>
          </div>
        </div>
      </form>
    </>
  )
}
