// Gerador de unidades (torres, casas ou lista), igual ao do servidor (CondominiosService.gerar),
// e a leitura dos nomes em fachada (PredioService), para a prévia do prédio antes de salvar.

import type { BlocoPredio, GeradorUnidades, Predio, TipoUnidade, UnidadePredio } from '@/api/tipos'
import { formatarNumero } from '@/lib/formato'

export type ModoGerador = GeradorUnidades['modo']

/** Limites da tela (e do servidor): blocos de A a Z; casas, um condomínio horizontal grande. */
export const MAX_BLOCOS = 26
export const MAX_CASAS = 300

/** Valor da escolha "Personalizado": a quantidade vem do campo digitado. */
export const OUTRO = 'outro'

/** Valores dos campos como estão na tela, para controles controlados. */
export interface EntradaGerador {
  modo: ModoGerador
  /** Atalho escolhido ('0' = sem blocos, '1'…'4') ou OUTRO (vale `blocosOutro`). */
  blocos: string
  blocosOutro: string
  /** Nome de cada bloco, na ordem; vazio fica com a letra da posição (A, B, C…). */
  nomesBlocos: string[]
  andares: string
  unidadesPorAndar: string
  /** Atalho escolhido ou OUTRO (vale `casasOutro`); '' enquanto nada foi escolhido. */
  casas: string
  casasOutro: string
  /** Número de cada casa, na ordem; vazio fica com a posição (1, 2, 3…). */
  numerosCasas: string[]
  lista: string
}

export const ENTRADA_INICIAL: EntradaGerador = {
  modo: 'TORRES',
  blocos: '0',
  blocosOutro: '',
  nomesBlocos: [],
  andares: '',
  unidadesPorAndar: '',
  casas: '',
  casasOutro: '',
  numerosCasas: [],
  lista: '',
}

export type CampoGerador =
  | 'blocos'
  | 'nomesBlocos'
  | 'andares'
  | 'unidadesPorAndar'
  | 'casas'
  | 'numerosCasas'
  | 'lista'
  | 'total'
export type ErrosGerador = Partial<Record<CampoGerador, string>>

export interface ResultadoGerador {
  /** Pronto para enviar; null enquanto faltar algo ou houver erro. */
  gerador: GeradorUnidades | null
  nomes: string[]
  /** Tipo para o cadastro de unidades em lote (lista: escolhido por quem cadastra). */
  tipo: TipoUnidade | null
  /** Erros de valores preenchidos (mostrados na hora). */
  erros: ErrosGerador
  /** Campos obrigatórios vazios (mostrados depois de tentar salvar). */
  faltando: ErrosGerador
  /** Lista: nomes repetidos que foram ignorados. */
  repetidos: number
  blocos: string[]
  /** Quantas caixas de nome mostrar (0 enquanto a quantidade não vale). */
  quantidadeBlocos: number
  quantidadeCasas: number
  /** Posições das caixas com nome inválido ou repetido. */
  blocosInvalidos: number[]
  casasInvalidas: number[]
  /** Casas: algum número foi digitado (senão, de 1 a N). */
  numeracaoPropria: boolean
  /** Máximo de casas de uma vez (300, ou menos se o limite de unidades for menor). */
  limiteCasas: number
}

const BLOCO = /^[A-Z0-9]{1,3}$/
const NUMERO_CASA = /^\d{1,4}[A-Z]?$/

/** A letra de cada posição: 0 → A … 25 → Z. */
export function letraDoBloco(i: number): string {
  return String.fromCharCode(65 + i)
}

/** "1º", "2º"… (masculino) ou "1ª", "2ª"… (feminino). */
export function ordinal(i: number, feminino = false): string {
  return `${i + 1}${feminino ? 'ª' : 'º'}`
}

function inteiro(texto: string): number | null {
  const t = texto.trim()
  return /^\d{1,6}$/.test(t) ? Number(t) : null
}

/** Nomes da lista como o servidor lê: sem espaços sobrando, sem repetidos (maiúsculas não contam). */
export function lerLista(texto: string): { nomes: string[]; repetidos: number; longo: string | null } {
  const vistos = new Map<string, string>()
  let repetidos = 0
  let longo: string | null = null
  for (const linha of texto.split('\n')) {
    const nome = linha.trim().replace(/\s+/g, ' ')
    if (!nome) continue
    if (nome.length > 40 && !longo) longo = nome
    const chave = nome.toLowerCase()
    if (vistos.has(chave)) repetidos++
    else vistos.set(chave, nome)
  }
  return { nomes: [...vistos.values()], repetidos, longo }
}

