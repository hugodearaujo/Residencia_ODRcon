// Campos do gerador de unidades e a prévia do prédio (a mesma fachada que o síndico vai ver).

import { Building2, House, List } from 'lucide-react'
import { useId, useMemo } from 'react'
import type { TipoUnidade } from '@/api/tipos'
import { Callout, Field, Input, SegmentedControl, Select, Textarea } from '@/components/ui'
import { Fachada } from '@/components/viz'
import { cx } from '@/lib/cx'
import { formatarNumero, pluralizar } from '@/lib/formato'
import {
  amostraNomes,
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

/** Prévia desenhada até este tamanho; acima disso, só os números. */
const LIMITE_DESENHO = 1500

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
  const texto = (campo: Exclude<keyof EntradaGerador, 'modo'>) => ({
    value: valor[campo],
    onChange: (e: { target: { value: string } }) => aoMudar({ ...valor, [campo]: e.target.value }),
  })
  const numero = { inputMode: 'numeric' as const, autoComplete: 'off', maxLength: 4 }

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col gap-1.5">
        <span id={idModo} className="text-base font-medium text-tinta">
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
          <p className="-mt-1 text-base text-tinta-2">
            Gera 101, 102… em cada andar. Com blocos, A-101, A-102… e B-101, B-102…
          </p>
          <Field
            rotulo="Blocos"
            opcional
            ajuda="Separe por vírgula, como A, B, C. Deixe em branco se não houver blocos."
            erro={erro('blocos')}
          >
            <Input {...texto('blocos')} autoCapitalize="characters" autoComplete="off" spellCheck={false} />
          </Field>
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
          <p className="-mt-1 text-base text-tinta-2">Gera Casa 1, Casa 2… até a quantidade informada.</p>
          <Field rotulo="Quantidade de casas" erro={erro('quantidade')} className="max-w-60">
            <Input {...texto('quantidade')} {...numero} />
          </Field>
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
  if (modo === 'CASAS' && nomes.length) return nomes.length === 1 ? 'Casa 1' : `Casa 1 a Casa ${nomes.length}`
  if (modo === 'LISTA' && resultado.repetidos > 0) {
    return `${pluralizar(resultado.repetidos, 'nome repetido ignorado', 'nomes repetidos ignorados')}`
  }
  return null
}

/** Prévia: quantas unidades, uma amostra dos nomes e o desenho do prédio. */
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
  const idTitulo = useId()
  const { nomes } = resultado
  const predio = useMemo(
    () => (nomes.length > 0 && nomes.length <= LIMITE_DESENHO ? predioDosNomes(nomes) : null),
    [nomes],
  )
  const resumo = resumoGerador(resultado, modo)

  return (
    <section aria-labelledby={idTitulo} className={cx('rounded-md border border-fio bg-superficie p-4 lg:p-5', className)}>
      <h2 id={idTitulo} className="text-lg font-semibold text-tinta">
        {titulo}
      </h2>
      {nomes.length === 0 ? (
        // Estado vazio sem a moldura tracejada: o painel já é a moldura (nunca painel dentro de painel).
        <div className="mt-2 flex flex-col items-center gap-2 pt-6 pb-3 text-center">
          <Building2 className="size-6 text-tinta-3" strokeWidth={1.75} aria-hidden />
          <div className="flex max-w-[52ch] flex-col gap-1">
            <p className="text-base font-semibold text-tinta">O prédio aparece aqui</p>
            <p className="text-base text-tinta-2">
              Escolha como são as unidades e preencha os números para ver a fachada antes de salvar.
            </p>
          </div>
        </div>
      ) : (
        <>
          <div aria-live="polite">
            <p className="mt-1 flex items-baseline gap-2 text-base text-tinta-2">
              <span className="text-2xl font-semibold text-tinta">{formatarNumero(nomes.length)}</span>
              <span>{nomes.length === 1 ? 'unidade' : 'unidades'}</span>
            </p>
            {resumo && <p className="text-base text-tinta-2">{resumo}</p>}
          </div>
          <p className="mt-2 text-sm text-tinta-2 [overflow-wrap:break-word]">
            <span className="font-medium text-tinta">Nomes:</span> {amostraNomes(nomes)}
          </p>
          {predio ? (
            <div className="mt-4">
              <Fachada predio={predio} compacta area="odrcon" />
              <p className="mt-2 text-sm text-tinta-2">
                Sem moradores ainda: as janelas acendem quando o síndico cadastrar quem mora em cada unidade.
              </p>
            </div>
          ) : (
            <p className="mt-4 text-sm text-tinta-2">
              São mais de {formatarNumero(LIMITE_DESENHO)} unidades: a fachada aparece no condomínio depois de salvar.
            </p>
          )}
        </>
      )}
    </section>
  )
}
