// Campos do gerador de unidades e a prévia do prédio (a mesma fachada que o síndico vai ver).

import { Building2, CircleAlert, House, List } from 'lucide-react'
import { memo, useId, useMemo, useRef, type ReactNode } from 'react'
import type { TipoUnidade } from '@/api/tipos'
import { Callout, Field, Input, Section, SegmentedControl, Select, Textarea, type OpcaoSegmento } from '@/components/ui'
import { Fachada } from '@/components/viz'
import { cx } from '@/lib/cx'
import { formatarNumero, pluralizar } from '@/lib/formato'
import {
  MAX_BLOCOS,
  OUTRO,
  amostraNomes,
  letraDoBloco,
  ordinal,
  predioDosNomes,
  type CampoGerador,
  type EntradaGerador,
  type ErrosGerador,
  type ModoGerador,
  type ResultadoGerador,
} from './gerador'

const MODOS: { valor: ModoGerador; rotulo: string; icone: typeof Building2 }[] = [
  { valor: 'TORRES', rotulo: 'Torres', icone: Building2 },
  { valor: 'CASAS', rotulo: 'Casas', icone: House },
  { valor: 'LISTA', rotulo: 'Lista', icone: List },
]

const TIPOS: TipoUnidade[] = ['Apartamento', 'Casa', 'Outro']

/** Atalhos de quantidade: um clique cobre os casos comuns; "Personalizado" abre o campo. */
const OPCOES_BLOCOS: OpcaoSegmento<string>[] = [
  // "0" e não "Nenhum": os seis atalhos cabem numa linha no celular.
  ...[0, 1, 2, 3, 4].map((n) => ({ valor: String(n), rotulo: String(n), rotuloAcessivel: n === 1 ? '1 bloco' : `${n} blocos` })),
  { valor: OUTRO, rotulo: 'Personalizado' },
]
const OPCOES_CASAS: OpcaoSegmento<string>[] = [
  ...[10, 20, 30, 50].map((n) => ({ valor: String(n), rotulo: String(n), rotuloAcessivel: `${n} casas` })),
  { valor: OUTRO, rotulo: 'Personalizado' },
]

/** Prévia desenhada até este tamanho; acima disso, só os números. */
const LIMITE_DESENHO = 1500

/** Com mais caixas que isto, a lista rola dentro de uma moldura em vez de alongar a página. */
const CAIXAS_SEM_ROLAGEM = 30

/** "fica A", "ficam A e B", "ficam A, B e C", "ficam de A a F". */
function textoPadrao(n: number, nome: (i: number) => string): string {
  if (n === 1) return `fica ${nome(0)}`
  if (n === 2) return `ficam ${nome(0)} e ${nome(1)}`
  if (n === 3) return `ficam ${nome(0)}, ${nome(1)} e ${nome(2)}`
  return `ficam de ${nome(0)} a ${nome(n - 1)}`
}

export interface CamposGeradorProps {
  valor: EntradaGerador
  aoMudar: (valor: EntradaGerador) => void
  resultado: ResultadoGerador
  /** Mostrar "falta preencher" (depois da primeira tentativa de salvar). */
  mostrarFaltando: boolean
  errosServidor?: ErrosGerador
  /** Acrescentar unidades: no modo lista, quem cadastra escolhe o tipo. */
  tipoLista?: { valor: TipoUnidade | ''; aoMudar: (tipo: TipoUnidade | '') => void; erro?: string }
}

