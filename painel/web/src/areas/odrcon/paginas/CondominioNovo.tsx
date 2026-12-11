import { Building2 } from 'lucide-react'
import { useMemo, useRef, useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router'
import { useCriarCondominio } from '@/api/odrcon'
import { Button, ButtonLink, PageHeader, toast } from '@/components/ui'
import { CamposDadosCondominio, GrupoCampos } from '../componentes/CamposDadosCondominio'
import { AvisoDeErro, camposDoErro } from '../componentes/comum'
import {
  CAMPOS_DADOS,
  DADOS_VAZIOS,
  paraEntrada,
  validarDados,
  type ErrosDados,
  type FormDados,
} from '../componentes/dadosCondominio'
import { focarPrimeiroErro } from '@/lib/foco'
import { CamposGerador, PreviaUnidades } from '../componentes/GeradorUnidades'
import {
  CAMPOS_SERVIDOR_GERADOR,
  ENTRADA_INICIAL,
  errosDoServidorNoGerador,
  interpretarGerador,
  type EntradaGerador,
} from '../componentes/gerador'

/** Estado de navegação lido pela página do condomínio para mostrar o próximo passo. */
export interface EstadoCondominioNovo {
  novo: true
}

export default function CondominioNovo() {
  const navigate = useNavigate()
  const criar = useCriarCondominio()
  const form = useRef<HTMLFormElement>(null)
  const [dados, setDados] = useState<FormDados>(DADOS_VAZIOS)
  const [entrada, setEntrada] = useState<EntradaGerador>(ENTRADA_INICIAL)
  const [tentou, setTentou] = useState(false)
  const [errosServidor, setErrosServidor] = useState<Record<string, string>>({})

  const resultado = useMemo(() => interpretarGerador(entrada), [entrada])
  const errosDados: ErrosDados = { ...errosServidor, ...(tentou ? validarDados(dados) : {}) }
  const errosGerador = errosDoServidorNoGerador(errosServidor)

  const mudarDados = (novo: FormDados) => {
    // o erro do servidor some quando a pessoa mexe no campo
    const limpos = Object.fromEntries(
      Object.entries(errosServidor).filter(([campo]) => !(campo in novo) || novo[campo as keyof FormDados] === dados[campo as keyof FormDados]),
    )
    setErrosServidor(limpos)
    setDados(novo)
  }

  const mudarGerador = (nova: EntradaGerador) => {
    setErrosServidor((atual) =>
      Object.fromEntries(Object.entries(atual).filter(([campo]) => !CAMPOS_SERVIDOR_GERADOR.includes(campo))),
    )
    setEntrada(nova)
  }

  const enviar = (evento: FormEvent<HTMLFormElement>) => {
    evento.preventDefault()
    setTentou(true)
    const erros = validarDados(dados)
    if (Object.keys(erros).length > 0 || !resultado.gerador) {
      focarPrimeiroErro(form.current)
      return
    }
    criar.mutate(
      { dados: paraEntrada(dados), unidades: resultado.gerador },
      {
        onSuccess: (criado) => {
          toast({ titulo: 'Condomínio cadastrado', descricao: criado.nome })
          const estado: EstadoCondominioNovo = { novo: true }
          navigate(`/odrcon/condominios/${criado.id}`, { state: estado })
        },
        onError: (erro) => {
          setErrosServidor(camposDoErro(erro))
          focarPrimeiroErro(form.current)
        },
      },
    )
  }

  return (
    <>
      <PageHeader
        titulo="Novo condomínio"
        descricao="Dados do condomínio e as unidades, geradas de uma vez. Depois de salvar, cadastre o síndico."
        voltar={{ para: '/odrcon/condominios', rotulo: 'Condomínios' }}
      />
      {/* Os grupos em cartões, a 24 px uns dos outros; a prévia num cartão ao lado (presa ao rolar)
          a partir de 1280 px, e embaixo das unidades antes disso. Os botões ficam no chão, no fim. */}
      <form
        ref={form}
        onSubmit={enviar}
        noValidate
        className="grid gap-6 xl:grid-cols-[minmax(0,42rem)_minmax(22rem,1fr)] xl:items-start"
      >
        <div className="flex min-w-0 flex-col gap-6 xl:col-start-1">
          <CamposDadosCondominio valor={dados} aoMudar={mudarDados} erros={errosDados} />
          <GrupoCampos
            titulo="Unidades"
            descricao="A SophIA reconhece os moradores pela unidade. Dá para acrescentar outras depois, na página do condomínio."
          >
            <CamposGerador
              valor={entrada}
              aoMudar={mudarGerador}
              resultado={resultado}
              mostrarFaltando={tentou}
              errosServidor={errosGerador}
            />
          </GrupoCampos>
        </div>

        <aside className="min-w-0 xl:col-start-2 xl:row-span-2 xl:row-start-1" aria-label="Prévia">
          <div className="xl:sticky xl:top-24">
            <PreviaUnidades resultado={resultado} modo={entrada.modo} />
          </div>
        </aside>

        <div className="flex min-w-0 flex-col gap-4 pt-2 xl:col-start-1">
          <AvisoDeErro
            erro={criar.error}
            titulo="Não foi possível cadastrar"
            camposVisiveis={[...CAMPOS_DADOS, ...CAMPOS_SERVIDOR_GERADOR]}
          />
          <div className="flex flex-wrap items-center gap-3">
            <Button type="submit" variante="primario" icone={Building2} carregando={criar.isPending}>
              Cadastrar condomínio
            </Button>
            <ButtonLink to="/odrcon/condominios" variante="discreto">
              Cancelar
            </ButtonLink>
          </div>
        </div>
      </form>
    </>
  )
}
