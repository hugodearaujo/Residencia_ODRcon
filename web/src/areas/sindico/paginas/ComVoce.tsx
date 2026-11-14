// O que está com o síndico: primeiro o que espera a resposta dele (mais antigo primeiro, como o
// servidor manda), depois o que aguarda o morador, depois os encerrados dos últimos 30 dias.
import { CircleCheck, Inbox, Smartphone } from 'lucide-react'
import type { ReactNode } from 'react'
import { useComVoce } from '@/api/sindico'
import type { ItemComVoce } from '@/api/tipos'
import { Card, CardContent, CardHeader } from '@/components/shadcn/card'
import { EmptyState, ErrorState, PageHeader, Section, Skeleton, StatusBadge, TextLink, useAgora } from '@/components/ui'
import { formatarData, formatarRelativo, pluralizar } from '@/lib/formato'
import { ROTULO_ESTADO, rotuloOrigem } from '@/lib/rotulos'
import { CLASSE_LINHA_COM_SETA, Idade, OrigemBadge, SetaDaLinha } from '../componentes/marcas'
import { ComVoceEmOutros, useTemComVoceEmOutros } from '../componentes/outrosCondominios'
import { previaDescricao } from '../componentes/texto'
import { nomeUnidade, PlacaUnidade } from '../componentes/Unidades'
import { estadoVolta } from '../componentes/voltar'
import { useCondominioAtual } from '../condominio'

export default function ComVoce() {
  const { cid } = useCondominioAtual()
  const consulta = useComVoce(cid)
  const temOutros = useTemComVoceEmOutros(cid)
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
        // Vazio aqui não é "tudo certo" se há caso parado em outro condomínio da conta.
        <EmptyState
          icone={Inbox}
          titulo={temOutros ? 'Nada esperando por você neste condomínio' : 'Nada esperando por você'}
          descricao="Quando um morador abrir um diálogo com você, ou levar a você um diálogo que terminou sem acordo, ele aparece aqui, com o que foi pedido e há quanto tempo espera."
          acao={temOutros && <ComVoceEmOutros cid={cid} centralizar />}
        />
      ) : (
        <div className="flex flex-col gap-4 md:gap-6">
          <Section
            titulo="Esperando sua resposta"
            descricao={
              suaVez.length > 0
                ? `${pluralizar(suaVez.length, 'caso', 'casos')}, do mais antigo para o mais recente.`
                : undefined
            }
          >
            {suaVez.length > 0 ? (
              <ListaCasos
                itens={suaVez}
                cid={cid}
                idade={(i) => <Idade desde={i.atualizadoEm} prefixo="esperando" />}
                idadeFalada={(i, agora) => `esperando ${formatarRelativo(i.atualizadoEm, agora)}`}
              />
            ) : (
              <div className="flex flex-col gap-2">
                <p className="flex items-center gap-2 text-base text-muted-foreground">
                  <CircleCheck className="size-5 shrink-0 text-acordo" aria-hidden />
                  {temOutros ? 'Nada esperando sua resposta neste condomínio.' : 'Nada esperando sua resposta agora.'}
                </p>
                <ComVoceEmOutros cid={cid} />
              </div>
            )}
            {suaVez.length > 0 && (
              <p className="mt-4 flex gap-2 text-sm text-muted-foreground">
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
                idadeFalada={(i, agora) => `aguardando o morador ${formatarRelativo(i.atualizadoEm, agora)}`}
              />
            </Section>
          )}

          {encerrados.length > 0 && (
            <Section titulo="Encerrados nos últimos 30 dias">
              <ListaCasos
                itens={encerrados}
                cid={cid}
                idade={(i) => <Idade desde={i.atualizadoEm} prefixo="encerrado" alertaDias={Infinity} />}
                idadeFalada={(i, agora) => `encerrado ${formatarRelativo(i.atualizadoEm, agora)}`}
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
  idadeFalada,
}: {
  itens: ItemComVoce[]
  cid: string
  idade: (item: ItemComVoce) => ReactNode
  /** Há quanto tempo, para o nome do link ("esperando há 10 dias"). */
  idadeFalada: (item: ItemComVoce, agora: number) => string
}) {
  const agora = useAgora()
  const volta = estadoVolta(`/sindico/${cid}/com-voce`, 'Com você')
  // De ponta a ponta no cartão, como as linhas de uma tabela, e 8 px mais perto do título (a folga
  // da primeira linha já separa os dois). A partir de 768 px as placas formam uma coluna só
  // (subgrade): os nomes começam todos no mesmo ponto, e a espera fica à direita. A linha inteira
  // abre o diálogo (o link do nome se estica sobre ela); a seta no fim mostra isso, também no toque.
  return (
    <div className="@container">
      <ul className="-mx-(--card-spacing) -my-2 divide-y md:grid md:grid-cols-[auto_minmax(0,1fr)_auto] md:gap-x-4">
        {itens.map((item) => (
          <li
            key={item.id}
            className={`group/linha relative grid gap-y-2 py-4 transition-colors duration-150 hover:bg-muted/50 active:bg-muted md:col-span-3 md:grid-cols-subgrid ${CLASSE_LINHA_COM_SETA}`}
          >
            <div className="hidden pt-0.5 md:block">
              <PlacaUnidade nome={item.unidadeRequerente} tamanho="lg" />
            </div>
            <div className="min-w-0">
              <p className="flex flex-wrap items-center gap-x-2.5 gap-y-1.5">
                <PlacaUnidade nome={item.unidadeRequerente} className="md:hidden" />
                <TextLink
                  variante="linha"
                  to={`/sindico/${cid}/dialogos/${item.id}`}
                  state={volta}
                  aria-label={`${item.nomeRequerente}, ${nomeUnidade(item.unidadeRequerente)}, ${rotuloOrigem(item.origem)}, ${ROTULO_ESTADO[item.estado]}, ${idadeFalada(item, agora)}`}
                  className="text-lg"
                >
                  {item.nomeRequerente}
                </TextLink>
                <OrigemBadge origem={item.origem} />
                <StatusBadge estado={item.estado} />
              </p>
              <p className="mt-1.5 line-clamp-3 max-w-[62ch] text-base text-foreground">{previaDescricao(item.descricao)}</p>
              <p className="mt-1.5 text-sm text-muted-foreground">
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
            <SetaDaLinha />
          </li>
        ))}
      </ul>
    </div>
  )
}

/** Esqueleto com a forma do primeiro cartão: título, descrição e três casos. */
function Carregando() {
  return (
    <div role="status">
      <span className="sr-only">Carregando o que está com você…</span>
      <Card aria-hidden>
        <CardHeader>
          <Skeleton className="h-6 w-56" />
          <Skeleton className="h-4 w-72" />
        </CardHeader>
        <CardContent className="block">
          <div className="-mx-(--card-spacing) -my-2 divide-y">
            {[0, 1, 2].map((i) => (
              <div key={i} className="flex gap-4 px-(--card-spacing) py-4">
                <Skeleton className="hidden h-9 w-14 md:block" />
                <div className="flex flex-1 flex-col gap-2">
                  <Skeleton className="h-5 w-64" />
                  <Skeleton className="h-4 w-full" />
                  <Skeleton className="h-4 w-2/3" />
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
