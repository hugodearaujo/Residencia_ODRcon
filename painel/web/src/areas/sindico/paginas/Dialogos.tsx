// Diálogos do condomínio: filtros na URL (?estado=A,B&tipo=&mes=&unidade=&pagina=), lista paginada no servidor.
import { ChevronDown, MessagesSquare, SearchX, X } from 'lucide-react'
import { useEffect, useId, useMemo } from 'react'
import { useLocation } from 'react-router'
import { cn } from 'cn'
import { useDialogos, useUnidades } from '@/api/sindico'
import type { Estado, TipoDialogo } from '@/api/tipos'
import {
  Button,
  Checkbox,
  CLASSE_CONTROLE,
  EmptyState,
  ErrorState,
  Field,
  ICONE_ESTADO,
  PageHeader,
  Pagination,
  Popover,
  PopoverContent,
  PopoverTrigger,
  Select,
  Table,
  TEXTO_TOM,
  useCampo,
} from '@/components/ui'
import { cx } from '@/lib/cx'
import { useFiltrosUrl } from '@/lib/url'
import { deslocarMes, formatarMesExtenso, mesAtual, pluralizar } from '@/lib/formato'
import {
  DESCRICAO_ESTADO,
  ESTADOS,
  ESTADOS_ABERTOS,
  ESTADOS_ENCERRADOS,
  ROTULO_ESTADO,
  ROTULO_TIPO_DIALOGO,
  TOM_ESTADO,
} from '@/lib/rotulos'
import { colunasDialogos, rotuloLinkDialogo } from '../componentes/colunasDialogos'
import { estadoVolta, lembrarBusca } from '../componentes/voltar'
import { useCondominioAtual } from '../condominio'

const TAMANHO = 20
const MES_VALIDO = /^\d{4}-(0[1-9]|1[0-2])$/

const PADROES = { estado: '', tipo: '', mes: '', unidade: '', pagina: '1' }

interface Filtros {
  estados: Estado[]
  tipo?: TipoDialogo
  mes?: string
  unidade?: string
  pagina: number
}

function lerFiltros(bruto: typeof PADROES): Filtros {
  const pedidos = bruto.estado.split(',').map((e) => e.trim())
  const { tipo, mes } = bruto
  const unidade = bruto.unidade.trim()
  const pagina = Number(bruto.pagina)
  return {
    estados: ESTADOS.filter((e) => pedidos.includes(e)),
    tipo: tipo === 'VIZINHO' || tipo === 'SINDICO' ? tipo : undefined,
    mes: mes && MES_VALIDO.test(mes) ? mes : undefined,
    unidade: unidade || undefined,
    pagina: Number.isInteger(pagina) && pagina > 1 ? pagina : 1,
  }
}

function temFiltro(f: Filtros): boolean {
  return f.estados.length > 0 || Boolean(f.tipo || f.mes || f.unidade)
}

function mesmoConjunto(a: Estado[], b: Estado[]): boolean {
  return a.length === b.length && a.every((e) => b.includes(e))
}

function resumoSituacoes(estados: Estado[]): string {
  if (estados.length === 0 || estados.length === ESTADOS.length) return 'Todas as situações'
  if (mesmoConjunto(estados, ESTADOS_ABERTOS)) return 'Em andamento'
  if (mesmoConjunto(estados, ESTADOS_ENCERRADOS)) return 'Encerrados'
  if (estados.length === 1) return ROTULO_ESTADO[estados[0]]
  return `${estados.length} situações`
}

/** "entre vizinhos, envolvendo a unidade 304, abertos ou encerrados em outubro de 2026, na situação Acordo" */
function descreverFiltros(f: Filtros): string {
  const partes: string[] = []
  if (f.tipo) partes.push(f.tipo === 'SINDICO' ? 'com o síndico' : 'entre vizinhos')
  if (f.unidade) partes.push(`envolvendo a unidade ${f.unidade}`)
  if (f.mes) partes.push(`abertos ou encerrados em ${formatarMesExtenso(f.mes)}`)
  if (f.estados.length > 0 && f.estados.length < ESTADOS.length) {
    if (mesmoConjunto(f.estados, ESTADOS_ABERTOS)) partes.push('ainda em andamento')
    else if (mesmoConjunto(f.estados, ESTADOS_ENCERRADOS)) partes.push('já encerrados')
    else if (f.estados.length === 1) partes.push(`na situação ${ROTULO_ESTADO[f.estados[0]]}`)
    else partes.push(`nas situações ${f.estados.map((e) => ROTULO_ESTADO[e]).join(', ')}`)
  }
  return partes.join(', ')
}

