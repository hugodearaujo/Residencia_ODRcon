// Unidades cadastradas (como plaquinhas de porta, com a luz acesa quando há morador) e o
// acréscimo de várias de uma vez, com o mesmo gerador do cadastro do condomínio.

import { DoorOpen, Plus } from 'lucide-react'
import { useEffect, useId, useMemo, useRef, useState, type FormEvent } from 'react'
import { useCriarUnidadesOdrcon, useUnidadesOdrcon } from '@/api/odrcon'
import type { TipoUnidade, UnidadeLinha } from '@/api/tipos'
import { Button, EmptyState, ErrorState, Section, SkeletonTexto, toast } from '@/components/ui'
import { cx } from '@/lib/cx'
import { formatarNumero, pluralizar } from '@/lib/formato'
import { AvisoDeErro, CampoBusca, camposDoErro, normalizar } from './comum'
import { focarPrimeiroCampo, focarPrimeiroErro, useFormularioNoLugar } from '@/lib/foco'
import { CamposGerador } from './GeradorUnidades'
import {
  CAMPOS_SERVIDOR_GERADOR,
  ENTRADA_INICIAL,
  amostraNomes,
  errosDoServidorNoGerador,
  interpretarGerador,
  type EntradaGerador,
} from './gerador'

const LIMITE = 48

function resumoUnidades(lista: UnidadeLinha[]): string {
  const ativas = lista.filter((u) => u.ativa)
  const comMorador = ativas.filter((u) => u.moradores > 0).length
  const desativadas = lista.length - ativas.length
  return [
    pluralizar(ativas.length, 'unidade ativa', 'unidades ativas'),
    `${formatarNumero(comMorador)} com morador cadastrado`,
    desativadas ? pluralizar(desativadas, 'desativada', 'desativadas') : null,
  ]
    .filter(Boolean)
    .join(' · ')
}

function textoUnidade(u: UnidadeLinha): string {
  if (!u.ativa) return 'desativada'
  return u.moradores === 0 ? 'sem morador cadastrado' : pluralizar(u.moradores, 'morador', 'moradores')
}