export function CamposGerador({ valor, aoMudar, resultado, mostrarFaltando, errosServidor, tipoLista }: CamposGeradorProps) {
  const idModo = useId()
  const erro = (campo: CampoGerador) =>
    resultado.erros[campo] ?? (mostrarFaltando ? resultado.faltando[campo] : undefined) ?? errosServidor?.[campo]
  const texto = (campo: 'andares' | 'unidadesPorAndar' | 'lista') => ({
    value: valor[campo],
    onChange: (e: { target: { value: string } }) => aoMudar({ ...valor, [campo]: e.target.value }),
  })
  const numero = { inputMode: 'numeric' as const, autoComplete: 'off', maxLength: 4 }

  // Ao abrir "Personalizado", o campo já vem com a quantidade do atalho que estava escolhido.
  const escolherBlocos = (blocos: string) =>
    aoMudar({
      ...valor,
      blocos,
      blocosOutro: blocos === OUTRO && !valor.blocosOutro && valor.blocos !== '0' ? valor.blocos : valor.blocosOutro,
    })
  const escolherCasas = (casas: string) =>
    aoMudar({
      ...valor,
      casas,
      casasOutro: casas === OUTRO && !valor.casasOutro && valor.casas ? valor.casas : valor.casasOutro,
    })

  const nBlocos = resultado.quantidadeBlocos
  const nCasas = resultado.quantidadeCasas

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col gap-1.5">
        <span id={idModo} className="text-base font-medium text-foreground">
          Como são as unidades
        </span>
        <SegmentedControl
          rotulo="Como são as unidades"
          opcoes={MODOS}
          valor={valor.modo}
          aoMudar={(modo) => aoMudar({ ...valor, modo })}
          className="self-start"
        />
      </div>

      {valor.modo === 'TORRES' && (
        <>
          <p className="-mt-1 text-base text-muted-foreground">
            Gera 101, 102… em cada andar. Com blocos, A-101, A-102… e B-101, B-102…
          </p>
          <EscolhaQuantidade
            rotulo="Blocos"
            opcoes={OPCOES_BLOCOS}
            escolha={valor.blocos}
            digitada={valor.blocosOutro}
            maximo={MAX_BLOCOS}
            palavra="blocos"
            pergunta="Quantos blocos"
            erro={erro('blocos')}
            aoEscolher={escolherBlocos}
            aoDigitar={(blocosOutro) => aoMudar({ ...valor, blocosOutro })}
          />
          {nBlocos > 0 && (
            <CaixasDeNome
              titulo="Nome de cada bloco"
              ajuda={`Em branco, ${textoPadrao(nBlocos, letraDoBloco)}. Até 3 letras ou números.`}
              prefixo="Bloco"
              quantidade={nBlocos}
              valores={valor.nomesBlocos}
              padrao={letraDoBloco}
              rotuloCaixa={(i) => `Nome do ${ordinal(i)} bloco`}
              maxLength={3}
              invalidas={resultado.blocosInvalidos}
              erro={erro('nomesBlocos')}
              aoMudar={(nomesBlocos) => aoMudar({ ...valor, nomesBlocos })}
            />
          )}
          <div className="grid grid-cols-2 gap-5">
            <Field rotulo="Andares" erro={erro('andares')}>
              <Input {...texto('andares')} {...numero} />
            </Field>
            <Field rotulo="Unidades por andar" erro={erro('unidadesPorAndar')}>
              <Input {...texto('unidadesPorAndar')} {...numero} />
            </Field>
          </div>
        </>
      )}

      {valor.modo === 'CASAS' && (
        <>
          <p className="-mt-1 text-base text-muted-foreground">Cada casa vira uma unidade: Casa 1, Casa 2…</p>
          <EscolhaQuantidade
            rotulo="Casas"
            opcoes={OPCOES_CASAS}
            escolha={valor.casas}
            digitada={valor.casasOutro}
            maximo={resultado.limiteCasas}
            palavra="casas"
            pergunta="Quantas casas"
            erro={erro('casas')}
            aoEscolher={escolherCasas}
            aoDigitar={(casasOutro) => aoMudar({ ...valor, casasOutro })}
          />
          {nCasas > 0 && (
            <CaixasDeNome
              titulo="Número de cada casa"
              ajuda={`Em branco, ${textoPadrao(nCasas, (i) => String(i + 1))}. Uma letra no fim, se precisar: 12A.`}
              prefixo="Casa"
              quantidade={nCasas}
              valores={valor.numerosCasas}
              padrao={(i) => String(i + 1)}
              rotuloCaixa={(i) => `Número da ${ordinal(i, true)} casa`}
              maxLength={5}
              invalidas={resultado.casasInvalidas}
              erro={erro('numerosCasas')}
              aoMudar={(numerosCasas) => aoMudar({ ...valor, numerosCasas })}
            />
          )}
        </>
      )}

      {valor.modo === 'LISTA' && (
        <>
          {tipoLista && (
            <Field rotulo="Tipo das unidades" erro={tipoLista.erro} className="max-w-60">
              <Select value={tipoLista.valor} onChange={(e) => tipoLista.aoMudar(e.target.value as TipoUnidade | '')}>
                <option value="">Escolha</option>
                {TIPOS.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </Select>
            </Field>
          )}
          <Field
            rotulo="Unidades"
            ajuda="Uma por linha. Exemplos: 101, Apto 202, B-304, Casa 5, Loja 1."
            erro={erro('lista')}
          >
            <Textarea {...texto('lista')} rows={8} spellCheck={false} />
          </Field>
        </>
      )}

      {(resultado.erros.total || errosServidor?.total) && (
        <Callout tom="erro">{resultado.erros.total ?? errosServidor?.total}</Callout>
      )}
    </div>
  )
}

