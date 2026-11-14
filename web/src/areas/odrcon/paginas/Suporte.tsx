import { CircleCheck, FilterX, LifeBuoy } from 'lucide-react'
import { useId, useMemo } from 'react'
import { useChamadosOdrcon, useCondominios } from '@/api/odrcon'
import type { ChamadoLinha, StatusChamado } from '@/api/tipos'
import { Button, EmptyState, ErrorState, PageHeader, Select, SkeletonTexto } from '@/components/ui'
import { cx } from '@/lib/cx'
import { formatarNumero, pluralizar } from '@/lib/formato'
import { useFiltrosUrl } from '@/lib/url'
import { CLASSE_SELETOR_FILTRO, Filtro } from '../componentes/comum'
import { ListaChamados } from '../componentes/ListaChamados'

type Situacao = 'pendentes' | StatusChamado | 'todos'

/** Situações do filtro e os status que cada uma pede à API (sem status: todos). */
const SITUACOES: { valor: Situacao; rotulo: string; status?: StatusChamado[] }[] = [
  { valor: 'pendentes', rotulo: 'Pendentes', status: ['aberto', 'em_atendimento'] },
  { valor: 'aberto', rotulo: 'Abertos', status: ['aberto'] },
  { valor: 'em_atendimento', rotulo: 'Em atendimento', status: ['em_atendimento'] },
  { valor: 'resolvido', rotulo: 'Resolvidos', status: ['resolvido'] },
  { valor: 'todos', rotulo: 'Todos' },
]

const statusDa = (situacao: Situacao) => SITUACOES.find((s) => s.valor === situacao)?.status

/** Só para as contagens do seletor; a lista mostrada já vem filtrada do servidor. */
function naSituacao(c: ChamadoLinha, situacao: Situacao): boolean {
  const status = statusDa(situacao)
  return !status || status.includes(c.status)
}

