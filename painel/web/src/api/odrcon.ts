// Área da ODRCon: tudo sob /api/odrcon (papel gerente_plataforma).
// Hooks com sufixo "Odrcon" quando o nome colidiria com os do síndico.

import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { chaves } from './chaves'
import { http, seg } from './http'
import type {
  ChamadoDetalhe,
  ChamadoLinha,
  CondominioDados,
  CondominioDadosOdrcon,
  CondominioLinha,
  CondominioNovo,
  CondominioPainel,
  Documento,
  DocumentoNovo,
  FiltrosChamadosOdrcon,
  PeriodoDias,
  Predio,
  SenhaTemporaria,
  SindicoCriado,
  SindicoEdicao,
  SindicoLinha,
  SindicoNovo,
  StatusChamado,
  UnidadeLinha,
  UnidadesNovas,
  VisaoGeral,
} from './tipos'

const base = '/api/odrcon'
const condominio = (id: string) => `${base}/condominios/${seg(id)}`

/** Filtros da lista de chamados: `status` aceita um ou vários (ex.: os pendentes, aberto e em_atendimento). */
export interface FiltrosChamados extends Omit<FiltrosChamadosOdrcon, 'status'> {
  status?: StatusChamado | readonly StatusChamado[]
}

/** Filtros como a API recebe (status separados por vírgula, em ordem fixa) e como a chave do cache guarda. */
function paramsChamados({ status, condominioId }: FiltrosChamados): { status?: string; condominioId?: string } {
  const lista = status === undefined ? [] : typeof status === 'string' ? [status] : [...new Set(status)].sort()
  return { status: lista.length > 0 ? lista.join(',') : undefined, condominioId: condominioId || undefined }
}

// ───────────── Funções ─────────────

export const apiOdrcon = {
  /** GET /api/odrcon/visao-geral?dias=30 (7, 30 ou 90) */
  visaoGeral: (dias: PeriodoDias = 30) => http.get<VisaoGeral>(`${base}/visao-geral`, { params: { dias } }),

  /** GET /api/odrcon/condominios */
  condominios: () => http.get<CondominioLinha[]>(`${base}/condominios`),

  /** GET /api/odrcon/condominios/{id} */
  painel: (id: string) => http.get<CondominioPainel>(condominio(id)),

  /** GET /api/odrcon/condominios/{id}/dados */
  dados: (id: string) => http.get<CondominioDados>(`${condominio(id)}/dados`),

  /** PUT /api/odrcon/condominios/{id}/dados */
  salvarDados: (id: string, entrada: CondominioDadosOdrcon) =>
    http.put<CondominioDados>(`${condominio(id)}/dados`, entrada),

  /** POST /api/odrcon/condominios { dados, unidades } → 201 CondominioDados */
  criarCondominio: (entrada: CondominioNovo) => http.post<CondominioDados>(`${base}/condominios`, entrada),

  /** GET /api/odrcon/condominios/{id}/predio */
  predio: (id: string) => http.get<Predio>(`${condominio(id)}/predio`),

  /** GET /api/odrcon/condominios/{id}/regras */
  regras: (id: string) => http.get<Documento[]>(`${condominio(id)}/regras`),

  /** POST /api/odrcon/condominios/{id}/regras → 201 Documento */
  publicarRegra: (id: string, entrada: DocumentoNovo) => http.post<Documento>(`${condominio(id)}/regras`, entrada),

  /** GET /api/odrcon/condominios/{id}/unidades */
  unidades: (id: string) => http.get<UnidadeLinha[]>(`${condominio(id)}/unidades`),

  /** POST /api/odrcon/condominios/{id}/unidades { nomes, tipo } → 201 */
  criarUnidades: (id: string, entrada: UnidadesNovas) => http.post<unknown>(`${condominio(id)}/unidades`, entrada),

  /** GET /api/odrcon/sindicos?condominioId= */
  sindicos: (condominioId?: string) => http.get<SindicoLinha[]>(`${base}/sindicos`, { params: { condominioId } }),

  /** POST /api/odrcon/sindicos { nome, email, telefone, condominioId } → 201 { sindico, senhaTemporaria } */
  criarSindico: (entrada: SindicoNovo) => http.post<SindicoCriado>(`${base}/sindicos`, entrada),

  /** PUT /api/odrcon/sindicos/{userId} { nome, telefone } */
  editarSindico: (userId: string, entrada: SindicoEdicao) =>
    http.put<SindicoLinha>(`${base}/sindicos/${seg(userId)}`, entrada),

  /** POST /api/odrcon/sindicos/{userId}/senha → { senhaTemporaria } */
  gerarSenhaSindico: (userId: string) => http.post<SenhaTemporaria>(`${base}/sindicos/${seg(userId)}/senha`),

  /** PUT /api/odrcon/condominios/{id}/sindicos/{userId} → 204 (vincula; também vira condominios.sindico_id) */
  vincularSindico: (condominioId: string, userId: string) =>
    http.put<void>(`${condominio(condominioId)}/sindicos/${seg(userId)}`),

  /** DELETE /api/odrcon/condominios/{id}/sindicos/{userId} → 204 */
  desvincularSindico: (condominioId: string, userId: string) =>
    http.delete<void>(`${condominio(condominioId)}/sindicos/${seg(userId)}`),

  /** GET /api/odrcon/chamados?status=aberto,em_atendimento&condominioId= (não lidos primeiro, depois atualizadoEm desc) */
  chamados: (filtros: FiltrosChamados = {}) => http.get<ChamadoLinha[]>(`${base}/chamados`, { params: paramsChamados(filtros) }),

  /** GET /api/odrcon/chamados/{id} (marca como lido pela ODRCon) */
  chamado: (id: string) => http.get<ChamadoDetalhe>(`${base}/chamados/${seg(id)}`),

  /** POST /api/odrcon/chamados/{id}/mensagens { mensagem } → 201 (aberto → em_atendimento) */
  responderChamado: (id: string, mensagem: string) =>
    http.post<ChamadoDetalhe>(`${base}/chamados/${seg(id)}/mensagens`, { mensagem }),

  /** PATCH /api/odrcon/chamados/{id} { status } (resolvido grava resolvido_em) */
  alterarStatusChamado: (id: string, status: StatusChamado) =>
    http.patch<ChamadoDetalhe>(`${base}/chamados/${seg(id)}`, { status }),
}

