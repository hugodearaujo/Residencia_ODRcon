// Dados do condomínio: endereço e contatos editáveis; nome e CNPJ só a ODRCon altera.
import { Lock, RotateCcw, Save } from 'lucide-react'
import { useMemo, useState, type FormEvent } from 'react'
import { eApiError } from '@/api/http'
import { useDadosCondominio, useSalvarDadosCondominio } from '@/api/sindico'
import type { CondominioDados, CondominioDadosEdicao } from '@/api/tipos'
import { Card, CardContent, CardHeader } from '@/components/shadcn/card'
import {
  Button,
  Callout,
  DescriptionList,
  ErrorState,
  Field,
  Input,
  NomeComDemo,
  PageHeader,
  Section,
  Select,
  Skeleton,
  TextLink,
  toast,
} from '@/components/ui'
import { formatarData, formatarTelefone, mascararCep, mascararTelefone } from '@/lib/formato'
import { CLASSE_CARTAO } from '../componentes/CartaoPainel'
import { useCondominioAtual } from '../condominio'

const UFS = [
  'AC', 'AL', 'AP', 'AM', 'BA', 'CE', 'DF', 'ES', 'GO', 'MA', 'MT', 'MS', 'MG', 'PA',
  'PB', 'PR', 'PE', 'PI', 'RJ', 'RN', 'RS', 'RO', 'RR', 'SC', 'SP', 'SE', 'TO',
]

type Campos = Record<keyof CondominioDadosEdicao, string>

function valoresIniciais(d: CondominioDados): Campos {
  return {
    endereco: d.endereco ?? '',
    rua: d.rua ?? '',
    numero: d.numero ?? '',
    bairro: d.bairro ?? '',
    cidade: d.cidade ?? '',
    estado: d.estado ?? '',
    cep: d.cep ?? '',
    telefone: d.telefone ? formatarTelefone(d.telefone) : '',
    email: d.email ?? '',
    responsavel: d.responsavel ?? '',
  }
}

const enderecoComposto = (rua: string, numero: string) => [rua.trim(), numero.trim()].filter(Boolean).join(', ')

export default function Condominio() {
  const { cid } = useCondominioAtual()
  const dados = useDadosCondominio(cid)

  return (
    <>
      <PageHeader
        titulo="Condomínio"
        descricao="Endereço e contatos do condomínio. O endereço aparece nos termos de acordo que a SophIA gera."
      />
      {dados.isPending ? (
        <Carregando />
      ) : dados.isError ? (
        <ErrorState erro={dados.error} aoTentarDeNovo={() => void dados.refetch()} />
      ) : (
        <Formulario key={`${cid}:${JSON.stringify(dados.data)}`} cid={cid} dados={dados.data} />
      )}
    </>
  )
}

