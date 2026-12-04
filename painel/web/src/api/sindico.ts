// Área do síndico: tudo sob /api/sindico/condominios/{cid} (403 se não for síndico de cid).
// Páginas usam os hooks (useResumo, useDialogos...); as funções de apiSindico ficam para casos especiais.

import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { chaves } from './chaves'
import { http, seg } from './http'
import type {
  ChamadoDetalhe,
  ChamadoLinha,
  ChamadoNovo,
  CondominioDados,
  CondominioDadosEdicao,
  DialogoDetalhe,
  DialogoLinha,
  Documento,
  DocumentoNovo,
  FiltrosDialogos,
  FiltrosMoradores,
  ItemComVoce,
  MensagemNova,
  MoradorEdicao,
  MoradorLinha,
  MoradorNovo,
  Pagina,
  Predio,
  ResumoSindico,
  TipoDocumento,
  UnidadeLinha,
  UnidadesNovas,
} from './tipos'

const base = (cid: string) => `/api/sindico/condominios/${seg(cid)}`

// ───────────── Funções ─────────────

export const apiSindico = {
  /** GET .../resumo?mes=AAAA-MM (padrão: mês atual) */
  resumo: (cid: string, mes?: string) => http.get<ResumoSindico>(`${base(cid)}/resumo`, { params: { mes } }),

  /** GET .../com-voce */
  comVoce: (cid: string) => http.get<ItemComVoce[]>(`${base(cid)}/com-voce`),

  /** GET .../dialogos?estado=&tipo=&mes=&unidade=&pagina=1&tamanho=20 */
  dialogos: (cid: string, filtros: FiltrosDialogos = {}) =>
    http.get<Pagina<DialogoLinha>>(`${base(cid)}/dialogos`, {
      params: {
        estado: filtros.estado,
        tipo: filtros.tipo,
        mes: filtros.mes,
        unidade: filtros.unidade,
        pagina: filtros.pagina,
        tamanho: filtros.tamanho,
      },
    }),

  /** GET .../dialogos/{id} */
  dialogo: (cid: string, id: string) => http.get<DialogoDetalhe>(`${base(cid)}/dialogos/${seg(id)}`),

  /** GET .../predio */
  predio: (cid: string) => http.get<Predio>(`${base(cid)}/predio`),

  /** GET .../moradores?busca=&unidade= */
  moradores: (cid: string, filtros: FiltrosMoradores = {}) =>
    http.get<MoradorLinha[]>(`${base(cid)}/moradores`, { params: { busca: filtros.busca, unidade: filtros.unidade } }),

  /** POST .../moradores { nome, unidade, telefone } → 201 MoradorLinha | 400 | 409 */
  criarMorador: (cid: string, entrada: MoradorNovo) => http.post<MoradorLinha>(`${base(cid)}/moradores`, entrada),

  /** PUT .../moradores/{userId} { nome, telefone } */
  editarMorador: (cid: string, userId: string, entrada: MoradorEdicao) =>
    http.put<MoradorLinha>(`${base(cid)}/moradores/${seg(userId)}`, entrada),

  /** POST .../moradores/{userId}/unidades { unidade } */
  adicionarUnidadeMorador: (cid: string, userId: string, unidade: string) =>
    http.post<MoradorLinha>(`${base(cid)}/moradores/${seg(userId)}/unidades`, { unidade }),

  /** DELETE .../moradores/{userId}/unidades/{unidade} → 204 (tira a residência; não apaga o perfil) */
  removerUnidadeMorador: (cid: string, userId: string, unidade: string) =>
    http.delete<void>(`${base(cid)}/moradores/${seg(userId)}/unidades/${seg(unidade)}`),

  /** GET .../unidades */
  unidades: (cid: string) => http.get<UnidadeLinha[]>(`${base(cid)}/unidades`),

  /** POST .../unidades { nomes, tipo } → 201 */
  criarUnidades: (cid: string, entrada: UnidadesNovas) => http.post<unknown>(`${base(cid)}/unidades`, entrada),

  /** PATCH .../unidades/{nome} { ativa } → 204 */
  alterarUnidade: (cid: string, nome: string, ativa: boolean) =>
    http.patch<void>(`${base(cid)}/unidades/${seg(nome)}`, { ativa }),

  /** GET .../regras → versões ativas */
  regras: (cid: string) => http.get<Documento[]>(`${base(cid)}/regras`),

  /** GET .../regras/versoes?tipo= → histórico do tipo, mais nova primeiro */
  versoesRegras: (cid: string, tipo: TipoDocumento) =>
    http.get<Documento[]>(`${base(cid)}/regras/versoes`, { params: { tipo } }),

  /** POST .../regras { tipo, titulo, conteudo, dataVigencia } → 201 Documento */
  publicarRegra: (cid: string, entrada: DocumentoNovo) => http.post<Documento>(`${base(cid)}/regras`, entrada),

  /** GET .../dados */
  dados: (cid: string) => http.get<CondominioDados>(`${base(cid)}/dados`),

  /** PUT .../dados (nome e CNPJ só a ODRCon altera) */
  salvarDados: (cid: string, entrada: CondominioDadosEdicao) => http.put<CondominioDados>(`${base(cid)}/dados`, entrada),

  /** GET .../chamados */
  chamados: (cid: string) => http.get<ChamadoLinha[]>(`${base(cid)}/chamados`),

  /** POST .../chamados { assunto, categoria, mensagem } → 201 ChamadoDetalhe */
  abrirChamado: (cid: string, entrada: ChamadoNovo) => http.post<ChamadoDetalhe>(`${base(cid)}/chamados`, entrada),

  /** GET .../chamados/{id} (marca como lido pelo síndico) */
  chamado: (cid: string, id: string) => http.get<ChamadoDetalhe>(`${base(cid)}/chamados/${seg(id)}`),

  /** POST .../chamados/{id}/mensagens { mensagem } → 201 (resolvido volta para aberto) */
  responderChamado: (cid: string, id: string, entrada: MensagemNova) =>
    http.post<ChamadoDetalhe>(`${base(cid)}/chamados/${seg(id)}/mensagens`, entrada),
}