// ───────────── Consultas ─────────────

export function useVisaoGeral(dias: PeriodoDias = 30) {
  return useQuery({
    queryKey: chaves.odrcon.visaoGeral(dias),
    queryFn: () => apiOdrcon.visaoGeral(dias),
    placeholderData: keepPreviousData,
  })
}

export function useCondominios() {
  return useQuery({ queryKey: chaves.odrcon.condominios, queryFn: apiOdrcon.condominios })
}

export function useCondominioPainel(id: string | undefined) {
  return useQuery({
    queryKey: chaves.odrcon.painel(id ?? ''),
    queryFn: () => apiOdrcon.painel(id ?? ''),
    enabled: Boolean(id),
  })
}

export function useDadosCondominioOdrcon(id: string | undefined) {
  return useQuery({
    queryKey: chaves.odrcon.dados(id ?? ''),
    queryFn: () => apiOdrcon.dados(id ?? ''),
    enabled: Boolean(id),
  })
}

export function usePredioOdrcon(id: string | undefined) {
  return useQuery({
    queryKey: chaves.odrcon.predio(id ?? ''),
    queryFn: () => apiOdrcon.predio(id ?? ''),
    enabled: Boolean(id),
  })
}

export function useRegrasOdrcon(id: string | undefined) {
  return useQuery({
    queryKey: chaves.odrcon.regras(id ?? ''),
    queryFn: () => apiOdrcon.regras(id ?? ''),
    enabled: Boolean(id),
  })
}

export function useUnidadesOdrcon(id: string | undefined) {
  return useQuery({
    queryKey: chaves.odrcon.unidades(id ?? ''),
    queryFn: () => apiOdrcon.unidades(id ?? ''),
    enabled: Boolean(id),
  })
}

/** Lista de síndicos, opcionalmente de um condomínio. */
export function useSindicos(condominioId?: string) {
  return useQuery({
    queryKey: chaves.odrcon.listaSindicos(condominioId),
    queryFn: () => apiOdrcon.sindicos(condominioId),
  })
}

/** Um síndico (não há GET individual no contrato: sai da lista completa). `data` é null se não existir. */
export function useSindico(userId: string | undefined) {
  return useQuery({
    queryKey: chaves.odrcon.listaSindicos(),
    queryFn: () => apiOdrcon.sindicos(),
    select: (lista: SindicoLinha[]) => lista.find((s) => s.userId === userId) ?? null,
    enabled: Boolean(userId),
  })
}

/** Chamados, filtrados no servidor. Sem filtros: todos (a mesma consulta do contador do menu). */
export function useChamadosOdrcon(filtros: FiltrosChamados = {}) {
  const params = paramsChamados(filtros)
  return useQuery({
    queryKey: chaves.odrcon.listaChamados(params),
    queryFn: () => apiOdrcon.chamados(filtros),
    placeholderData: keepPreviousData,
  })
}

/** Abrir o chamado marca como lido: listas e contadores são atualizados em seguida. */
export function useChamadoOdrcon(id: string | undefined) {
  const qc = useQueryClient()
  return useQuery({
    queryKey: chaves.odrcon.chamado(id ?? ''),
    queryFn: async () => {
      const chamado = await apiOdrcon.chamado(id ?? '')
      void qc.invalidateQueries({ queryKey: [...chaves.odrcon.chamados, 'lista'] })
      void qc.invalidateQueries({ queryKey: chaves.odrcon.visaoGeral() })
      return chamado
    },
    enabled: Boolean(id),
  })
}

