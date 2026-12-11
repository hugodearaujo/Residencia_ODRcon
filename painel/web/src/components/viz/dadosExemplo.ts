// Dados sintéticos da galeria (só desenvolvimento). Nomes e números inventados, gerados
// de forma determinística; ids de condomínio no padrão de demonstração (dddddddd-).

import type { BlocoPredio, CondominioLinha, PontoSerie, Predio, UnidadePredio, VisaoGeral } from '@/api/tipos'

function sorteador(semente: number) {
  let a = semente >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

interface Ajustes {
  desativadas?: string[]
  comVoce?: string[]
  semMorador?: string[]
  dialogos?: Record<string, number>
}

function unidade(
  nome: string,
  bloco: string | null,
  andar: number | null,
  final: string | null,
  sorte: () => number,
  aj: Ajustes,
): UnidadePredio {
  const ativa = !aj.desativadas?.includes(nome)
  const moradores = !ativa || aj.semMorador?.includes(nome) ? 0 : sorte() < 0.68 ? 1 + Math.floor(sorte() * 4) : 0
  const comWhatsapp = moradores === 0 ? 0 : Math.max(1, moradores - Math.floor(sorte() * 2))
  const dialogosAtivos = aj.dialogos?.[nome] ?? (ativa && moradores > 0 && sorte() < 0.09 ? 1 : 0)
  return {
    nome,
    bloco,
    andar,
    final,
    ativa,
    moradores,
    comWhatsapp,
    dialogosAtivos,
    comVoce: ativa && (aj.comVoce?.includes(nome) ?? false),
  }
}

function totais(blocos: BlocoPredio[], casas: UnidadePredio[], outras: UnidadePredio[]): Predio['totais'] {
  const todas: UnidadePredio[] = [...casas, ...outras]
  for (const b of blocos) for (const a of b.andares) for (const u of a.unidades) if (u) todas.push(u)
  const ativas = todas.filter((u) => u.ativa)
  return {
    unidades: ativas.length,
    comMorador: ativas.filter((u) => u.moradores > 0).length,
    comDialogoAtivo: ativas.filter((u) => u.dialogosAtivos > 0).length,
    comVoce: ativas.filter((u) => u.comVoce).length,
  }
}

function torre(
  nome: string | null,
  andares: number,
  finais: number,
  sorte: () => number,
  aj: Ajustes,
  inexistentes: string[] = [],
): BlocoPredio {
  const listaFinais = Array.from({ length: finais }, (_, i) => String(i + 1).padStart(2, '0'))
  return {
    nome,
    finais: listaFinais,
    andares: Array.from({ length: andares }, (_, k) => {
      const numero = andares - k
      return {
        numero,
        unidades: listaFinais.map((f) => {
          const n = `${nome ? `${nome}-` : ''}${numero}${f}`
          return inexistentes.includes(n) ? null : unidade(n, nome, numero, f, sorte, aj)
        }),
      }
    }),
  }
}

/** Torres A e B, 15 andares × 4 finais, portaria no térreo do B. */
export function predioTorres(): Predio {
  const sorte = sorteador(1203)
  const aj: Ajustes = {
    desativadas: ['A-704', 'B-1102', 'B-1101'],
    comVoce: ['A-1203', 'A-302', 'B-904'],
    semMorador: ['A-1501', 'A-1502', 'B-1503'],
    dialogos: { 'A-1203': 2, 'A-901': 1, 'B-904': 1, 'B-201': 1, 'A-302': 1 },
  }
  const blocos = [torre('A', 15, 4, sorte, aj), torre('B', 15, 4, sorte, aj, ['B-102', 'B-103'])]
  return { tipo: 'TORRES', blocos, casas: [], outras: [], totais: totais(blocos, [], []) }
}

/**
 * Três torres de 15 andares × 4 finais, com os casos com o síndico só nos blocos B e C: numa
 * moldura estreita, a fachada tem de abrir já no bloco B (o A não tem caso).
 */
export function predioTresBlocos(): Predio {
  const sorte = sorteador(2026)
  const aj: Ajustes = {
    comVoce: ['B-502', 'C-902', 'C-101'],
    dialogos: { 'B-502': 1, 'C-902': 1, 'C-101': 1, 'A-1304': 1, 'C-1003': 1 },
  }
  const blocos = [torre('A', 15, 4, sorte, aj), torre('B', 15, 4, sorte, aj), torre('C', 15, 4, sorte, aj)]
  return { tipo: 'TORRES', blocos, casas: [], outras: [], totais: totais(blocos, [], []) }
}

/** Torre única sem bloco (sem placa), 8 andares × 6 finais, muitos casos com o síndico. */
export function predioMuitosComVoce(): Predio {
  const sorte = sorteador(77)
  const aj: Ajustes = {
    comVoce: ['801', '803', '702', '706', '604', '501', '505', '402', '303', '306', '204', '101'],
    dialogos: { '801': 1, '702': 2, '505': 1, '306': 1, '204': 3 },
    semMorador: ['706', '303'],
  }
  const blocos = [torre(null, 8, 6, sorte, aj)]
  return { tipo: 'TORRES', blocos, casas: [], outras: [], totais: totais(blocos, [], []) }
}

/** Condomínio de 40 casas. */
export function predioCasas(): Predio {
  const sorte = sorteador(40)
  const aj: Ajustes = {
    desativadas: ['Casa 17'],
    comVoce: ['Casa 3', 'Casa 22', 'Casa 38'],
    dialogos: { 'Casa 3': 1, 'Casa 9': 1, 'Casa 22': 2, 'Casa 30': 1, 'Casa 31': 1 },
  }
  const casas = Array.from({ length: 40 }, (_, i) => unidade(`Casa ${i + 1}`, null, null, null, sorte, aj))
  return { tipo: 'CASAS', blocos: [], casas, outras: [], totais: totais([], casas, []) }
}

/** Misto: um bloco baixo, casas e unidades fora do padrão. */
export function predioMisto(): Predio {
  const sorte = sorteador(9)
  const aj: Ajustes = { comVoce: ['C-302', 'Casa 4', 'Loja 2'], dialogos: { 'C-302': 1, 'Loja 2': 1 } }
  const blocos = [torre('C', 4, 3, sorte, aj)]
  const casas = Array.from({ length: 12 }, (_, i) => unidade(`Casa ${i + 1}`, null, null, null, sorte, aj))
  const outras = ['Loja 1', 'Loja 2', 'Sobreloja', 'Cobertura 01'].map((n) => unidade(n, null, null, null, sorte, aj))
  return { tipo: 'MISTO', blocos, casas, outras, totais: totais(blocos, casas, outras) }
}

export function predioVazio(): Predio {
  return {
    tipo: 'TORRES',
    blocos: [],
    casas: [],
    outras: [],
    totais: { unidades: 0, comMorador: 0, comDialogoAtivo: 0, comVoce: 0 },
  }
}

const CONDOMINIOS: [string, string, number, number | null, number, string[]][] = [
  ['Residencial Jardim das Acácias', 'Aracaju', 120, 0.62, 14, []],
  ['Edifício Mirante do Sol', 'Aracaju', 64, 0.81, 9, []],
  ['Condomínio Vila Serena', 'Nossa Senhora do Socorro', 40, 0.38, 3, ['Adesão abaixo de 40%']],
  ['Torres do Atalaia', 'Aracaju', 480, 0.55, 41, ['Casos esperando o síndico há mais de 5 dias']],
  ['Residencial Parque dos Cajueiros', 'São Cristóvão', 96, 0, 0, ['Sem diálogos há 30 dias', 'Adesão abaixo de 40%']],
  ['Edifício Porto Coqueiral', 'Aracaju', 32, 0.97, 4, []],
  ['Condomínio Recanto Verde', 'Itabaiana', 210, 0.44, 12, ['Acordo abaixo de 50% em 90 dias']],
  ['Edifício Solar das Mangabeiras com um nome bem comprido para testar', 'Aracaju', 56, 0.7, 6, []],
  [
    'Residencial Ilha de Santa Luzia',
    'Barra dos Coqueiros',
    150,
    0.29,
    8,
    ['Adesão abaixo de 40%', 'Chamado sem resposta há mais de 48 h'],
  ],
  ['Condomínio Morada do Rio', 'Estância', 24, 1, 2, []],
  ['Edifício Novo Horizonte', 'Aracaju', 300, 0.66, 27, []],
  ['Residencial Lagoa Azul', 'Lagarto', 0, null, 0, []],
]

export function condominiosExemplo(): CondominioLinha[] {
  return CONDOMINIOS.map(([nome, cidade, unidades, adesao, dialogos30d, motivos], i) => ({
    id: `dddddddd-0000-4000-8000-${String(i + 1).padStart(12, '0')}`,
    nome,
    cidade,
    uf: 'SE',
    // Um sem a marca, para a galeria mostrar o frasco da demonstração ao lado de um prédio sem ele.
    demo: i !== 1,
    desde: '2025-03-10T09:00:00-03:00',
    unidades,
    moradores: Math.round(unidades * (adesao ?? 0) * 1.6),
    adesao,
    dialogos30d,
    por100Unidades30d: unidades > 0 ? (dialogos30d / unidades) * 100 : null,
    taxaAcordo90d: dialogos30d > 0 ? [0.71, 0.8, 0.5, 0.62, 0.43, 0.75][i % 6] : null,
    aguardandoSindico: motivos.some((m) => m.startsWith('Casos esperando')) ? 4 : i % 4 === 0 ? 1 : 0,
    chamadosAbertos: motivos.some((m) => m.startsWith('Chamado')) ? 1 : 0,
    sindicos: [{ userId: `u-${i}`, nome: 'Síndico de demonstração' }],
    ultimoAcessoSindico: '2026-11-03T18:20:00-03:00',
    motivosAtencao: motivos,
  }))
}

export const serieSeisMeses: PontoSerie[] = [
  { mes: '2026-06', abertos: 9, acordos: 5, semAcordo: 2 },
  { mes: '2026-07', abertos: 12, acordos: 7, semAcordo: 3 },
  { mes: '2026-08', abertos: 7, acordos: 6, semAcordo: 1 },
  { mes: '2026-09', abertos: 0, acordos: 2, semAcordo: 0 },
  { mes: '2026-10', abertos: 10, acordos: 4, semAcordo: 4 },
  { mes: '2026-11', abertos: 13, acordos: 8, semAcordo: 2, parcial: true },
]

export const serieOitoMesesViradaDeAno: PontoSerie[] = [
  { mes: '2025-10', abertos: 58, acordos: 31, semAcordo: 14 },
  { mes: '2025-11', abertos: 64, acordos: 38, semAcordo: 12 },
  { mes: '2025-12', abertos: 41, acordos: 30, semAcordo: 9 },
  { mes: '2026-01', abertos: 0, acordos: 0, semAcordo: 0 },
  { mes: '2026-02', abertos: 72, acordos: 35, semAcordo: 18 },
  { mes: '2026-03', abertos: 88, acordos: 47, semAcordo: 20 },
  { mes: '2026-04', abertos: 95, acordos: 52, semAcordo: 17 },
  { mes: '2026-05', abertos: 103, acordos: 61, semAcordo: 22 },
]

export const serieUmMes: PontoSerie[] = [{ mes: '2026-11', abertos: 3, acordos: 1, semAcordo: 0, parcial: true }]

export const funilExemplo: VisaoGeral['funil'] = { abertos: 64, responderam: 49, chegaramAProposta: 21, acordos: 30 }
export const funilVazio: VisaoGeral['funil'] = { abertos: 0, responderam: 0, chegaramAProposta: 0, acordos: 0 }
