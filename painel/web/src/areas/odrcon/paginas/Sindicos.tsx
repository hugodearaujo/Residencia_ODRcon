import { FilterX, UserPlus, UsersRound } from 'lucide-react'
import { useId, useMemo } from 'react'
import { useSindicos } from '@/api/odrcon'
import type { SindicoLinha } from '@/api/tipos'
import {
  Button,
  ButtonLink,
  EmptyState,
  ErrorState,
  PageHeader,
  RelativeTime,
  Select,
  Table,
  type Coluna,
  type Ordenacao,
} from '@/components/ui'
import { cx } from '@/lib/cx'
import { formatarNumero, formatarTelefone, pluralizar } from '@/lib/formato'
import { useFiltrosUrl } from '@/lib/url'
import {
  CLASSE_SELETOR_FILTRO,
  Cabecalho,
  CampoBusca,
  Contagem,
  EmailQuebravel,
  Filtro,
  Junto,
  NomeCondominio,
  ValorComDetalhe,
  instante,
  normalizar,
} from '../componentes/comum'
import { alternarOrdem, escreverOrdem, lerOrdem, ordenar, type ChaveOrdem } from '../componentes/ordenacao'
import { SeletorOrdem } from '../componentes/SeletorOrdem'

const ORDEM_PADRAO: Ordenacao = { coluna: 'pendentes', direcao: 'desc' }

const CHAVES: ChaveOrdem<SindicoLinha>[] = [
  { id: 'pendentes', rotulo: 'Casos esperando por ele', valor: (s) => s.pendentes, padrao: 'desc', tipo: 'numero' },
  { id: 'nome', rotulo: 'Nome', valor: (s) => s.nome, padrao: 'asc', tipo: 'texto' },
  { id: 'condominios', rotulo: 'Condomínio', valor: (s) => s.condominios[0]?.nome ?? null, padrao: 'asc', tipo: 'texto' },
  // "nunca acessou" conta como o acesso mais antigo
  { id: 'acesso', rotulo: 'Último acesso', valor: (s) => instante(s.ultimoAcesso) ?? 0, padrao: 'asc', tipo: 'data' },
  { id: 'chamados', rotulo: 'Chamados abertos', valor: (s) => s.chamadosAbertos, padrao: 'desc', tipo: 'numero' },
  { id: 'criado', rotulo: 'Cadastro', valor: (s) => instante(s.criadoEm), padrao: 'desc', tipo: 'data' },
]

const valorDe = (id: string) => CHAVES.find((c) => c.id === id)?.valor

/**
 * Largura que a tabela pede, em rem: com menos espaço (1024 px com a barra aberta, celular) ela
 * vira blocos. Precisa ser a mesma das classes `@min-[46rem]/sindicos` daqui (a ordem por seletor
 * só existe em blocos).
 */
const LARGURA_TABELA = 46

// Classes de largura só do modo tabela (container query `/tabela` da Table).
const COLUNAS: Coluna<SindicoLinha>[] = [
  {
    id: 'nome',
    cabecalho: 'Síndico',
    principal: true,
    ordenarPor: valorDe('nome'),
    className: '@min-[80rem]/tabela:w-[32%] @min-[80rem]/tabela:min-w-[12rem]',
    // O nome e, embaixo, o e-mail e o telefone (como o síndico na tabela de condomínios).
    celula: (s) => (
      <span className="block text-left">
        {s.nome}
        <span className="mt-0.5 inline-block w-full text-sm font-normal text-muted-foreground">
          <EmailQuebravel email={s.email} />
          {s.telefone && (
            <>
              {' · '}
              <Junto>{formatarTelefone(s.telefone)}</Junto>
            </>
          )}
        </span>
      </span>
    ),
  },
  {
    // A ordem padrão: a segunda coluna, à vista mesmo numa tabela apertada.
    id: 'pendentes',
    cabecalho: <Cabecalho linha1="Casos" linha2="esperando" direita />,
    rotuloMobile: 'Casos esperando por ele',
    alinhar: 'direita',
    ordenarPor: valorDe('pendentes'),
    className: '@min-[80rem]/tabela:px-2',
    celula: (s) => (
      <ValorComDetalhe
        valor={<Contagem valor={s.pendentes} />}
        detalhe={
          s.pendentes > 0 && s.pendenteMaisAntigoDesde ? (
            <>
              o mais antigo <RelativeTime em={s.pendenteMaisAntigoDesde} className="whitespace-nowrap" />
            </>
          ) : undefined
        }
      />
    ),
  },
  {
    id: 'acesso',
    cabecalho: <Cabecalho linha1="Último" linha2="acesso" />,
    rotuloMobile: 'Último acesso',
    ordenarPor: valorDe('acesso'),
    className: '@min-[80rem]/tabela:w-[8rem]',
    celula: (s) =>
      s.ultimoAcesso ? (
        <RelativeTime em={s.ultimoAcesso} className="whitespace-nowrap" />
      ) : (
        <span className="font-medium text-pendente">Nunca acessou</span>
      ),
  },
  {
    id: 'condominios',
    cabecalho: 'Condomínios',
    ordenarPor: valorDe('condominios'),
    className: '@min-[80rem]/tabela:min-w-[11rem]',
    celula: (s) =>
      s.condominios.length === 0 ? (
        <span className="font-medium text-pendente">Nenhum</span>
      ) : (
        <ul className="flex flex-col gap-0.5 @max-[80rem]/tabela:items-end">
          {s.condominios.map((c) => (
            <li key={c.id}>
              {/* Coluna estreita: a marca de demonstração fica só no ícone (com a dica e o texto para leitores de tela). */}
              <NomeCondominio nome={c.nome} demo={c.demo} compacta />
            </li>
          ))}
        </ul>
      ),
  },
  {
    id: 'chamados',
    cabecalho: <Cabecalho linha1="Chamados" linha2="abertos" direita />,
    rotuloMobile: 'Chamados abertos',
    alinhar: 'direita',
    ordenarPor: valorDe('chamados'),
    celula: (s) => <Contagem valor={s.chamadosAbertos} />,
  },
]