function MensagemErro({ id, children }: { id: string; children: ReactNode }) {
  return (
    <p id={id} className="flex items-start gap-1.5 text-sm font-medium text-destructive">
      <CircleAlert className="mt-px size-4 shrink-0" aria-hidden />
      <span>{children}</span>
    </p>
  )
}

/**
 * Quantidade por atalhos (radiogroup) e "Personalizado", que abre um campo ao lado
 * com a palavra da unidade ("[ 12 ] blocos até 26").
 */
function EscolhaQuantidade({
  rotulo,
  opcoes,
  escolha,
  digitada,
  maximo,
  palavra,
  pergunta,
  erro,
  aoEscolher,
  aoDigitar,
}: {
  rotulo: string
  opcoes: OpcaoSegmento<string>[]
  escolha: string
  digitada: string
  maximo: number
  palavra: string
  /** Nome do campo de "Personalizado" para leitores de tela ("Quantas casas"). */
  pergunta: string
  erro?: string
  aoEscolher: (escolha: string) => void
  aoDigitar: (digitada: string) => void
}) {
  const idErro = useId()
  const idLimite = useId()
  const outro = escolha === OUTRO
  return (
    <div className="flex flex-col gap-1.5">
      <span className="text-base font-medium text-foreground">{rotulo}</span>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <SegmentedControl
          rotulo={rotulo}
          opcoes={opcoes}
          valor={escolha}
          aoMudar={aoEscolher}
          invalido={Boolean(erro) && !outro}
          descritoPor={erro && !outro ? idErro : undefined}
        />
        {outro && (
          <label className="inline-flex flex-wrap items-center gap-x-2 gap-y-1 text-base text-foreground">
            <span className="block w-20">
              <Input
                value={digitada}
                onChange={(e) => aoDigitar(e.target.value)}
                aria-label={pergunta}
                aria-describedby={cx(idLimite, erro && idErro) || undefined}
                invalido={Boolean(erro)}
                inputMode="numeric"
                autoComplete="off"
                maxLength={3}
                className="tabular-nums"
              />
            </span>
            <span aria-hidden>{palavra}</span>
            <span id={idLimite} className="text-sm text-muted-foreground">
              até {formatarNumero(maximo)}
            </span>
          </label>
        )}
      </div>
      {erro && <MensagemErro id={idErro}>{erro}</MensagemErro>}
    </div>
  )
}

/**
 * Uma caixa por bloco ou casa, lida como a placa final ("Bloco [A]", "Casa [12]"). O padrão
 * da posição fica como placeholder: em branco, vale ele. Com muitas caixas, a lista rola
 * dentro de uma moldura.
 */