export function UnidadesDoCondominio({ condominioId, id, className }: { condominioId: string; id?: string; className?: string }) {
  const unidades = useUnidadesOdrcon(condominioId)
  const form = useFormularioNoLugar<'cabecalho' | 'vazio'>('cabecalho')
  const acrescentando = form.aberto
  const [busca, setBusca] = useState('')
  const [todas, setTodas] = useState(false)
  const lista = useMemo(() => unidades.data ?? [], [unidades.data])

  const filtradas = useMemo(() => {
    const termo = normalizar(busca)
    return termo ? lista.filter((u) => normalizar(u.nome).includes(termo)) : lista
  }, [lista, busca])
  const visiveis = todas || busca ? filtradas : filtradas.slice(0, LIMITE)

  // "Mostrar todas" some ao ser usado: o foco vai para a primeira unidade que apareceu.
  const primeiraNova = useRef<HTMLLIElement>(null)
  const focarNova = useRef(false)
  useEffect(() => {
    if (!todas || !focarNova.current) return
    focarNova.current = false
    primeiraNova.current?.focus()
  }, [todas])
  const mostrarTodas = () => {
    focarNova.current = true
    setTodas(true)
  }

  return (
    <Section
      id={id}
      titulo="Unidades"
      descricao={unidades.data ? resumoUnidades(lista) : 'Unidades cadastradas e moradores em cada uma.'}
      acoes={
        !acrescentando && (
          <Button
            ref={form.refBotao('cabecalho')}
            tamanho="sm"
            icone={Plus}
            onClick={() => form.abrir('cabecalho')}
            disabled={unidades.isPending}
          >
            Acrescentar unidades
          </Button>
        )
      }
      className={className}
    >
      {acrescentando && (
        <FormAcrescentar
          condominioId={condominioId}
          existentes={lista}
          aoFechar={form.fechar}
          aoAcrescentar={form.salvou}
          // Com as unidades embaixo, um fio de ponta a ponta separa o formulário delas.
          className={
            lista.length > 0 ? '-mx-(--card-spacing) mb-6 border-b px-(--card-spacing) pb-6' : unidades.isError ? 'mb-6' : undefined
          }
        />
      )}
      {unidades.isPending ? (
        <SkeletonTexto linhas={3} />
      ) : unidades.isError ? (
        <ErrorState erro={unidades.error} aoTentarDeNovo={() => void unidades.refetch()} />
      ) : lista.length === 0 ? (
        !acrescentando && (
          <EmptyState
            compacto
            icone={DoorOpen}
            titulo="Nenhuma unidade cadastrada"
            descricao="Sem unidades, o síndico não consegue cadastrar moradores e a SophIA não reconhece ninguém."
            acao={
              <Button ref={form.refBotao('vazio')} tamanho="sm" icone={Plus} onClick={() => form.abrir('vazio')}>
                Acrescentar unidades
              </Button>
            }
          />
        )
      ) : (
        <>
          {lista.length > LIMITE && (
            <>
              <CampoBusca rotulo="Buscar unidade" valor={busca} aoMudar={setBusca} className="mb-2 sm:w-80" />
              {/* Sempre montada: cada letra da busca anuncia quantas unidades ficaram (e quando nenhuma). */}
              <p role="status" className={cx('text-sm text-muted-foreground', busca ? 'mb-3' : 'sr-only')}>
                {busca
                  ? filtradas.length > 0
                    ? `${pluralizar(filtradas.length, 'unidade', 'unidades')} com “${busca}”`
                    : `Nenhuma unidade com “${busca}”`
                  : ''}
              </p>
            </>
          )}
          {/* Busca sem resultado: a contagem acima já diz "Nenhuma unidade com …". */}
          {filtradas.length === 0 ? null : (
            <ul className="grid grid-cols-[repeat(auto-fill,minmax(7.75rem,1fr))] gap-1.5" aria-label="Unidades cadastradas">
              {visiveis.map((u, i) => (
                <li
                  key={u.nome}
                  ref={todas && i === LIMITE ? primeiraNova : undefined}
                  tabIndex={todas && i === LIMITE ? -1 : undefined}
                  title={`${u.nome}: ${textoUnidade(u)}`}
                  className={cx(
                    'flex min-h-9 items-center gap-2 rounded-sm border px-2.5',
                    u.ativa ? 'border-border bg-card' : 'border-dashed border-input',
                    u.nome.length > 9 && 'col-span-2',
                  )}
                >
                  <span
                    aria-hidden
                    className={cx(
                      'size-2.5 shrink-0 rounded-[1px]',
                      !u.ativa ? 'border border-input' : u.moradores > 0 ? 'bg-luz' : 'bg-janela-apagada',
                    )}
                  />
                  <span className={cx('placa-numero min-w-0 truncate', !u.ativa && 'text-muted-foreground line-through')}>{u.nome}</span>
                  <span className="ml-auto text-sm text-muted-foreground tabular-nums" aria-hidden>
                    {u.ativa && u.moradores > 0 ? u.moradores : ''}
                  </span>
                  <span className="sr-only">: {textoUnidade(u)}</span>
                </li>
              ))}
            </ul>
          )}
          {!todas && !busca && filtradas.length > LIMITE && (
            <Button variante="discreto" tamanho="sm" onClick={mostrarTodas} className="mt-3">
              Mostrar todas as {formatarNumero(filtradas.length)} unidades
            </Button>
          )}
          <p className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-muted-foreground">
            <span className="inline-flex items-center gap-1.5">
              <span aria-hidden className="size-2.5 rounded-[1px] bg-luz" /> com morador (o número diz quantos)
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span aria-hidden className="size-2.5 rounded-[1px] bg-janela-apagada" /> sem morador
            </span>
          </p>
        </>
      )}
    </Section>
  )
}