export default function Dialogos() {
  const { cid } = useCondominioAtual()
  const [bruto, mudar, limpar] = useFiltrosUrl(PADROES)
  const filtros = useMemo(() => lerFiltros(bruto), [bruto])
  const { search } = useLocation()

  useEffect(() => {
    lembrarBusca(`dialogos:${cid}`, search)
  }, [cid, search])
  // O "voltar" do diálogo volta para esta lista com os mesmos filtros, mesmo depois de recarregar.
  const volta = estadoVolta(`/sindico/${cid}/dialogos${search}`, 'Diálogos')

  const consulta = useDialogos(cid, {
    estado: filtros.estados.length ? filtros.estados : undefined,
    tipo: filtros.tipo,
    mes: filtros.mes,
    unidade: filtros.unidade,
    pagina: filtros.pagina,
    tamanho: TAMANHO,
  })
  const unidades = useUnidades(cid)
  const colunas = useMemo(() => colunasDialogos(), [])
  const idRotuloSituacao = useId()

  const pagina = consulta.data
  const filtrando = temFiltro(filtros)
  const atualizando = consulta.isPlaceholderData && consulta.isFetching

  const opcoesMes = useMemo(() => {
    const atual = mesAtual()
    const meses = Array.from({ length: 12 }, (_, i) => deslocarMes(atual, -i))
    if (filtros.mes && !meses.includes(filtros.mes)) meses.push(filtros.mes)
    return meses
  }, [filtros.mes])

  const opcoesUnidade = useMemo(() => {
    const nomes = (unidades.data ?? []).map((u) => u.nome)
    const pedida = filtros.unidade
    if (pedida && !nomes.some((n) => n.toLowerCase() === pedida.toLowerCase())) nomes.push(pedida)
    return nomes.sort((a, b) => a.localeCompare(b, 'pt-BR', { numeric: true }))
  }, [unidades.data, filtros.unidade])

  return (
    <>
      <PageHeader
        titulo="Diálogos"
        descricao="Todas as mediações do condomínio. A conversa entre vizinhos é privada: aqui aparecem as unidades, as datas, a situação e o termo de aceite; o termo de acordo, quando há acordo."
      />

      {/* Colunas só com lugar para "Todos os meses" (medido em rem): um filtro por linha com letra
          grande ou em 320 px, dois no celular e no tablet estreito, quatro a partir de 768 px. */}
      <div
        role="search"
        aria-label="Filtrar diálogos"
        className="mb-5 grid grid-cols-1 items-end gap-x-3 gap-y-4 min-[23rem]:grid-cols-2 md:grid-cols-4 lg:flex lg:flex-wrap"
      >
        <Field rotulo={<span id={idRotuloSituacao}>Situação</span>} className="col-span-full md:col-span-1 lg:w-60">
          <SeletorSituacao
            idRotulo={idRotuloSituacao}
            valor={filtros.estados}
            aoMudar={(v) => mudar({ estado: v.join(',') })}
          />
        </Field>
        <Field rotulo="Tipo" className="lg:w-48">
          <Select value={filtros.tipo ?? ''} onChange={(e) => mudar({ tipo: e.target.value })}>
            <option value="">Todos</option>
            <option value="VIZINHO">{ROTULO_TIPO_DIALOGO.VIZINHO}</option>
            <option value="SINDICO">{ROTULO_TIPO_DIALOGO.SINDICO}</option>
          </Select>
        </Field>
        <Field rotulo="Mês" className="lg:w-52">
          <Select value={filtros.mes ?? ''} onChange={(e) => mudar({ mes: e.target.value })}>
            <option value="">Todos os meses</option>
            {opcoesMes.map((m) => (
              <option key={m} value={m}>
                {formatarMesExtenso(m)}
              </option>
            ))}
          </Select>
        </Field>
        <Field rotulo="Unidade" className="lg:w-40">
          <Select value={filtros.unidade ?? ''} onChange={(e) => mudar({ unidade: e.target.value })}>
            <option value="">Todas</option>
            {opcoesUnidade.map((n) => (
              <option key={n} value={n}>
                {n}
              </option>
            ))}
          </Select>
        </Field>
        {filtrando && (
          <Button variante="discreto" icone={X} onClick={limpar} className="justify-self-start md:col-span-4">
            Limpar filtros
          </Button>
        )}
      </div>

      {consulta.isError && !pagina ? (
        <ErrorState erro={consulta.error} aoTentarDeNovo={() => void consulta.refetch()} />
      ) : (
        <>
          <p aria-live="polite" className="mb-3 min-h-5 text-sm text-muted-foreground">
            {pagina &&
              pagina.total > 0 &&
              (filtrando
                ? `${pluralizar(pagina.total, 'diálogo', 'diálogos')} ${descreverFiltros(filtros)}.`
                : `${pluralizar(pagina.total, 'diálogo', 'diálogos')}, do mais recente para o mais antigo.`)}
          </p>
          <div
            aria-busy={atualizando || undefined}
            className={cx('transition-opacity duration-150', atualizando && 'opacity-60')}
          >
            <Table
              colunas={colunas}
              linhas={pagina?.itens ?? []}
              chave={(d) => d.id}
              legenda="Diálogos do condomínio, do mais recente para o mais antigo"
              larguraMinima={46}
              linkLinha={(d) => `/sindico/${cid}/dialogos/${d.id}`}
              estadoLink={() => volta}
              rotuloLink={rotuloLinkDialogo}
              destacar={(d) => d.novo}
              carregando={consulta.isPending}
              vazio={
                filtrando ? (
                  <EmptyState
                    icone={SearchX}
                    titulo="Nenhum diálogo com estes filtros"
                    descricao={`Não há diálogos ${descreverFiltros(filtros)}. Tire um dos filtros para ver mais.`}
                    acao={
                      <Button icone={X} onClick={limpar}>
                        Limpar filtros
                      </Button>
                    }
                  />
                ) : (
                  <EmptyState
                    icone={MessagesSquare}
                    titulo="Nenhum diálogo ainda"
                    descricao="Quando um morador abrir um diálogo com a SophIA pelo WhatsApp, ele aparece aqui com as unidades, a situação e o termo de aceite."
                  />
                )
              }
            />
          </div>
          {pagina && (
            <Pagination
              pagina={filtros.pagina}
              tamanho={pagina.tamanho || TAMANHO}
              total={pagina.total}
              aoMudar={(p) => {
                mudar({ pagina: String(p) })
                window.scrollTo({ top: 0 })
              }}
            />
          )}
          {consulta.isError && pagina && (
            <ErrorState className="mt-4" erro={consulta.error} aoTentarDeNovo={() => void consulta.refetch()} />
          )}
        </>
      )}
    </>
  )
}