// ───────────── Consultas ─────────────

export function useResumo(cid: string, mes?: string) {
  return useQuery({
    queryKey: chaves.sindico.resumo(cid, mes),
    queryFn: () => apiSindico.resumo(cid, mes),
    placeholderData: keepPreviousData,
  })
}

export function useComVoce(cid: string) {
  return useQuery({ queryKey: chaves.sindico.comVoce(cid), queryFn: () => apiSindico.comVoce(cid) })
}

export function useDialogos(cid: string, filtros: FiltrosDialogos = {}) {
  return useQuery({
    queryKey: chaves.sindico.listaDialogos(cid, filtros),
    queryFn: () => apiSindico.dialogos(cid, filtros),
    placeholderData: keepPreviousData,
  })
}

export function useDialogo(cid: string, id: string | undefined) {
  return useQuery({
    queryKey: chaves.sindico.dialogo(cid, id ?? ''),
    queryFn: () => apiSindico.dialogo(cid, id ?? ''),
    enabled: Boolean(id),
  })
}

export function usePredio(cid: string) {
  return useQuery({ queryKey: chaves.sindico.predio(cid), queryFn: () => apiSindico.predio(cid) })
}

export function useMoradores(cid: string, filtros: FiltrosMoradores = {}) {
  return useQuery({
    queryKey: chaves.sindico.listaMoradores(cid, filtros),
    queryFn: () => apiSindico.moradores(cid, filtros),
    placeholderData: keepPreviousData,
  })
}

export function useUnidades(cid: string) {
  return useQuery({ queryKey: chaves.sindico.unidades(cid), queryFn: () => apiSindico.unidades(cid) })
}

export function useRegras(cid: string) {
  return useQuery({ queryKey: chaves.sindico.regras(cid), queryFn: () => apiSindico.regras(cid) })
}

export function useVersoesRegras(cid: string, tipo: TipoDocumento | undefined) {
  return useQuery({
    queryKey: chaves.sindico.versoesRegras(cid, tipo ?? 'regimento'),
    queryFn: () => apiSindico.versoesRegras(cid, tipo ?? 'regimento'),
    enabled: Boolean(tipo),
  })
}

export function useDadosCondominio(cid: string) {
  return useQuery({ queryKey: chaves.sindico.dados(cid), queryFn: () => apiSindico.dados(cid) })
}

export function useChamados(cid: string) {
  return useQuery({ queryKey: chaves.sindico.chamados(cid), queryFn: () => apiSindico.chamados(cid) })
}

/** Abrir o chamado marca como lido: a lista e o contador do menu são atualizados em seguida. */
export function useChamado(cid: string, id: string | undefined) {
  const qc = useQueryClient()
  return useQuery({
    queryKey: chaves.sindico.chamado(cid, id ?? ''),
    queryFn: async () => {
      const chamado = await apiSindico.chamado(cid, id ?? '')
      void qc.invalidateQueries({ queryKey: chaves.sindico.chamados(cid), exact: true })
      void qc.invalidateQueries({ queryKey: chaves.sindico.resumos(cid) })
      return chamado
    },
    enabled: Boolean(id),
  })
}

// ───────────── Mutações ─────────────

function useInvalidar() {
  const qc = useQueryClient()
  return (...listas: (readonly unknown[])[]) =>
    Promise.all(listas.map((queryKey) => qc.invalidateQueries({ queryKey: [...queryKey] })))
}