function CaixasDeNome({
  titulo,
  ajuda,
  prefixo,
  quantidade,
  valores,
  padrao,
  rotuloCaixa,
  maxLength,
  invalidas,
  erro,
  aoMudar,
}: {
  titulo: string
  ajuda: string
  prefixo: string
  quantidade: number
  valores: string[]
  padrao: (i: number) => string
  rotuloCaixa: (i: number) => string
  maxLength: number
  invalidas: number[]
  erro?: string
  aoMudar: (valores: string[]) => void
}) {
  const idTitulo = useId()
  const idAjuda = useId()
  const idErro = useId()
  // Caixas memorizadas: digitar numa não redesenha as outras 299. A função lê sempre os valores atuais.
  const atual = useRef({ valores, aoMudar })
  atual.current = { valores, aoMudar }
  const mudar = useRef((i: number, texto: string) => {
    const novos = [...atual.current.valores]
    while (novos.length <= i) novos.push('')
    novos[i] = texto
    atual.current.aoMudar(novos)
  }).current
  const ruins = new Set(invalidas)
  const rolagem = quantidade > CAIXAS_SEM_ROLAGEM

  return (
    <div role="group" aria-labelledby={idTitulo} aria-describedby={cx(idAjuda, erro && idErro)} className="flex flex-col gap-1.5">
      <p id={idTitulo} className="text-base font-medium text-foreground">
        {titulo}
        <span className="font-normal text-muted-foreground"> (opcional)</span>
      </p>
      <p id={idAjuda} className="-mt-0.5 text-sm text-muted-foreground">
        {ajuda}
      </p>
      <div
        className={cx(
          'grid grid-cols-[repeat(auto-fill,minmax(6.75rem,1fr))] gap-2',
          // A altura corta a 8ª linha no meio: dá para ver que a lista continua.
          rolagem && 'max-h-[24rem] overflow-y-auto overscroll-contain rounded-md border border-border p-2',
        )}
      >
        {Array.from({ length: quantidade }, (_, i) => (
          <CaixaNome
            key={i}
            indice={i}
            prefixo={prefixo}
            valor={valores[i] ?? ''}
            padrao={padrao(i)}
            rotulo={rotuloCaixa(i)}
            maxLength={maxLength}
            invalida={ruins.has(i)}
            idErro={erro ? idErro : undefined}
            aoMudar={mudar}
          />
        ))}
      </div>
      {erro && <MensagemErro id={idErro}>{erro}</MensagemErro>}
    </div>
  )
}

const CaixaNome = memo(function CaixaNome({
  indice,
  prefixo,
  valor,
  padrao,
  rotulo,
  maxLength,
  invalida,
  idErro,
  aoMudar,
}: {
  indice: number
  prefixo: string
  valor: string
  padrao: string
  rotulo: string
  maxLength: number
  invalida: boolean
  idErro?: string
  aoMudar: (indice: number, valor: string) => void
}) {
  return (
    <label
      className={cx(
        'flex min-h-11 cursor-text items-center rounded-sm border bg-card transition-[border-color] duration-150 lg:min-h-10',
        // O anel colado e o fio `ring` ficam na caixa inteira (prefixo e campo), como nos outros campos.
        'has-[:focus-visible]:border-ring has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-0',
        invalida ? 'border-destructive has-[:focus-visible]:border-destructive' : 'border-input hover:border-muted-foreground',
      )}
    >
      <span aria-hidden className="shrink-0 pr-1.5 pl-3 text-sm text-muted-foreground select-none">
        {prefixo}
      </span>
      <input
        value={valor}
        onChange={(e) => aoMudar(indice, e.target.value)}
        placeholder={padrao}
        aria-label={rotulo}
        aria-invalid={invalida || undefined}
        aria-describedby={invalida ? idErro : undefined}
        maxLength={maxLength}
        autoCapitalize="characters"
        autoComplete="off"
        spellCheck={false}
        className="placa-numero w-full min-w-0 bg-transparent py-2 pr-3 text-lg text-foreground uppercase placeholder:font-normal focus-visible:outline-none lg:text-base"
      />
    </label>
  )
})