function FormAcrescentar({
  condominioId,
  existentes,
  aoFechar,
  aoAcrescentar,
  className,
}: {
  condominioId: string
  existentes: UnidadeLinha[]
  /** Cancelar. */
  aoFechar: () => void
  /** Depois de acrescentar. */
  aoAcrescentar: () => void
  className?: string
}) {
  const criar = useCriarUnidadesOdrcon(condominioId)
  const form = useRef<HTMLFormElement>(null)
  // Abre no lugar do botão, que some: o foco vem para o primeiro campo em vez de cair na página.
  useEffect(() => focarPrimeiroCampo(form.current), [])
  const idTitulo = useId()
  const [entrada, setEntrada] = useState<EntradaGerador>({ ...ENTRADA_INICIAL, modo: 'LISTA' })
  const [tipoLista, setTipoLista] = useState<TipoUnidade | ''>('')
  const [tentou, setTentou] = useState(false)
  const resultado = useMemo(() => interpretarGerador(entrada, 2000, tipoLista || null), [entrada, tipoLista])

  const { novas, jaExistem, reativadas } = useMemo(() => {
    const ativas = new Set(existentes.filter((u) => u.ativa).map((u) => u.nome.trim().toLowerCase()))
    const inativas = new Set(existentes.filter((u) => !u.ativa).map((u) => u.nome.trim().toLowerCase()))
    const novasNomes = resultado.nomes.filter((n) => !ativas.has(n.toLowerCase()))
    return {
      novas: novasNomes,
      jaExistem: resultado.nomes.length - novasNomes.length,
      reativadas: novasNomes.filter((n) => inativas.has(n.toLowerCase())).length,
    }
  }, [existentes, resultado.nomes])

  const faltaTipo = entrada.modo === 'LISTA' && !tipoLista
  const nadaNovo = resultado.nomes.length > 0 && novas.length === 0
  const servidor = errosDoServidorNoGerador(camposDoErro(criar.error))

  const enviar = (evento: FormEvent<HTMLFormElement>) => {
    evento.preventDefault()
    setTentou(true)
    if (!resultado.gerador || faltaTipo || nadaNovo || !resultado.tipo) {
      focarPrimeiroErro(form.current)
      return
    }
    criar.mutate(
      { nomes: novas, tipo: resultado.tipo },
      {
        onSuccess: () => {
          toast({ titulo: pluralizar(novas.length, 'unidade acrescentada', 'unidades acrescentadas') })
          aoAcrescentar()
        },
      },
    )
  }

  return (
    <div className={className}>
      <form
        ref={form}
        onSubmit={enviar}
        noValidate
        aria-labelledby={idTitulo}
        className="flex max-w-[44rem] flex-col gap-5"
      >
        <h3 id={idTitulo} className="text-base font-semibold text-foreground">
          Acrescentar unidades
        </h3>
        <CamposGerador
          valor={entrada}
          aoMudar={setEntrada}
          resultado={resultado}
          mostrarFaltando={tentou}
          errosServidor={servidor}
          tipoLista={{
            valor: tipoLista,
            aoMudar: setTipoLista,
            erro: tentou && faltaTipo ? 'Escolha o tipo das unidades.' : camposDoErro(criar.error).tipo,
          }}
        />
        {resultado.nomes.length > 0 && (
          <div className="text-base text-muted-foreground" aria-live="polite">
            <p>
              <strong className="font-semibold text-foreground">{pluralizar(novas.length, 'unidade nova', 'unidades novas')}</strong>
              {jaExistem > 0 && ` · ${pluralizar(jaExistem, 'já existe e fica como está', 'já existem e ficam como estão')}`}
              {reativadas > 0 && ` · ${pluralizar(reativadas, 'desativada volta a valer', 'desativadas voltam a valer')}`}
            </p>
            {novas.length > 0 && <p className="mt-1 text-sm [overflow-wrap:break-word]">{amostraNomes(novas)}</p>}
            {tentou && nadaNovo && <p className="mt-1 font-medium text-destructive">Todas essas unidades já existem.</p>}
          </div>
        )}
        <AvisoDeErro
          erro={criar.error}
          titulo="Não foi possível acrescentar"
          camposVisiveis={[...CAMPOS_SERVIDOR_GERADOR, 'tipo']}
        />
        <div className="flex flex-wrap items-center gap-3">
          <Button type="submit" variante="primario" icone={Plus} carregando={criar.isPending}>
            {novas.length > 0 ? `Acrescentar ${pluralizar(novas.length, 'unidade', 'unidades')}` : 'Acrescentar unidades'}
          </Button>
          <Button variante="discreto" onClick={aoFechar}>
            Cancelar
          </Button>
        </div>
      </form>
    </div>
  )
}
