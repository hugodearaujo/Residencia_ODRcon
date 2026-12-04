// Cliente HTTP do painel. Sessão por cookie (JSESSIONID) e CSRF por cookie XSRF-TOKEN,
// devolvido no header X-XSRF-TOKEN em toda mutação (docs/contrato-api.md › Convenções).
//
// Páginas não chamam isto direto: usam as funções e hooks de auth.ts, sindico.ts e odrcon.ts.

import type { Area, CorpoErro } from './tipos'

export class ApiError extends Error {
  readonly status: number
  readonly erro: string
  readonly campos: Record<string, string>
  /** Segundos do header Retry-After (429), quando o servidor informa. */
  readonly tentarDepoisSegundos: number | null

  constructor(status: number, erro: string, campos: Record<string, string> = {}, tentarDepoisSegundos: number | null = null) {
    super(erro)
    this.name = 'ApiError'
    this.status = status
    this.erro = erro
    this.campos = campos
    this.tentarDepoisSegundos = tentarDepoisSegundos
  }

  /** Mensagem do campo (ex.: erro.campo('telefone')) */
  campo(nome: string): string | undefined {
    return this.campos[nome]
  }
}

export function eApiError(valor: unknown): valor is ApiError {
  return valor instanceof ApiError
}

const MENSAGEM_PADRAO: Record<number, string> = {
  0: 'Não foi possível falar com o servidor. Confira a conexão e tente de novo.',
  400: 'Confira os dados informados.',
  401: 'Sua sessão terminou. Entre de novo para continuar.',
  403: 'Você não tem permissão para fazer isso.',
  404: 'Não encontramos o que você procurou.',
  409: 'Já existe um registro com esses dados.',
  429: 'Muitas tentativas seguidas. Aguarde alguns minutos e tente de novo.',
}

/** Mensagem pronta para a tela a partir de qualquer erro. */
export function mensagemDeErro(erro: unknown): string {
  if (erro instanceof ApiError) return erro.erro
  return 'Algo deu errado. Tente de novo em instantes.'
}

// ───────────── CSRF ─────────────

function lerCookie(nome: string): string | null {
  for (const parte of document.cookie.split(';')) {
    const [chave, ...resto] = parte.trim().split('=')
    if (chave === nome) return decodeURIComponent(resto.join('='))
  }
  return null
}

let buscandoCsrf: Promise<void> | null = null

async function renovarCsrf(): Promise<void> {
  buscandoCsrf ??= fetch('/api/auth/csrf', { credentials: 'include', headers: { Accept: 'application/json' } })
    .then(() => undefined)
    .catch(() => undefined)
    .finally(() => {
      buscandoCsrf = null
    })
  await buscandoCsrf
}

/** GET /api/auth/csrf: garante um cookie XSRF-TOKEN novo (antes do login). */
export async function prepararCsrf(): Promise<void> {
  await renovarCsrf()
}

async function tokenCsrf(forcarNovo = false): Promise<string | null> {
  if (!forcarNovo) {
    const atual = lerCookie('XSRF-TOKEN')
    if (atual) return atual
  }
  await renovarCsrf()
  return lerCookie('XSRF-TOKEN')
}

// ───────────── 401 → login da área ─────────────

/** Área da tela atual, pelo caminho da URL. */
export function areaDaUrl(caminho: string = window.location.pathname): Area {
  return caminho.startsWith('/odrcon') ? 'odrcon' : 'sindico'
}

let redirecionando = false

function irParaLogin(): void {
  if (redirecionando) return
  const { pathname, search } = window.location
  if (pathname.endsWith('/entrar')) return
  redirecionando = true
  const area = areaDaUrl(pathname)
  const voltar = encodeURIComponent(pathname + search)
  window.location.assign(`/${area}/entrar?voltar=${voltar}`)
}

// ───────────── Requisição ─────────────

export type Metodo = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE'
export type ValorParametro = string | number | boolean | null | undefined | readonly string[]

export interface OpcoesRequisicao {
  corpo?: unknown
  params?: Record<string, ValorParametro>
  sinal?: AbortSignal
  /** Não redirecionar para o login no 401 (login, sessão, troca de senha). */
  semRedirecionar401?: boolean
  /** Não repetir a mutação após um 403 (o login: cada tentativa conta para o limite de 5). */
  semRepetir?: boolean
}