function Formulario({ cid, dados }: { cid: string; dados: CondominioDados }) {
  const salvar = useSalvarDadosCondominio(cid)
  const inicial = useMemo(() => valoresIniciais(dados), [dados])
  const [v, setV] = useState<Campos>(inicial)
  const alterado = (Object.keys(inicial) as (keyof Campos)[]).some((k) => v[k] !== inicial[k])
  const erro = salvar.error
  const campo = (nome: keyof Campos) => (eApiError(erro) ? erro.campo(nome) : undefined)

  const mudar = (nome: keyof Campos, valor: string) => setV((atual) => ({ ...atual, [nome]: valor }))

  // Rua e número mudam também a linha do endereço, enquanto ela for a composição dos dois.
  const mudarRuaNumero = (nome: 'rua' | 'numero', valor: string) =>
    setV((atual) => {
      const proximo = { ...atual, [nome]: valor }
      const antes = enderecoComposto(atual.rua, atual.numero)
      if (!atual.endereco.trim() || atual.endereco.trim() === antes) {
        proximo.endereco = enderecoComposto(proximo.rua, proximo.numero)
      }
      return proximo
    })

  const enviar = (e: FormEvent) => {
    e.preventDefault()
    const nulo = (s: string) => (s.trim() ? s.trim() : null)
    salvar.mutate(
      {
        endereco: v.endereco.trim(),
        rua: nulo(v.rua),
        numero: nulo(v.numero),
        bairro: nulo(v.bairro),
        cidade: nulo(v.cidade),
        estado: nulo(v.estado),
        cep: nulo(v.cep),
        telefone: v.telefone === inicial.telefone ? (dados.telefone ?? '') : v.telefone,
        email: nulo(v.email),
        responsavel: v.responsavel.trim(),
      },
      { onSuccess: () => toast({ titulo: 'Dados do condomínio salvos' }) },
    )
  }

  return (
    <form noValidate onSubmit={enviar} className="flex max-w-3xl flex-col gap-4 md:gap-6">
      <Section titulo="Identificação">
        <DescriptionList
          className="border-t-0"
          itens={[
            {
              id: 'nome',
              termo: 'Nome',
              // Abaixo de 1024 px a etiqueta de demonstração fica só com o ícone, como nas listas: com a
              // letra grande, a palavra inteira não cabe ao lado do nome.
              valor: <NomeComDemo nome={dados.nome} demo={dados.demo} compacta="celular" />,
            },
            { id: 'cnpj', termo: 'CNPJ', valor: dados.cnpj ?? <span className="text-tinta-2">Não informado</span> },
            { id: 'desde', termo: 'Na ODRCon desde', valor: formatarData(dados.criadoEm) },
          ]}
        />
        <p className="mt-4 flex items-start gap-2 text-sm text-muted-foreground">
          <Lock className="mt-0.5 size-4 shrink-0" aria-hidden />
          <span>
            Nome e CNPJ: para alterar, fale com a ODRCon.{' '}
            <TextLink
              to={`/sindico/${cid}/suporte?novo=1&categoria=cadastro&assunto=${encodeURIComponent('Alterar o nome ou o CNPJ do condomínio')}`}
            >
              Abrir um chamado
            </TextLink>
          </span>
        </p>
      </Section>

      <Section titulo="Endereço">
        <div className="grid grid-cols-[minmax(0,1fr)] gap-4 sm:grid-cols-6">
          <Field rotulo="Rua" opcional erro={campo('rua')} className="sm:col-span-4">
            <Input value={v.rua} onChange={(e) => mudarRuaNumero('rua', e.target.value)} autoComplete="address-line1" maxLength={200} />
          </Field>
          <Field rotulo="Número" opcional erro={campo('numero')} className="sm:col-span-2">
            <Input value={v.numero} onChange={(e) => mudarRuaNumero('numero', e.target.value)} maxLength={20} />
          </Field>
          <Field rotulo="Bairro" opcional erro={campo('bairro')} className="sm:col-span-3">
            <Input value={v.bairro} onChange={(e) => mudar('bairro', e.target.value)} maxLength={120} />
          </Field>
          <Field rotulo="CEP" opcional erro={campo('cep')} className="sm:col-span-3">
            <Input value={v.cep} onChange={(e) => mudar('cep', mascararCep(e.target.value))} inputMode="numeric" autoComplete="postal-code" />
          </Field>
          <Field rotulo="Cidade" opcional erro={campo('cidade')} className="sm:col-span-4">
            <Input value={v.cidade} onChange={(e) => mudar('cidade', e.target.value)} autoComplete="address-level2" maxLength={120} />
          </Field>
          <Field rotulo="UF" opcional erro={campo('estado')} className="sm:col-span-2">
            <Select value={v.estado} onChange={(e) => mudar('estado', e.target.value)}>
              <option value="">—</option>
              {UFS.map((uf) => (
                <option key={uf} value={uf}>
                  {uf}
                </option>
              ))}
            </Select>
          </Field>
          <Field
            rotulo="Endereço nos documentos"
            ajuda="Linha única usada nos termos de acordo. Muda sozinha quando você altera a rua ou o número."
            erro={campo('endereco')}
            className="sm:col-span-6"
          >
            <Input value={v.endereco} onChange={(e) => mudar('endereco', e.target.value)} maxLength={300} />
          </Field>
        </div>
      </Section>

      <Section titulo="Contato">
        <div className="grid grid-cols-[minmax(0,1fr)] gap-4 sm:grid-cols-2">
          <Field rotulo="Telefone" erro={campo('telefone')}>
            <Input
              value={v.telefone}
              onChange={(e) => mudar('telefone', mascararTelefone(e.target.value))}
              inputMode="tel"
              autoComplete="tel"
            />
          </Field>
          <Field rotulo="E-mail" opcional erro={campo('email')}>
            <Input type="email" value={v.email} onChange={(e) => mudar('email', e.target.value)} autoComplete="email" maxLength={200} />
          </Field>
          <Field
            rotulo="Responsável"
            ajuda="Quem responde pelo condomínio: o síndico ou a administradora."
            erro={campo('responsavel')}
            className="sm:col-span-2"
          >
            <Input value={v.responsavel} onChange={(e) => mudar('responsavel', e.target.value)} maxLength={120} />
          </Field>
        </div>
      </Section>

      {/* Salvar vale para os três cartões: fica embaixo deles, no chão. */}
      <div className="flex flex-col gap-4">
        {erro && <Callout tom="erro">{eApiError(erro) ? erro.erro : 'Algo deu errado. Tente de novo.'}</Callout>}
        <div className="flex flex-wrap gap-2">
          <Button type="submit" variante="primario" icone={Save} carregando={salvar.isPending}>
            Salvar alterações
          </Button>
          {alterado && (
            <Button
              icone={RotateCcw}
              onClick={() => {
                setV(inicial)
                salvar.reset()
              }}
            >
              Desfazer alterações
            </Button>
          )}
        </div>
      </div>
    </form>
  )
}

/** Esqueleto com a forma dos cartões: a identificação e os campos do endereço. */
function Carregando() {
  return (
    <div role="status" className="flex max-w-3xl flex-col gap-4 md:gap-6">
      <span className="sr-only">Carregando os dados do condomínio…</span>
      <Card aria-hidden className={CLASSE_CARTAO}>
        <CardHeader>
          <Skeleton className="h-6 w-40" />
        </CardHeader>
        <CardContent>
          <Skeleton className="h-28 w-full" />
        </CardContent>
      </Card>
      <Card aria-hidden className={CLASSE_CARTAO}>
        <CardHeader>
          <Skeleton className="h-6 w-32" />
        </CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-2">
          {[0, 1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-16 w-full" />
          ))}
        </CardContent>
      </Card>
    </div>
  )
}