/** Quantidade escolhida num atalho ou digitada em "Personalizado"; null enquanto não vale. */
function lerQuantidade(
  escolha: string,
  digitada: string,
  minimo: number,
  maximo: number,
  textos: { falta: string; faixa: string },
  campo: CampoGerador,
  erros: ErrosGerador,
  faltando: ErrosGerador,
): number | null {
  if (escolha === '') {
    faltando[campo] = textos.falta
    return null
  }
  if (escolha !== OUTRO) return Number(escolha)
  const n = inteiro(digitada)
  if (!digitada.trim()) faltando[campo] = textos.falta
  else if (n === null || n < minimo || n > maximo) erros[campo] = textos.faixa
  else return n
  return null
}

interface Caixas {
  nomes: string[]
  invalidas: number[]
  erro?: string
}

/**
 * Lê as caixas de nome: vazia fica com o padrão da posição; o que foi digitado vai em
 * maiúsculas e precisa seguir o formato; nomes repetidos marcam a caixa de baixo.
 */
function lerCaixas(
  valores: string[],
  quantidade: number,
  padrao: (i: number) => string,
  formato: RegExp,
  textos: { formato: (i: number) => string; repetido: (nome: string, antes: number, i: number) => string },
): Caixas {
  const nomes: string[] = []
  const invalidas: number[] = []
  const mensagens: string[] = []
  const vistos = new Map<string, number>()
  for (let i = 0; i < quantidade; i++) {
    const digitado = (valores[i] ?? '').trim().toUpperCase()
    const nome = digitado || padrao(i)
    if (digitado && !formato.test(digitado)) {
      invalidas.push(i)
      mensagens.push(textos.formato(i))
      continue
    }
    const antes = vistos.get(nome)
    if (antes !== undefined) {
      invalidas.push(i)
      mensagens.push(textos.repetido(nome, antes, i))
    } else vistos.set(nome, i)
    nomes.push(nome)
  }
  const outras = mensagens.length - 1
  const erro = mensagens.length
    ? `${mensagens[0]}${outras > 0 ? ` E mais ${outras === 1 ? '1 caixa' : `${outras} caixas`} para conferir.` : ''}`
    : undefined
  return { nomes, invalidas, erro }
}

/**
 * Interpreta os campos. `maximo`: 5.000 no cadastro do condomínio, 2.000 por vez ao
 * acrescentar unidades. `tipoLista`: o tipo escolhido no modo lista (acréscimo de unidades).
 */
