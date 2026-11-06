// O que está com o síndico: primeiro o que espera a resposta dele (mais antigo primeiro, como o
// servidor manda), depois o que aguarda o morador, depois os encerrados dos últimos 30 dias.
import { CircleCheck, Inbox, Smartphone } from 'lucide-react'
import type { ReactNode } from 'react'
import { Link } from 'react-router'
import { useComVoce } from '@/api/sindico'
import type { ItemComVoce } from '@/api/tipos'
import { EmptyState, ErrorState, PageHeader, Section, Skeleton, StatusBadge, TextLink } from '@/components/ui'
import { formatarData, pluralizar } from '@/lib/formato'
import { Idade, OrigemBadge } from '../componentes/marcas'
import { previaDescricao } from '../componentes/texto'
import { nomeUnidade, PlacaUnidade } from '../componentes/Unidades'
import { estadoVolta } from '../componentes/voltar'
import { useCondominioAtual } from '../condominio'

export default function ComVoce() {
  const { cid } = useCondominioAtual()
  const consulta = useComVoce(cid)
  const itens = consulta.data ?? []
  const suaVez = itens.filter((i) => i.vezDe === 'SINDICO')
  const doMorador = itens.filter((i) => i.vezDe === 'MORADOR')
  const encerrados = itens.filter((i) => i.vezDe === null)

  return (
    <>
      <PageHeader
        titulo="Com você"
        descricao="Diálogos que os moradores abriram com você ou levaram a você depois de um diálogo sem acordo. Aqui você acompanha; para responder, use a SophIA no WhatsApp."
      />

      {consulta.isPending ? (
        <Carregando />
      ) : consulta.isError ? (
        <ErrorState erro={consulta.error} aoTentarDeNovo={() => void consulta.refetch()} />
      ) : itens.length === 0 ? (
        <EmptyState
          icone={Inbox}
          titulo="Nada esperando por você"
          descricao="Quando um morador abrir um diálogo com você, ou levar a você um diálogo que terminou sem acordo, ele aparece aqui, com o que foi pedido e há quanto tempo espera."
        />
      ) : (
        <div className="flex max-w-5xl flex-col gap-10">
          <Section
            titulo="Esperando sua resposta"
            descricao={
              suaVez.length > 0
                ? `${pluralizar(suaVez.length, 'caso', 'casos')}, do mais antigo para o mais recente.`
                : undefined
            }
          >
            {suaVez.length > 0 ? (
              <ListaCasos itens={suaVez} cid={cid} idade={(i) => <Idade desde={i.atualizadoEm} prefixo="esperando" />} />
            ) : (
              <p className="flex items-center gap-2 text-base text-tinta-2">
                <CircleCheck className="size-5 shrink-0 text-acordo" aria-hidden />
                Nada esperando sua resposta agora.
              </p>
            )}
            {suaVez.length > 0 && (
              <p className="mt-3 flex gap-2 text-sm text-tinta-2">
                <Smartphone className="mt-0.5 size-4 shrink-0" aria-hidden />
                Responda pela SophIA, no WhatsApp: ela reescreve sua mensagem e você confirma antes do envio.
              </p>
            )}
          </Section>

          {doMorador.length > 0 && (
            <Section
              titulo="Aguardando o morador"
              descricao="Você já respondeu; agora é a vez de quem abriu o diálogo."
            >
              <ListaCasos
                itens={doMorador}
                cid={cid}
                idade={(i) => <Idade desde={i.atualizadoEm} prefixo="aguardando" alertaDias={Infinity} />}
              />
            </Section>
          )}

          {encerrados.length > 0 && (
            <Section titulo="Encerrados nos últimos 30 dias">
              <ListaCasos
                itens={encerrados}
                cid={cid}
                idade={(i) => <Idade desde={i.atualizadoEm} prefixo="encerrado" alertaDias={Infinity} />}
              />
            </Section>
          )}
        </div>
      )}
    </>
  )
}

function ListaCasos({
  itens,
  cid,
  idade,
}: {
  itens: ItemComVoce[]
  cid: string
  idade: (item: ItemComVoce) => ReactNode
}) {
  const volta = estadoVolta(`/sindico/${cid}/com-voce`, 'Com você')
  return (
    <ul className="divide-y divide-fio rounded-md border border-fio bg-superficie">
      {itens.map((item) => (
        <li
          key={item.id}
          className="relative grid gap-x-4 gap-y-2 px-4 py-4 transition-colors duration-150 hover:bg-chao sm:px-5 md:grid-cols-[auto_minmax(0,1fr)_auto]"
        >
          <div className="hidden pt-0.5 md:block">
            <PlacaUnidade nome={item.unidadeRequerente} tamanho="lg" />
          </div>
          <div className="min-w-0">
            <p className="flex flex-wrap items-center gap-x-2.5 gap-y-1.5">
              <PlacaUnidade nome={item.unidadeRequerente} className="md:hidden" />
              <Link
                to={`/sindico/${cid}/dialogos/${item.id}`}
                state={volta}
                aria-label={`${item.nomeRequerente}, ${nomeUnidade(item.unidadeRequerente)}: abrir o diálogo`}
                className="text-lg font-semibold text-tinta decoration-marca/50 underline-offset-4 after:absolute after:inset-0 after:content-[''] hover:underline focus-visible:outline-none focus-visible:after:outline-2 focus-visible:after:outline-offset-[-2px] focus-visible:after:outline-anel"
              >
                {item.nomeRequerente}
              </Link>
              <OrigemBadge origem={item.origem} />
              <StatusBadge estado={item.estado} />
            </p>
            <p className="mt-1.5 line-clamp-3 max-w-[62ch] text-base text-tinta">{previaDescricao(item.descricao)}</p>
            <p className="mt-1.5 text-sm text-tinta-2">
              Aberto em {formatarData(item.abertoEm)}
              {item.origem === 'LEVADO' && item.casoOrigemId && (
                <>
                  {' · levado a você depois de '}
                  <TextLink to={`/sindico/${cid}/dialogos/${item.casoOrigemId}`} state={volta} className="relative z-10">
                    um diálogo sem acordo
                  </TextLink>
                </>
              )}
            </p>
          </div>
          <div className="text-sm md:pt-1 md:text-right">{idade(item)}</div>
        </li>
      ))}
    </ul>
  )
}

function Carregando() {
  return (
    <div role="status" className="flex max-w-5xl flex-col gap-4">
      <span className="sr-only">Carregando o que está com você…</span>
      <Skeleton className="h-6 w-56" />
      <div className="divide-y divide-fio rounded-md border border-fio bg-superficie">
        {[0, 1, 2].map((i) => (
          <div key={i} className="flex gap-4 px-5 py-4">
            <Skeleton className="h-9 w-14" />
            <div className="flex flex-1 flex-col gap-2">
              <Skeleton className="h-5 w-64 max-w-full" />
              <Skeleton className="h-4 w-full" />
              <Skeleton className="h-4 w-2/3" />
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