// ───────────── Situação (escolha múltipla) ─────────────

/**
 * Botão que abre a escolha das situações. O nome acessível junta o rótulo do campo e a escolha
 * atual ("Situação Todas as situações"): o <label for> sozinho trocaria o texto do botão.
 */
function SeletorSituacao({
  idRotulo,
  valor,
  aoMudar,
}: {
  idRotulo: string
  valor: Estado[]
  aoMudar: (estados: Estado[]) => void
}) {
  const campo = useCampo()
  const idResumo = useId()
  const idLegenda = useId()
  const alternar = (estado: Estado, marcado: boolean) => {
    const proximo = marcado ? [...valor, estado] : valor.filter((e) => e !== estado)
    aoMudar(ESTADOS.filter((e) => proximo.includes(e)))
  }
  return (
    <Popover>
      <PopoverTrigger asChild>
        <button
          type="button"
          id={campo?.id}
          aria-labelledby={`${idRotulo} ${idResumo}`}
          className={cn(CLASSE_CONTROLE, 'relative flex cursor-pointer items-center pr-8 text-left')}
        >
          <span id={idResumo} className="min-w-0 text-pretty">
            {resumoSituacoes(valor)}
          </span>
          <ChevronDown
            className="pointer-events-none absolute top-1/2 right-2.5 size-4 -translate-y-1/2 text-muted-foreground"
            aria-hidden
          />
        </button>
      </PopoverTrigger>
      <PopoverContent aria-labelledby={idLegenda} className="w-[22rem] p-2">
        <fieldset>
          <legend id={idLegenda} className="px-2 pt-1 pb-1 text-sm text-muted-foreground">
            Mostrar diálogos na situação
          </legend>
          {ESTADOS.map((estado) => {
            const Icone = ICONE_ESTADO[estado]
            return (
              <Checkbox
                key={estado}
                checked={valor.includes(estado)}
                onChange={(e) => alternar(estado, e.target.checked)}
                className="rounded-sm px-2 hover:bg-accent"
                rotulo={
                  <span className="inline-flex items-center gap-2 font-medium">
                    <Icone className={cx('size-4 shrink-0', TEXTO_TOM[TOM_ESTADO[estado]])} aria-hidden />
                    {ROTULO_ESTADO[estado]}
                  </span>
                }
                descricao={DESCRICAO_ESTADO[estado]}
              />
            )
          })}
        </fieldset>
        <div className="mt-1 flex flex-wrap gap-1 border-t border-border pt-2">
          <Button tamanho="sm" variante="discreto" onClick={() => aoMudar(ESTADOS_ABERTOS)}>
            Só em andamento
          </Button>
          <Button tamanho="sm" variante="discreto" onClick={() => aoMudar(ESTADOS_ENCERRADOS)}>
            Só encerrados
          </Button>
          <Button tamanho="sm" variante="discreto" onClick={() => aoMudar([])} disabled={valor.length === 0}>
            Todas
          </Button>
        </div>
      </PopoverContent>
    </Popover>
  )
}