export function interpretarGerador(
  e: EntradaGerador,
  maximo = 5000,
  tipoLista: TipoUnidade | null = null,
): ResultadoGerador {
  const erros: ErrosGerador = {}
  const faltando: ErrosGerador = {}
  const limite = `No máximo ${formatarNumero(maximo)} unidades de uma vez.`
  const teto = Math.min(MAX_CASAS, maximo)
  const vazio = {
    quantidadeBlocos: 0,
    quantidadeCasas: 0,
    blocosInvalidos: [],
    casasInvalidas: [],
    numeracaoPropria: false,
    limiteCasas: teto,
  }

  if (e.modo === 'TORRES') {
    const qtdBlocos =
      lerQuantidade(
        e.blocos,
        e.blocosOutro,
        1,
        MAX_BLOCOS,
        { falta: 'Informe quantos blocos.', faixa: `Informe de 1 a ${MAX_BLOCOS} blocos.` },
        'blocos',
        erros,
        faltando,
      ) ?? 0
    const caixas = lerCaixas(e.nomesBlocos, qtdBlocos, letraDoBloco, BLOCO, {
      formato: (i) => `No ${ordinal(i)} bloco, use só letras e números, até 3.`,
      repetido: (nome, antes, i) => `O nome ${nome} está no ${ordinal(antes)} e no ${ordinal(i)} bloco.`,
    })
    if (caixas.erro) erros.nomesBlocos = caixas.erro
    const blocos = caixas.nomes
    const andares = inteiro(e.andares)
    if (!e.andares.trim()) faltando.andares = 'Informe quantos andares.'
    else if (andares === null || andares < 1 || andares > 99) erros.andares = 'Informe de 1 a 99 andares.'
    const porAndar = inteiro(e.unidadesPorAndar)
    if (!e.unidadesPorAndar.trim()) faltando.unidadesPorAndar = 'Informe quantas unidades por andar.'
    else if (porAndar === null || porAndar < 1 || porAndar > 99) erros.unidadesPorAndar = 'Informe de 1 a 99 unidades por andar.'
    const blocosOk = !erros.blocos && !faltando.blocos && !erros.nomesBlocos
    const ok = blocosOk && !erros.andares && !erros.unidadesPorAndar && andares && porAndar
    const total = ok ? Math.max(1, blocos.length) * andares * porAndar : 0
    if (total > maximo) erros.total = limite
    const nomes: string[] = []
    if (ok && total <= maximo) {
      for (const bloco of blocos.length ? blocos : [null]) {
        for (let a = 1; a <= andares; a++) {
          for (let u = 1; u <= porAndar; u++) {
            const base = `${a}${String(u).padStart(2, '0')}`
            nomes.push(bloco ? `${bloco}-${base}` : base)
          }
        }
      }
    }
    const pronto = nomes.length > 0 && Object.keys(erros).length === 0
    return {
      ...vazio,
      gerador: pronto && andares && porAndar ? { modo: 'TORRES', blocos, andares, unidadesPorAndar: porAndar } : null,
      nomes,
      tipo: 'Apartamento',
      erros,
      faltando,
      repetidos: 0,
      blocos,
      quantidadeBlocos: qtdBlocos,
      blocosInvalidos: caixas.invalidas,
    }
  }

  if (e.modo === 'CASAS') {
    const qtdCasas =
      lerQuantidade(
        e.casas,
        e.casasOutro,
        1,
        teto,
        { falta: 'Escolha quantas casas.', faixa: `Informe de 1 a ${formatarNumero(teto)} casas.` },
        'casas',
        erros,
        faltando,
      ) ?? 0
    const caixas = lerCaixas(e.numerosCasas, qtdCasas, (i) => String(i + 1), NUMERO_CASA, {
      formato: (i) => `Na ${ordinal(i, true)} casa, use o número, com uma letra no fim se precisar (ex.: 12 ou 12A).`,
      repetido: (numero, antes, i) => `O número ${numero} está na ${ordinal(antes, true)} e na ${ordinal(i, true)} casa.`,
    })
    if (caixas.erro) erros.numerosCasas = caixas.erro
    const pronto = qtdCasas > 0 && !erros.casas && !erros.numerosCasas
    const numeros = pronto ? caixas.nomes : []
    const propria = numeros.some((n, i) => n !== String(i + 1))
    return {
      ...vazio,
      gerador: pronto ? { modo: 'CASAS', quantidade: numeros.length, ...(propria ? { numeros } : {}) } : null,
      nomes: numeros.map((n) => `Casa ${n}`),
      tipo: 'Casa',
      erros,
      faltando,
      repetidos: 0,
      blocos: [],
      quantidadeCasas: qtdCasas,
      casasInvalidas: caixas.invalidas,
      numeracaoPropria: propria,
    }
  }

  const { nomes, repetidos, longo } = lerLista(e.lista)
  if (longo) erros.lista = `O nome "${longo.slice(0, 20)}…" passa de 40 caracteres.`
  else if (nomes.length > maximo) erros.lista = limite
  if (nomes.length === 0) faltando.lista = 'Escreva as unidades, uma por linha.'
  const pronto = nomes.length > 0 && !erros.lista
  return {
    ...vazio,
    gerador: pronto ? { modo: 'LISTA', nomes } : null,
    nomes: erros.lista ? [] : nomes,
    tipo: tipoLista,
    erros,
    faltando,
    repetidos,
    blocos: [],
  }
}

// ───────────── Leitura dos nomes em fachada (mesmas regras do servidor) ─────────────

const APARTAMENTO = /^(?:(?:apto?|apartamento)\s*)?(?:([a-z0-9]{1,3})\s*[-/ ]\s*)?(\d{1,2})(\d{2})$/i
const CASA = /^(casa|lote)\s*(\d+)/i

function natural(a: string, b: string): number {
  return a.localeCompare(b, 'pt-BR', { numeric: true, sensitivity: 'base' })
}