function resumoGerador(resultado: ResultadoGerador, modo: ModoGerador): string | null {
  const { nomes, blocos, gerador } = resultado
  if (modo === 'TORRES' && gerador?.modo === 'TORRES') {
    const partes = [
      blocos.length === 0
        ? 'Sem blocos'
        : blocos.length === 1
          ? `Bloco ${blocos[0]}`
          : `Blocos ${blocos.slice(0, -1).join(', ')} e ${blocos[blocos.length - 1]}`,
      pluralizar(gerador.andares, 'andar', 'andares'),
      `${formatarNumero(gerador.unidadesPorAndar)} por andar`,
    ]
    return partes.join(' · ')
  }
  if (modo === 'CASAS' && nomes.length) {
    if (resultado.numeracaoPropria) return 'Numeração personalizada'
    return nomes.length === 1 ? 'Casa 1' : `Casa 1 a Casa ${nomes.length}`
  }
  if (modo === 'LISTA' && resultado.repetidos > 0) {
    return `${pluralizar(resultado.repetidos, 'nome repetido ignorado', 'nomes repetidos ignorados')}`
  }
  return null
}

/**
 * Prévia: quantas unidades, uma amostra dos nomes e o desenho do prédio, num cartão (ao lado do
 * formulário no computador).
 */
export function PreviaUnidades({
  resultado,
  modo,
  titulo = 'Prévia das unidades',
  className,
}: {
  resultado: ResultadoGerador
  modo: ModoGerador
  titulo?: string
  className?: string
}) {
  const { nomes } = resultado
  const predio = useMemo(
    () => (nomes.length > 0 && nomes.length <= LIMITE_DESENHO ? predioDosNomes(nomes) : null),
    [nomes],
  )
  const resumo = resumoGerador(resultado, modo)
  const comErro = Object.keys(resultado.erros).length > 0

  return (
    <Section titulo={titulo} className={className}>
      {nomes.length === 0 ? (
        // Estado vazio sem a moldura tracejada: o cartão já é a moldura (nunca painel dentro de cartão).
        <div className="flex flex-col items-center gap-2 pt-3 pb-2 text-center">
          <Building2 className="size-6 text-muted-foreground" strokeWidth={1.75} aria-hidden />
          <div className="flex max-w-[52ch] flex-col gap-1">
            <p className="text-base font-semibold text-foreground">
              {comErro ? 'Falta acertar as unidades' : 'O prédio aparece aqui'}
            </p>
            <p className="text-base text-muted-foreground">
              {comErro
                ? 'Corrija os campos marcados em Unidades para ver a fachada antes de salvar.'
                : 'Escolha como são as unidades e preencha os números para ver a fachada antes de salvar.'}
            </p>
          </div>
        </div>
      ) : (
        <>
          <div aria-live="polite">
            <p className="flex items-baseline gap-2 text-base text-muted-foreground">
              <span className="text-2xl font-semibold text-foreground tabular-nums">{formatarNumero(nomes.length)}</span>
              <span>{nomes.length === 1 ? 'unidade' : 'unidades'}</span>
            </p>
            {resumo && <p className="text-base text-muted-foreground">{resumo}</p>}
          </div>
          <p className="mt-2 text-sm text-muted-foreground [overflow-wrap:break-word]">
            <span className="font-medium text-foreground">Nomes:</span> {amostraNomes(nomes)}
          </p>
          {predio ? (
            <div className="mt-4">
              <Fachada predio={predio} compacta area="odrcon" />
              <p className="mt-2 text-sm text-muted-foreground">
                Sem moradores ainda: as janelas acendem quando o síndico cadastrar quem mora em cada unidade.
              </p>
            </div>
          ) : (
            <p className="mt-4 text-sm text-muted-foreground">
              São mais de {formatarNumero(LIMITE_DESENHO)} unidades: a fachada aparece no condomínio depois de salvar.
            </p>
          )}
        </>
      )}
    </Section>
  )
}
