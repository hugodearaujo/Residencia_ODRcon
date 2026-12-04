// Síndicos de um condomínio: quem tem acesso, vincular alguém já cadastrado, desvincular e
// atalho para cadastrar um síndico novo já com este condomínio escolhido.

import { Link2, Unlink, UserPlus, UsersRound } from 'lucide-react'
import { useMemo, useState, type FormEvent } from 'react'
import { Link } from 'react-router'
import { cn } from 'cn'
import { mensagemDeErro } from '@/api/http'
import { useDesvincularSindico, useSindicos, useVincularSindico } from '@/api/odrcon'
import type { SindicoLinha } from '@/api/tipos'
import {
  Button,
  ButtonLink,
  ConfirmDialog,
  EmptyState,
  ErrorState,
  Field,
  RelativeTime,
  Section,
  Select,
  SkeletonTexto,
  toast,
} from '@/components/ui'
import { formatarTelefone, pluralizar } from '@/lib/formato'
import { CLASSE_LINHA_LISTA, CLASSE_LISTA, EmailQuebravel, Junto } from './comum'

export function SindicosDoCondominio({
  condominioId,
  nomeCondominio,
  id,
  className,
}: {
  condominioId: string
  nomeCondominio: string
  id?: string
  className?: string
}) {
  const vinculados = useSindicos(condominioId)
  const [removendo, setRemovendo] = useState<SindicoLinha | null>(null)
  const desvincular = useDesvincularSindico()
  const lista = vinculados.data ?? []

  const confirmarDesvinculo = () => {
    if (!removendo) return
    desvincular.mutate(
      { condominioId, userId: removendo.userId },
      {
        onSuccess: () => {
          toast({ titulo: 'Síndico desvinculado', descricao: `${removendo.nome} não acessa mais ${nomeCondominio}.` })
          setRemovendo(null)
        },
        onError: (erro) => toast({ titulo: 'Não foi possível desvincular', descricao: mensagemDeErro(erro), tom: 'erro' }),
      },
    )
  }

  return (
    <Section
      id={id}
      titulo="Síndicos"
      descricao="Quem acompanha este condomínio no painel."
      acoes={
        <ButtonLink to={`/odrcon/sindicos/novo?condominioId=${condominioId}`} tamanho="sm" icone={UserPlus}>
          Cadastrar síndico para este condomínio
        </ButtonLink>
      }
      className={className}
    >
      {vinculados.isPending ? (
        <SkeletonTexto linhas={2} />
      ) : vinculados.isError ? (
        <ErrorState erro={vinculados.error} aoTentarDeNovo={() => void vinculados.refetch()} />
      ) : lista.length === 0 ? (
        <EmptyState
          compacto
          icone={UsersRound}
          titulo="Nenhum síndico com acesso"
          descricao="Cadastre o síndico ou vincule alguém que já tem conta no portal."
        />
      ) : (
        <ul className={CLASSE_LISTA}>
          {lista.map((s) => (
            <li
              key={s.userId}
              className={cn(
                'flex flex-col gap-3 py-3.5 sm:flex-row sm:items-center sm:justify-between sm:gap-6',
                CLASSE_LINHA_LISTA,
              )}
            >
              <div className="min-w-0">
                {/* No toque, alvo de 44 px de altura. */}
                <Link
                  to={`/odrcon/sindicos/${s.userId}`}
                  className="max-w-full font-semibold text-foreground decoration-primary/50 underline-offset-4 hover:underline pointer-coarse:inline-flex pointer-coarse:min-h-11 pointer-coarse:items-center"
                >
                  {s.nome}
                </Link>
                <p className="mt-0.5 text-sm text-muted-foreground">
                  <EmailQuebravel email={s.email} />
                  {s.telefone && (
                    <>
                      {' · '}
                      <Junto>{formatarTelefone(s.telefone)}</Junto>
                    </>
                  )}
                </p>
                <p className="mt-0.5 text-sm text-muted-foreground">
                  {s.ultimoAcesso ? (
                    <>
                      Último acesso <RelativeTime em={s.ultimoAcesso} />
                    </>
                  ) : (
                    <span className="font-medium text-pendente">Nunca acessou o painel</span>
                  )}
                  {s.pendentes > 0 && <> · {pluralizar(s.pendentes, 'caso esperando por ele', 'casos esperando por ele')}</>}
                </p>
              </div>
              <Button
                tamanho="sm"
                variante="discreto"
                icone={Unlink}
                onClick={() => setRemovendo(s)}
                className="self-start sm:self-center"
                aria-label={`Desvincular ${s.nome}`}
              >
                Desvincular
              </Button>
            </li>
          ))}
        </ul>
      )}

      <VincularExistente
        condominioId={condominioId}
        jaVinculados={lista.map((s) => s.userId)}
        // Depois da lista, um fio de ponta a ponta fecha as linhas e separa o "vincular".
        className={lista.length > 0 ? '-mx-(--card-spacing) border-t px-(--card-spacing) pt-5' : 'mt-5'}
      />

      <ConfirmDialog
        aberto={removendo !== null}
        aoMudar={(aberto) => !aberto && setRemovendo(null)}
        titulo="Desvincular síndico?"
        descricao={
          removendo
            ? `${removendo.nome} deixa de ver ${nomeCondominio} no painel. A conta e os outros condomínios dele continuam como estão.`
            : undefined
        }
        confirmar="Desvincular"
        perigo
        carregando={desvincular.isPending}
        aoConfirmar={confirmarDesvinculo}
      />
    </Section>
  )
}