/** Cadastrar morador: mutate({ nome, unidade, telefone }) */
export function useCriarMorador(cid: string) {
  const invalidar = useInvalidar()
  return useMutation({
    mutationFn: (entrada: MoradorNovo) => apiSindico.criarMorador(cid, entrada),
    onSuccess: () =>
      invalidar(
        chaves.sindico.moradores(cid),
        chaves.sindico.unidades(cid),
        chaves.sindico.predio(cid),
        chaves.sindico.resumos(cid),
      ),
  })
}

/** Editar morador: mutate({ userId, nome, telefone }) */
export function useEditarMorador(cid: string) {
  const invalidar = useInvalidar()
  return useMutation({
    mutationFn: ({ userId, ...entrada }: MoradorEdicao & { userId: string }) =>
      apiSindico.editarMorador(cid, userId, entrada),
    onSuccess: () => invalidar(chaves.sindico.moradores(cid), chaves.sindico.predio(cid)),
  })
}

/** Acrescentar unidade a um morador: mutate({ userId, unidade }) */
export function useAdicionarUnidadeMorador(cid: string) {
  const invalidar = useInvalidar()
  return useMutation({
    mutationFn: ({ userId, unidade }: { userId: string; unidade: string }) =>
      apiSindico.adicionarUnidadeMorador(cid, userId, unidade),
    onSuccess: () =>
      invalidar(
        chaves.sindico.moradores(cid),
        chaves.sindico.unidades(cid),
        chaves.sindico.predio(cid),
        chaves.sindico.resumos(cid),
      ),
  })
}

/** Tirar a residência (não apaga o perfil): mutate({ userId, unidade }) */
export function useRemoverUnidadeMorador(cid: string) {
  const invalidar = useInvalidar()
  return useMutation({
    mutationFn: ({ userId, unidade }: { userId: string; unidade: string }) =>
      apiSindico.removerUnidadeMorador(cid, userId, unidade),
    onSuccess: () =>
      invalidar(
        chaves.sindico.moradores(cid),
        chaves.sindico.unidades(cid),
        chaves.sindico.predio(cid),
        chaves.sindico.resumos(cid),
      ),
  })
}

/** Criar unidades: mutate({ nomes, tipo }) */
export function useCriarUnidades(cid: string) {
  const invalidar = useInvalidar()
  return useMutation({
    mutationFn: (entrada: UnidadesNovas) => apiSindico.criarUnidades(cid, entrada),
    onSuccess: () => invalidar(chaves.sindico.unidades(cid), chaves.sindico.predio(cid), chaves.sindico.resumos(cid)),
  })
}

/** Ativar/desativar unidade: mutate({ nome, ativa }) */
export function useAlterarUnidade(cid: string) {
  const invalidar = useInvalidar()
  return useMutation({
    mutationFn: ({ nome, ativa }: { nome: string; ativa: boolean }) => apiSindico.alterarUnidade(cid, nome, ativa),
    onSuccess: () =>
      invalidar(
        chaves.sindico.unidades(cid),
        chaves.sindico.predio(cid),
        chaves.sindico.moradores(cid),
        chaves.sindico.resumos(cid),
      ),
  })
}

/** Publicar nova versão de regimento/estatuto: mutate({ tipo, titulo, conteudo, dataVigencia }) */
export function usePublicarRegra(cid: string) {
  const invalidar = useInvalidar()
  return useMutation({
    mutationFn: (entrada: DocumentoNovo) => apiSindico.publicarRegra(cid, entrada),
    onSuccess: () => invalidar(chaves.sindico.regras(cid)),
  })
}

/** Salvar dados do condomínio: mutate({ endereco, ..., responsavel }) */
export function useSalvarDadosCondominio(cid: string) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (entrada: CondominioDadosEdicao) => apiSindico.salvarDados(cid, entrada),
    onSuccess: (dados) => qc.setQueryData(chaves.sindico.dados(cid), dados),
  })
}

/** Abrir chamado: mutate({ assunto, categoria, mensagem }) → ChamadoDetalhe */
export function useAbrirChamado(cid: string) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (entrada: ChamadoNovo) => apiSindico.abrirChamado(cid, entrada),
    onSuccess: (chamado) => {
      qc.setQueryData(chaves.sindico.chamado(cid, chamado.id), chamado)
      void qc.invalidateQueries({ queryKey: chaves.sindico.chamados(cid), exact: true })
      void qc.invalidateQueries({ queryKey: chaves.sindico.resumos(cid) })
    },
  })
}

/** Responder chamado: mutate({ id, mensagem }) → ChamadoDetalhe */
export function useResponderChamado(cid: string) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, mensagem }: { id: string; mensagem: string }) =>
      apiSindico.responderChamado(cid, id, { mensagem }),
    onSuccess: (chamado) => {
      qc.setQueryData(chaves.sindico.chamado(cid, chamado.id), chamado)
      void qc.invalidateQueries({ queryKey: chaves.sindico.chamados(cid), exact: true })
      void qc.invalidateQueries({ queryKey: chaves.sindico.resumos(cid) })
    },
  })
}