// ───────────── Mutações ─────────────

/** Salvar dados do condomínio (inclui nome e CNPJ): mutate(dados) */
export function useSalvarDadosCondominioOdrcon(id: string) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (entrada: CondominioDadosOdrcon) => apiOdrcon.salvarDados(id, entrada),
    onSuccess: (dados) => {
      qc.setQueryData(chaves.odrcon.dados(id), dados)
      void qc.invalidateQueries({ queryKey: chaves.odrcon.condominios })
      void qc.invalidateQueries({ queryKey: chaves.odrcon.sindicos })
    },
  })
}

/** Cadastrar condomínio: mutate({ dados, unidades }) → CondominioDados (use o id para navegar) */
export function useCriarCondominio() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: apiOdrcon.criarCondominio,
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: chaves.odrcon.condominios })
      void qc.invalidateQueries({ queryKey: chaves.odrcon.visaoGeral() })
    },
  })
}

/** Publicar nova versão de regra no condomínio: mutate({ tipo, titulo, conteudo, dataVigencia }) */
export function usePublicarRegraOdrcon(id: string) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (entrada: DocumentoNovo) => apiOdrcon.publicarRegra(id, entrada),
    onSuccess: () => qc.invalidateQueries({ queryKey: chaves.odrcon.regras(id) }),
  })
}

/** Criar unidades no condomínio: mutate({ nomes, tipo }) */
export function useCriarUnidadesOdrcon(id: string) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (entrada: UnidadesNovas) => apiOdrcon.criarUnidades(id, entrada),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: chaves.odrcon.condominio(id) })
      void qc.invalidateQueries({ queryKey: chaves.odrcon.condominios, exact: true })
    },
  })
}

/** Cadastrar síndico: mutate({ nome, email, telefone, condominioId }) → { sindico, senhaTemporaria } */
export function useCriarSindico() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: apiOdrcon.criarSindico,
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: chaves.odrcon.sindicos })
      void qc.invalidateQueries({ queryKey: chaves.odrcon.condominios })
    },
  })
}

/** Editar síndico: mutate({ userId, nome, telefone }) */
export function useEditarSindico() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ userId, ...entrada }: SindicoEdicao & { userId: string }) => apiOdrcon.editarSindico(userId, entrada),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: chaves.odrcon.sindicos })
      void qc.invalidateQueries({ queryKey: chaves.odrcon.condominios })
    },
  })
}

/** Gerar senha temporária: mutate(userId) → { senhaTemporaria } (mostrar uma única vez) */
export function useGerarSenhaSindico() {
  return useMutation({ mutationFn: apiOdrcon.gerarSenhaSindico })
}

/** Vincular síndico a condomínio: mutate({ condominioId, userId }) */
export function useVincularSindico() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ condominioId, userId }: { condominioId: string; userId: string }) =>
      apiOdrcon.vincularSindico(condominioId, userId),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: chaves.odrcon.sindicos })
      void qc.invalidateQueries({ queryKey: chaves.odrcon.condominios })
    },
  })
}

/** Desvincular síndico de condomínio: mutate({ condominioId, userId }) */
export function useDesvincularSindico() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ condominioId, userId }: { condominioId: string; userId: string }) =>
      apiOdrcon.desvincularSindico(condominioId, userId),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: chaves.odrcon.sindicos })
      void qc.invalidateQueries({ queryKey: chaves.odrcon.condominios })
    },
  })
}

function useAtualizarChamado() {
  const qc = useQueryClient()
  return (chamado: ChamadoDetalhe) => {
    qc.setQueryData(chaves.odrcon.chamado(chamado.id), chamado)
    void qc.invalidateQueries({ queryKey: [...chaves.odrcon.chamados, 'lista'] })
    void qc.invalidateQueries({ queryKey: chaves.odrcon.visaoGeral() })
    void qc.invalidateQueries({ queryKey: chaves.odrcon.condominios })
  }
}

/** Responder chamado: mutate({ id, mensagem }) → ChamadoDetalhe */
export function useResponderChamadoOdrcon() {
  const atualizar = useAtualizarChamado()
  return useMutation({
    mutationFn: ({ id, mensagem }: { id: string; mensagem: string }) => apiOdrcon.responderChamado(id, mensagem),
    onSuccess: atualizar,
  })
}

/** Mudar status do chamado: mutate({ id, status }) → ChamadoDetalhe */
export function useAlterarStatusChamado() {
  const atualizar = useAtualizarChamado()
  return useMutation({
    mutationFn: ({ id, status }: { id: string; status: StatusChamado }) => apiOdrcon.alterarStatusChamado(id, status),
    onSuccess: atualizar,
  })
}