function unidadeNova(nome: string, bloco: string | null, andar: number | null, final: string | null): UnidadePredio {
  return { nome, bloco, andar, final, ativa: true, moradores: 0, comWhatsapp: 0, dialogosAtivos: 0, comVoce: false }
}

/** O prédio que esses nomes vão desenhar depois de salvos (sem moradores ainda: janelas apagadas). */
export function predioDosNomes(nomes: string[]): Predio {
  const porBloco = new Map<string | null, { nome: string; andar: number; final: string }[]>()
  const casas: { u: UnidadePredio; numero: number }[] = []
  const outras: UnidadePredio[] = []

  for (const original of nomes) {
    const nome = original.trim()
    const casa = CASA.exec(nome)
    if (casa) {
      casas.push({ u: unidadeNova(nome, null, null, null), numero: Number(casa[2]) })
      continue
    }
    const apto = APARTAMENTO.exec(nome)
    if (apto) {
      const bloco = apto[1] ? apto[1].toUpperCase() : null
      const lista = porBloco.get(bloco) ?? []
      lista.push({ nome, andar: Number(apto[2]), final: apto[3] })
      porBloco.set(bloco, lista)
      continue
    }
    outras.push(unidadeNova(nome, null, null, null))
  }

  const chaves = [...porBloco.keys()].sort((a, b) => (a === null ? -1 : b === null ? 1 : natural(a, b)))
  const blocos: BlocoPredio[] = chaves.map((bloco) => {
    const lista = (porBloco.get(bloco) ?? []).sort((a, b) => natural(a.nome, b.nome))
    const finais = [...new Set(lista.map((u) => u.final))].sort((a, b) => Number(a) - Number(b))
    const andaresUsados = lista.map((u) => u.andar)
    const min = Math.min(...andaresUsados)
    const max = Math.max(...andaresUsados)
    const lugar = new Map<string, UnidadePredio>()
    for (const u of lista) {
      const chave = `${u.andar}|${u.final}`
      if (lugar.has(chave)) outras.push(unidadeNova(u.nome, null, null, null))
      else lugar.set(chave, unidadeNova(u.nome, bloco, u.andar, u.final))
    }
    const andares = []
    for (let a = max; a >= min; a--) {
      andares.push({ numero: a, unidades: finais.map((f) => lugar.get(`${a}|${f}`) ?? null) })
    }
    return { nome: bloco, finais, andares }
  })

  casas.sort((a, b) => a.numero - b.numero || natural(a.u.nome, b.u.nome))
  outras.sort((a, b) => natural(a.nome, b.nome))
  const total = nomes.length
  return {
    tipo: casas.length && blocos.length ? 'MISTO' : casas.length ? 'CASAS' : 'TORRES',
    blocos,
    casas: casas.map((c) => c.u),
    outras,
    totais: { unidades: total, comMorador: 0, comDialogoAtivo: 0, comVoce: 0 },
  }
}

/** "A-101, A-102, A-103 … B-1504": amostra curta dos nomes. */
export function amostraNomes(nomes: string[], inicio = 6, fim = 2): string {
  if (nomes.length <= inicio + fim + 1) return nomes.join(', ')
  return `${nomes.slice(0, inicio).join(', ')} … ${nomes.slice(-fim).join(', ')}`
}

/** Erros do servidor no gerador ("unidades.andares", "nomes"…) nos campos da tela. */
export function errosDoServidorNoGerador(campos: Record<string, string>): ErrosGerador {
  const mapa: Record<string, CampoGerador> = {
    'unidades.blocos': 'nomesBlocos',
    'unidades.andares': 'andares',
    'unidades.unidadesPorAndar': 'unidadesPorAndar',
    'unidades.quantidade': 'casas',
    'unidades.numeros': 'numerosCasas',
    'unidades.nomes': 'lista',
    nomes: 'lista',
    'unidades.modo': 'total',
    unidades: 'total',
  }
  const erros: ErrosGerador = {}
  for (const [chave, mensagem] of Object.entries(campos)) {
    const campo = mapa[chave]
    if (campo) erros[campo] = mensagem
  }
  return erros
}

export const CAMPOS_SERVIDOR_GERADOR = [
  'unidades.blocos',
  'unidades.andares',
  'unidades.unidadesPorAndar',
  'unidades.quantidade',
  'unidades.numeros',
  'unidades.nomes',
  'nomes',
  'unidades.modo',
  'unidades',
]