function VincularExistente({
  condominioId,
  jaVinculados,
  className,
}: {
  condominioId: string
  jaVinculados: string[]
  className?: string
}) {
  const todos = useSindicos()
  const vincular = useVincularSindico()
  const [escolhido, setEscolhido] = useState('')
  const [erro, setErro] = useState<string | null>(null)

  const opcoes = useMemo(
    () =>
      (todos.data ?? [])
        .filter((s) => !jaVinculados.includes(s.userId))
        .sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR')),
    [todos.data, jaVinculados],
  )

  if (todos.isSuccess && opcoes.length === 0) return null

  const enviar = (evento: FormEvent) => {
    evento.preventDefault()
    if (!escolhido) {
      setErro('Escolha quem vai ser vinculado.')
      return
    }
    const pessoa = opcoes.find((s) => s.userId === escolhido)
    vincular.mutate(
      { condominioId, userId: escolhido },
      {
        onSuccess: () => {
          toast({ titulo: 'Síndico vinculado', descricao: pessoa ? `${pessoa.nome} agora acompanha este condomínio.` : undefined })
          setEscolhido('')
          setErro(null)
        },
        onError: (e) => setErro(mensagemDeErro(e)),
      },
    )
  }

  return (
    <form onSubmit={enviar} className={className} noValidate>
      <Field
        rotulo="Vincular alguém já cadastrado"
        ajuda="Quem for vinculado passa a ser o síndico principal; quem já está continua com acesso, como cossíndico."
        erro={erro ?? (todos.isError ? 'Não foi possível carregar a lista de síndicos.' : undefined)}
        className="max-w-[40rem]"
      >
        <div className="flex flex-col gap-2 sm:flex-row">
          <Select
            value={escolhido}
            onChange={(e) => {
              setEscolhido(e.target.value)
              setErro(null)
            }}
            disabled={todos.isPending}
            className="min-w-0 flex-1"
          >
            <option value="">{todos.isPending ? 'Carregando síndicos…' : 'Escolha um síndico'}</option>
            {opcoes.map((s) => (
              <option key={s.userId} value={s.userId}>
                {s.nome} · {s.email}
              </option>
            ))}
          </Select>
          <Button type="submit" icone={Link2} carregando={vincular.isPending}>
            Vincular
          </Button>
        </div>
      </Field>
    </form>
  )
}