export default function Sindicos() {
  const consulta = useSindicos()
  const idCondominio = useId()
  const [filtros, mudar] = useFiltrosUrl({ busca: '', condominio: '', ordem: escreverOrdem(ORDEM_PADRAO) })
  const ordem = lerOrdem(filtros.ordem, ORDEM_PADRAO)
  const todos = consulta.data

  const condominios = useMemo(() => {
    const mapa = new Map<string, string>()
    for (const s of todos ?? []) for (const c of s.condominios) mapa.set(c.id, c.nome)
    return [...mapa].sort((a, b) => a[1].localeCompare(b[1], 'pt-BR'))
  }, [todos])

  const linhas = useMemo(() => {
    const termo = normalizar(filtros.busca)
    const filtrados = (todos ?? []).filter((s) => {
      if (filtros.condominio && !s.condominios.some((c) => c.id === filtros.condominio)) return false
      if (!termo) return true
      return normalizar([s.nome, s.email, s.telefone, ...s.condominios.map((c) => c.nome)].join(' ')).includes(termo)
    })
    return ordenar(filtrados, CHAVES, lerOrdem(filtros.ordem, ORDEM_PADRAO))
  }, [todos, filtros.busca, filtros.condominio, filtros.ordem])

  const mudarOrdem = (nova: Ordenacao) => mudar({ ordem: escreverOrdem(nova) })
  const filtrando = Boolean(filtros.busca || filtros.condominio)
  const nuncaAcessaram = (todos ?? []).filter((s) => !s.ultimoAcesso).length

  return (
    <>
      <PageHeader
        titulo="Síndicos"
        descricao="Quem acompanha cada condomínio no painel, quando entrou pela última vez e o que está esperando por ele."
        acoes={
          <ButtonLink to="/odrcon/sindicos/novo" variante="primario" icone={UserPlus}>
            Cadastrar síndico
          </ButtonLink>
        }
      />

      {consulta.isError ? (
        <ErrorState erro={consulta.error} aoTentarDeNovo={() => void consulta.refetch()} />
      ) : todos && todos.length === 0 ? (
        <EmptyState
          icone={UsersRound}
          titulo="Nenhum síndico cadastrado"
          descricao="Cadastre o síndico de cada condomínio para ele acompanhar as mediações da SophIA pelo painel."
          acao={
            <ButtonLink to="/odrcon/sindicos/novo" variante="primario" icone={UserPlus}>
              Cadastrar síndico
            </ButtonLink>
          }
        />
      ) : (
        // O contêiner tem a largura da tabela: "ordenar por" aparece só quando ela vira blocos e perde os cabeçalhos.
        <div className="@container/sindicos">
          {/* Busca, filtro e ordem numa linha que quebra onde precisar. */}
          <div className="mb-3 flex flex-wrap items-center gap-x-5 gap-y-2">
            <CampoBusca
              rotulo="Buscar síndico"
              placeholder="Nome, e-mail ou condomínio"
              valor={filtros.busca}
              aoMudar={(busca) => mudar({ busca })}
              className="w-full sm:w-[23rem]"
            />
            <Filtro rotulo="Condomínio" id={idCondominio} className="w-full sm:w-auto">
              <Select
                id={idCondominio}
                value={filtros.condominio}
                onChange={(e) => mudar({ condominio: e.target.value })}
                className={cx(CLASSE_SELETOR_FILTRO, 'sm:w-64 sm:flex-none')}
              >
                <option value="">Todos</option>
                {condominios.map(([id, nome]) => (
                  <option key={id} value={id}>
                    {nome}
                  </option>
                ))}
              </Select>
            </Filtro>
            <SeletorOrdem chaves={CHAVES} ordem={ordem} aoMudar={mudarOrdem} className="@min-[46rem]/sindicos:hidden" />
          </div>

          <p role="status" className="mb-3 text-sm text-muted-foreground tabular-nums">
            {todos
              ? `${filtrando ? `${formatarNumero(linhas.length)} de ` : ''}${pluralizar(todos.length, 'síndico', 'síndicos')}${
                  nuncaAcessaram > 0 ? ` · ${pluralizar(nuncaAcessaram, 'nunca acessou', 'nunca acessaram')} o painel` : ''
                }`
              : 'Carregando síndicos…'}
          </p>

          <Table
            colunas={COLUNAS}
            linhas={linhas}
            chave={(s) => s.userId}
            legenda="Síndicos cadastrados"
            ordenacao={ordem}
            aoOrdenar={(coluna) => mudarOrdem(alternarOrdem(ordem, coluna))}
            linkLinha={(s) => `/odrcon/sindicos/${s.userId}`}
            rotuloLink={(s) => `${s.nome}, ${s.email}`}
            carregando={consulta.isPending}
            linhasEsqueleto={6}
            larguraMinima={LARGURA_TABELA}
            vazio={
              <EmptyState
                icone={FilterX}
                titulo="Nenhum síndico encontrado"
                descricao="Confira a busca ou mostre todos os síndicos."
                acao={<Button onClick={() => mudar({ busca: '', condominio: '' })}>Mostrar todos</Button>}
              />
            }
          />
        </div>
      )}
    </>
  )
}