export default function Suporte() {
  const [filtros, mudar] = useFiltrosUrl({ situacao: 'pendentes', condominio: '' })
  const situacao = (SITUACOES.some((s) => s.valor === filtros.situacao) ? filtros.situacao : 'pendentes') as Situacao
  // Todos os chamados (a mesma consulta do contador do menu) dão o resumo e as contagens;
  // a lista vem do servidor já filtrada pela situação e pelo condomínio.
  const geral = useChamadosOdrcon()
  const consulta = useChamadosOdrcon({ status: statusDa(situacao), condominioId: filtros.condominio || undefined })
  const condominios = useCondominios()
  const idSituacao = useId()
  const idCondominio = useId()
  const todos = geral.data
  const lista = consulta.data ?? []

  const doCondominio = useMemo(
    () => (todos ?? []).filter((c) => !filtros.condominio || c.condominio.id === filtros.condominio),
    [todos, filtros.condominio],
  )

  const opcoesCondominio = useMemo(() => {
    const contagem = new Map<string, { nome: string; n: number }>()
    for (const c of todos ?? []) {
      const atual = contagem.get(c.condominio.id)
      contagem.set(c.condominio.id, { nome: c.condominio.nome, n: (atual?.n ?? 0) + 1 })
    }
    if (filtros.condominio && !contagem.has(filtros.condominio)) {
      const nome = condominios.data?.find((c) => c.id === filtros.condominio)?.nome
      if (nome) contagem.set(filtros.condominio, { nome, n: 0 })
    }
    return [...contagem].sort((a, b) => a[1].nome.localeCompare(b[1].nome, 'pt-BR'))
  }, [todos, condominios.data, filtros.condominio])

  const vazia = !consulta.isPending && lista.length === 0
  const semPendentes = situacao === 'pendentes' && doCondominio.length > 0
  const naoLidos = (todos ?? []).filter((c) => c.naoLido).length
  const atrasados = (todos ?? []).filter((c) => c.status !== 'resolvido' && (c.semRespostaHaHoras ?? 0) >= 48).length
  const pendentes = (todos ?? []).filter((c) => c.status !== 'resolvido').length

  return (
    <>
      <PageHeader
        titulo="Suporte"
        descricao="Chamados que os síndicos abrem pelo painel. Os não lidos vêm primeiro."
      >
        {todos ? (
          <p className="text-base text-muted-foreground">
            <Resumo valor={naoLidos} texto={naoLidos === 1 ? 'não lido' : 'não lidos'} destaque={naoLidos > 0} />
            {' · '}
            <Resumo valor={atrasados} texto="sem resposta há mais de 48 h" destaque={atrasados > 0} />
            {' · '}
            <Resumo valor={pendentes} texto={pendentes === 1 ? 'pendente' : 'pendentes'} />
          </p>
        ) : (
          // O resumo ainda carregando ocupa o lugar dele, com o mesmo texto (as mesmas quebras de
          // linha): os filtros não descem quando ele chega.
          <p aria-hidden className="text-base">
            <span className="animate-pulse rounded-md box-decoration-clone bg-accent text-transparent">
              0 não lidos · 0 sem resposta há mais de 48 h · 0 pendentes
            </span>
          </p>
        )}
      </PageHeader>

      {consulta.isError ? (
        <ErrorState erro={consulta.error} aoTentarDeNovo={() => void consulta.refetch()} />
      ) : todos && todos.length === 0 ? (
        <EmptyState
          icone={LifeBuoy}
          titulo="Nenhum chamado ainda"
          descricao="Quando um síndico abrir um chamado pelo painel, ele aparece aqui. O WhatsApp da ODRCon continua valendo para quem preferir."
        />
      ) : (
        <>
          {/* Os dois filtros lado a lado; no celular, um embaixo do outro, com os seletores alinhados.
              Sem lugar ao lado do rótulo (letra grande), o seletor desce para baixo dele. */}
          <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center sm:gap-x-6">
            <Filtro rotulo="Situação" id={idSituacao} classeRotulo="w-28 sm:w-auto">
              <Select
                id={idSituacao}
                value={situacao}
                onChange={(e) => mudar({ situacao: e.target.value })}
                className={cx(CLASSE_SELETOR_FILTRO, 'sm:w-56 sm:flex-none')}
              >
                {SITUACOES.map((s) => (
                  <option key={s.valor} value={s.valor}>
                    {todos ? `${s.rotulo} (${formatarNumero(doCondominio.filter((c) => naSituacao(c, s.valor)).length)})` : s.rotulo}
                  </option>
                ))}
              </Select>
            </Filtro>
            <Filtro rotulo="Condomínio" id={idCondominio} classeRotulo="w-28 sm:w-auto">
              <Select
                id={idCondominio}
                value={filtros.condominio}
                onChange={(e) => mudar({ condominio: e.target.value })}
                className={cx(CLASSE_SELETOR_FILTRO, 'sm:w-72 sm:flex-none')}
              >
                <option value="">Todos</option>
                {opcoesCondominio.map(([id, { nome, n }]) => (
                  <option key={id} value={id}>
                    {nome} ({formatarNumero(n)})
                  </option>
                ))}
              </Select>
            </Filtro>
          </div>

          {/* A contagem fica sempre montada (vazia enquanto carrega): um filtro que zera a lista também
              é anunciado. Sem chamados, o aviso grande diz o mesmo, e ela fica só para leitores de tela. */}
          <p role="status" className={cx('mb-2 text-sm text-muted-foreground', vazia && 'sr-only')}>
            {consulta.isPending ? '' : vazia ? (semPendentes ? 'Nenhum chamado pendente' : 'Nenhum chamado com esses filtros') : pluralizar(lista.length, 'chamado', 'chamados')}
          </p>
          {consulta.isPending ? (
            <div className="rounded-lg border bg-card p-4">
              <SkeletonTexto linhas={5} rotulo="Carregando chamados…" />
            </div>
          ) : vazia ? (
            semPendentes ? (
              <EmptyState
                icone={CircleCheck}
                titulo="Nenhum chamado pendente"
                descricao="Tudo respondido por aqui. Os resolvidos continuam guardados."
                acao={<Button onClick={() => mudar({ situacao: 'resolvido' })}>Ver resolvidos</Button>}
              />
            ) : (
              <EmptyState
                icone={FilterX}
                titulo="Nenhum chamado com esses filtros"
                descricao="Mude a situação ou o condomínio para ver outros chamados."
                acao={<Button onClick={() => mudar({ situacao: 'todos', condominio: '' })}>Mostrar todos</Button>}
              />
            )
          ) : (
            <ListaChamados chamados={lista} className={cx(consulta.isPlaceholderData && 'opacity-60')} />
          )}
        </>
      )}
    </>
  )
}

function Resumo({ valor, texto, destaque }: { valor: number; texto: string; destaque?: boolean }) {
  return (
    <span className={destaque ? 'font-semibold text-foreground' : undefined}>
      {formatarNumero(valor)} {texto}
    </span>
  )
}