function montarUrl(caminho: string, params?: Record<string, ValorParametro>): string {
  if (!params) return caminho
  const busca = new URLSearchParams()
  for (const [chave, valor] of Object.entries(params)) {
    if (valor === undefined || valor === null || valor === '') continue
    if (Array.isArray(valor)) {
      if (valor.length) busca.set(chave, valor.join(','))
    } else {
      busca.set(chave, String(valor))
    }
  }
  const texto = busca.toString()
  return texto ? `${caminho}?${texto}` : caminho
}

async function lerErro(resposta: Response): Promise<ApiError> {
  let corpo: Partial<CorpoErro> | null = null
  try {
    const tipo = resposta.headers.get('content-type') ?? ''
    if (tipo.includes('json')) corpo = (await resposta.json()) as Partial<CorpoErro>
  } catch {
    corpo = null
  }
  const padrao =
    MENSAGEM_PADRAO[resposta.status] ??
    (resposta.status >= 500
      ? 'O servidor teve um problema. Tente de novo em instantes.'
      : 'Não foi possível concluir. Tente de novo.')
  const erro = typeof corpo?.erro === 'string' && corpo.erro.trim() ? corpo.erro : padrao
  const campos = corpo?.campos && typeof corpo.campos === 'object' ? corpo.campos : {}
  const retryAfter = Number(resposta.headers.get('retry-after'))
  return new ApiError(resposta.status, erro, campos, Number.isFinite(retryAfter) && retryAfter > 0 ? retryAfter : null)
}

export async function requisitar<T>(metodo: Metodo, caminho: string, opcoes: OpcoesRequisicao = {}): Promise<T> {
  const url = montarUrl(caminho, opcoes.params)
  const mutacao = metodo !== 'GET'

  const enviar = async (forcarCsrf: boolean): Promise<Response> => {
    const headers: Record<string, string> = { Accept: 'application/json' }
    if (opcoes.corpo !== undefined) headers['Content-Type'] = 'application/json'
    if (mutacao) {
      const token = await tokenCsrf(forcarCsrf)
      if (token) headers['X-XSRF-TOKEN'] = token
    }
    return fetch(url, {
      method: metodo,
      headers,
      body: opcoes.corpo !== undefined ? JSON.stringify(opcoes.corpo) : undefined,
      credentials: 'include',
      signal: opcoes.sinal,
    })
  }

  let resposta: Response
  try {
    resposta = await enviar(false)
    // Token CSRF velho (ex.: trocado no login): renova e tenta uma vez mais.
    if (mutacao && resposta.status === 403 && !opcoes.semRepetir) resposta = await enviar(true)
  } catch (erro) {
    if (erro instanceof DOMException && erro.name === 'AbortError') throw erro
    throw new ApiError(0, MENSAGEM_PADRAO[0])
  }

  if (!resposta.ok) {
    if (resposta.status === 401 && !opcoes.semRedirecionar401) irParaLogin()
    throw await lerErro(resposta)
  }

  if (resposta.status === 204) return undefined as T
  const texto = await resposta.text()
  if (!texto) return undefined as T
  try {
    return JSON.parse(texto) as T
  } catch {
    throw new ApiError(resposta.status, 'O servidor respondeu num formato inesperado.')
  }
}

export const http = {
  get: <T>(caminho: string, opcoes?: Omit<OpcoesRequisicao, 'corpo'>) => requisitar<T>('GET', caminho, opcoes),
  post: <T>(caminho: string, corpo?: unknown, opcoes?: OpcoesRequisicao) =>
    requisitar<T>('POST', caminho, { ...opcoes, corpo }),
  put: <T>(caminho: string, corpo?: unknown, opcoes?: OpcoesRequisicao) =>
    requisitar<T>('PUT', caminho, { ...opcoes, corpo }),
  patch: <T>(caminho: string, corpo?: unknown, opcoes?: OpcoesRequisicao) =>
    requisitar<T>('PATCH', caminho, { ...opcoes, corpo }),
  delete: <T>(caminho: string, opcoes?: OpcoesRequisicao) => requisitar<T>('DELETE', caminho, opcoes),
}

/** Segmento de URL seguro (nomes de unidade como "B-304" ou "Casa 1"). */
export function seg(valor: string): string {
  return encodeURIComponent(valor)
}
