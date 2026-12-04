// Autenticação, conta e configuração pública.

import { queryOptions, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { chaves } from './chaves'
import { ApiError, http, prepararCsrf } from './http'
import type {
  ConfigPublica,
  Conta,
  ContaEntrada,
  EsqueciSenhaEntrada,
  LinkRedefinicao,
  LoginEntrada,
  RedefinirSenhaEntrada,
  Sessao,
  TrocaSenhaEntrada,
} from './tipos'

// ───────────── Funções ─────────────

export const apiAuth = {
  /** GET /api/auth/csrf → 204 (cookie XSRF-TOKEN) */
  csrf: () => prepararCsrf(),

  /** POST /api/auth/login → Sessao | 401 | 403 (sem acesso à área) | 429 */
  entrar: async (entrada: LoginEntrada) => {
    await prepararCsrf()
    return http.post<Sessao>('/api/auth/login', entrada, { semRedirecionar401: true, semRepetir: true })
  },

  /** POST /api/auth/logout → 204 */
  sair: () => http.post<void>('/api/auth/logout', undefined, { semRedirecionar401: true }),

  /** GET /api/auth/sessao → Sessao | 401 */
  sessao: () => http.get<Sessao>('/api/auth/sessao', { semRedirecionar401: true }),

  /** Igual a `sessao`, mas devolve null no 401 em vez de lançar. */
  sessaoOuNula: async (): Promise<Sessao | null> => {
    try {
      return await http.get<Sessao>('/api/auth/sessao', { semRedirecionar401: true })
    } catch (erro) {
      if (erro instanceof ApiError && erro.status === 401) return null
      throw erro
    }
  },

  /** POST /api/auth/senha → 204 | 400 | 401 (mín. 8 caracteres) */
  trocarSenha: (entrada: TrocaSenhaEntrada) =>
    http.post<void>('/api/auth/senha', entrada, { semRedirecionar401: true }),

  /** POST /api/auth/esqueci-senha → 202 sempre | 429 (pedidos demais deste IP) */
  esqueciSenha: async (entrada: EsqueciSenhaEntrada) => {
    await prepararCsrf()
    return http.post<void>('/api/auth/esqueci-senha', entrada, { semRedirecionar401: true })
  },

  /** POST /api/auth/redefinir-senha/conferir → { email, area } | 410 */
  conferirLink: async (token: string) => {
    await prepararCsrf()
    return http.post<LinkRedefinicao>('/api/auth/redefinir-senha/conferir', { token }, { semRedirecionar401: true })
  },

  /** POST /api/auth/redefinir-senha → Sessao (já entra) | undefined (204: sem acesso à área) | 400 | 410 */
  redefinirSenha: (entrada: RedefinirSenhaEntrada) =>
    http.post<Sessao | undefined>('/api/auth/redefinir-senha', entrada, { semRedirecionar401: true, semRepetir: true }),

  /** GET /api/conta */
  conta: () => http.get<Conta>('/api/conta'),

  /** PUT /api/conta { nome, telefone } */
  salvarConta: (entrada: ContaEntrada) => http.put<Conta>('/api/conta', entrada),

  /** GET /api/publico/config */
  configPublica: () => http.get<ConfigPublica>('/api/publico/config', { semRedirecionar401: true }),
}

/** Número público do WhatsApp da ODRCon, usado enquanto /api/publico/config não responde. */
export const CONFIG_PUBLICA_PADRAO: ConfigPublica = {
  suporteWhatsapp: '5579998150492',
  suporteWhatsappExibicao: '(79) 99815-0492',
}

// ───────────── Hooks ─────────────

/**
 * A consulta da sessão: a mesma definição serve ao hook e ao pedido que o main.tsx faz na
 * partida, junto com os pedaços da rota, em vez de esperar a guarda da rota montar.
 */
export const consultaSessao = queryOptions({
  queryKey: chaves.sessao,
  queryFn: apiAuth.sessaoOuNula,
  staleTime: 5 * 60_000,
  retry: (falhas, erro) => !(erro instanceof ApiError && erro.status < 500 && erro.status !== 0) && falhas < 2,
})

/** Sessão atual (qualquer área) ou null. Para telas protegidas use useSessaoAtual() (src/auth). */
export function useSessaoQuery() {
  return useQuery(consultaSessao)
}

export function useEntrar() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: apiAuth.entrar,
    onSuccess: (sessao) => {
      qc.removeQueries({ predicate: (q) => q.queryKey[0] !== 'publico' })
      qc.setQueryData(chaves.sessao, sessao)
    },
  })
}

export function useSair() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: apiAuth.sair,
    onSettled: () => {
      qc.removeQueries({ predicate: (q) => q.queryKey[0] !== 'publico' })
      qc.setQueryData(chaves.sessao, null)
    },
  })
}

export function useEsqueciSenha() {
  return useMutation({ mutationFn: apiAuth.esqueciSenha })
}

/** O link do e-mail ainda vale? Sem repetir: 410 é resposta, não falha. */
export function useConferirLink(token: string) {
  return useQuery({
    queryKey: ['publico', 'link-senha', token],
    queryFn: () => apiAuth.conferirLink(token),
    enabled: token.length > 0,
    retry: false,
    staleTime: Infinity,
    gcTime: 0,
  })
}

/** Cria a senha nova; com Sessao, entra (como o login). */
export function useRedefinirSenha() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: apiAuth.redefinirSenha,
    onSuccess: (sessao) => {
      if (!sessao) return
      qc.removeQueries({ predicate: (q) => q.queryKey[0] !== 'publico' })
      qc.setQueryData(chaves.sessao, sessao)
    },
  })
}

export function useTrocarSenha() {
  return useMutation({ mutationFn: apiAuth.trocarSenha })
}

export function useConta() {
  return useQuery({ queryKey: chaves.conta, queryFn: apiAuth.conta })
}

export function useSalvarConta() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: apiAuth.salvarConta,
    onSuccess: (conta) => {
      qc.setQueryData(chaves.conta, conta)
      qc.setQueryData<Sessao | null>(chaves.sessao, (sessao) =>
        sessao ? { ...sessao, usuario: { ...sessao.usuario, nome: conta.nome, telefone: conta.telefone } } : sessao,
      )
    },
  })
}

/** Configuração pública (WhatsApp do suporte). Sempre devolve um valor utilizável. */
export function useConfigPublica(): ConfigPublica {
  const { data } = useQuery({
    queryKey: chaves.configPublica,
    queryFn: apiAuth.configPublica,
    staleTime: Infinity,
    retry: 1,
  })
  return data ?? CONFIG_PUBLICA_PADRAO
}
