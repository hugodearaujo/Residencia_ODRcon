// Formatação pt-BR no fuso de Sergipe (America/Maceio, UTC-3, sem horário de verão).
// Valores nulos ou inválidos viram "—" para a tela nunca mostrar "NaN" ou "null".

export const FUSO = 'America/Maceio'
export const LOCALE = 'pt-BR'
export const VAZIO = '—'

type DataEntrada = string | number | Date | null | undefined

const MESES_CURTOS = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez']
const MESES_LONGOS = [
  'janeiro',
  'fevereiro',
  'março',
  'abril',
  'maio',
  'junho',
  'julho',
  'agosto',
  'setembro',
  'outubro',
  'novembro',
  'dezembro',
]

const fmtData = new Intl.DateTimeFormat(LOCALE, { timeZone: FUSO, day: '2-digit', month: '2-digit', year: 'numeric' })
const fmtHora = new Intl.DateTimeFormat(LOCALE, { timeZone: FUSO, hour: '2-digit', minute: '2-digit' })
const fmtDataExtensa = new Intl.DateTimeFormat(LOCALE, { timeZone: FUSO, day: 'numeric', month: 'long', year: 'numeric' })
const fmtPartes = new Intl.DateTimeFormat('en-CA', { timeZone: FUSO, year: 'numeric', month: '2-digit', day: '2-digit' })
const fmtNumero = new Intl.NumberFormat(LOCALE)

export function paraData(valor: DataEntrada): Date | null {
  if (valor === null || valor === undefined || valor === '') return null
  const data = valor instanceof Date ? valor : new Date(valor)
  return Number.isNaN(data.getTime()) ? null : data
}

/** 06/11/2026 */
export function formatarData(valor: DataEntrada): string {
  const data = paraData(valor)
  return data ? fmtData.format(data) : VAZIO
}

/** 14:03 */
export function formatarHora(valor: DataEntrada): string {
  const data = paraData(valor)
  return data ? fmtHora.format(data) : VAZIO
}

/** 06/11/2026 às 14:03 (com espaços que não quebram: a data e a hora nunca ficam em linhas separadas) */
export function formatarDataHora(valor: DataEntrada): string {
  const data = paraData(valor)
  return data ? `${fmtData.format(data)} às ${fmtHora.format(data)}` : VAZIO
}

/** 6 de novembro de 2026 */
export function formatarDataExtensa(valor: DataEntrada): string {
  const data = paraData(valor)
  return data ? fmtDataExtensa.format(data) : VAZIO
}

/** "AAAA-MM-DD" do dia no fuso de Sergipe. */
export function diaNoFuso(valor: DataEntrada = new Date()): string | null {
  const data = paraData(valor)
  return data ? fmtPartes.format(data) : null
}

/** Mês corrente no fuso de Sergipe, no formato do contrato ("AAAA-MM"). */
export function mesAtual(agora: Date = new Date()): string {
  return (diaNoFuso(agora) ?? '').slice(0, 7)
}

/** deslocarMes("2026-01", -1) → "2025-12" */
export function deslocarMes(mes: string, delta: number): string {
  const [ano, m] = mes.split('-').map(Number)
  const total = ano * 12 + (m - 1) + delta
  const novoAno = Math.floor(total / 12)
  const novoMes = (total % 12) + 1
  return `${novoAno}-${String(novoMes).padStart(2, '0')}`
}

/** "2026-11" → "nov/2026" */
export function formatarMes(mes: string | null | undefined): string {
  if (!mes) return VAZIO
  const [ano, m] = mes.split('-').map(Number)
  if (!ano || !m || m < 1 || m > 12) return VAZIO
  return `${MESES_CURTOS[m - 1]}/${ano}`
}

/** "2026-11" → "nov" (eixos de gráfico) */
export function formatarMesCurto(mes: string | null | undefined): string {
  if (!mes) return VAZIO
  const m = Number(mes.split('-')[1])
  return m >= 1 && m <= 12 ? MESES_CURTOS[m - 1] : VAZIO
}

/** "2026-11" → "novembro de 2026" */
export function formatarMesExtenso(mes: string | null | undefined): string {
  if (!mes) return VAZIO
  const [ano, m] = mes.split('-').map(Number)
  if (!ano || !m || m < 1 || m > 12) return VAZIO
  return `${MESES_LONGOS[m - 1]} de ${ano}`
}

const MINUTO = 60_000
const HORA = 60 * MINUTO
const DIA = 24 * HORA

/** há 5 min · há 5 h · há 3 dias · há 2 meses · agora */
export function formatarRelativo(valor: DataEntrada, agora: number = Date.now()): string {
  const data = paraData(valor)
  if (!data) return VAZIO
  const diff = agora - data.getTime()
  const futuro = diff < 0
  const abs = Math.abs(diff)
  let texto: string
  if (abs < 45_000) return 'agora'
  if (abs < HORA) texto = `${Math.max(1, Math.round(abs / MINUTO))} min`
  else if (abs < DIA) texto = `${Math.floor(abs / HORA)} h`
  else if (abs < 30 * DIA) {
    const dias = Math.floor(abs / DIA)
    texto = dias === 1 ? '1 dia' : `${dias} dias`
  } else if (abs < 365 * DIA) {
    const meses = Math.floor(abs / (30 * DIA))
    texto = meses === 1 ? '1 mês' : `${meses} meses`
  } else {
    const anos = Math.floor(abs / (365 * DIA))
    texto = anos === 1 ? '1 ano' : `${anos} anos`
  }
  return futuro ? `em ${texto}` : `há ${texto}`
}

/** Dias inteiros desde a data (0 = hoje há menos de 24 h). */
export function diasDesde(valor: DataEntrada, agora: number = Date.now()): number | null {
  const data = paraData(valor)
  return data ? Math.floor((agora - data.getTime()) / DIA) : null
}

/** Horas → "45 min" · "5 h" · "1 d 4 h" · "3 d" */
export function formatarHoras(horas: number | null | undefined): string {
  if (horas === null || horas === undefined || !Number.isFinite(horas) || horas < 0) return VAZIO
  if (horas < 1) return `${Math.max(1, Math.round(horas * 60))} min`
  const totalHoras = Math.round(horas)
  if (totalHoras < 24) return `${totalHoras} h`
  const dias = Math.floor(totalHoras / 24)
  const resto = totalHoras % 24
  return resto ? `${dias} d ${resto} h` : `${dias} d`
}

/** Fração 0–1 → "73%" (null quando não há base → "—") */
export function formatarPercentual(fracao: number | null | undefined, casas = 0): string {
  if (fracao === null || fracao === undefined || !Number.isFinite(fracao)) return VAZIO
  return new Intl.NumberFormat(LOCALE, {
    style: 'percent',
    minimumFractionDigits: casas,
    maximumFractionDigits: casas,
  }).format(fracao)
}

/** 1234 → "1.234" */
export function formatarNumero(valor: number | null | undefined, casas?: number): string {
  if (valor === null || valor === undefined || !Number.isFinite(valor)) return VAZIO
  if (casas === undefined) return fmtNumero.format(valor)
  return new Intl.NumberFormat(LOCALE, { minimumFractionDigits: casas, maximumFractionDigits: casas }).format(valor)
}

/** "1 morador" · "3 moradores" */
export function pluralizar(quantidade: number, singular: string, plural: string): string {
  return `${formatarNumero(quantidade)} ${quantidade === 1 ? singular : plural}`
}

export function digitos(valor: string | null | undefined): string {
  return (valor ?? '').replace(/\D/g, '')
}

/** Telefone salvo ou digitado → "(79) 98836-1716". Aceita com ou sem 55. */
export function formatarTelefone(valor: string | null | undefined): string {
  if (!valor) return VAZIO
  let d = digitos(valor)
  if ((d.length === 12 || d.length === 13) && d.startsWith('55')) d = d.slice(2)
  if (d.length === 11) return `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}`
  if (d.length === 10) return `(${d.slice(0, 2)}) ${d.slice(2, 6)}-${d.slice(6)}`
  return valor
}

/** Máscara progressiva para campo de telefone: "(79) 98836-1716". */
export function mascararTelefone(valor: string): string {
  const d = digitos(valor).slice(0, 11)
  if (d.length === 0) return ''
  if (d.length <= 2) return `(${d}`
  if (d.length <= 6) return `(${d.slice(0, 2)}) ${d.slice(2)}`
  if (d.length <= 10) return `(${d.slice(0, 2)}) ${d.slice(2, 6)}-${d.slice(6)}`
  return `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}`
}

/** "49000000" → "49000-000" (também serve de máscara progressiva) */
export function mascararCep(valor: string): string {
  const d = digitos(valor).slice(0, 8)
  return d.length <= 5 ? d : `${d.slice(0, 5)}-${d.slice(5)}`
}

/** "12345678000190" → "12.345.678/0001-90" (também serve de máscara progressiva) */
export function mascararCnpj(valor: string): string {
  const d = digitos(valor).slice(0, 14)
  if (d.length <= 2) return d
  if (d.length <= 5) return `${d.slice(0, 2)}.${d.slice(2)}`
  if (d.length <= 8) return `${d.slice(0, 2)}.${d.slice(2, 5)}.${d.slice(5)}`
  if (d.length <= 12) return `${d.slice(0, 2)}.${d.slice(2, 5)}.${d.slice(5, 8)}/${d.slice(8)}`
  return `${d.slice(0, 2)}.${d.slice(2, 5)}.${d.slice(5, 8)}/${d.slice(8, 12)}-${d.slice(12)}`
}

/** Link do WhatsApp: linkWhatsapp("5579998150492", "Olá") */
export function linkWhatsapp(numero: string, mensagem?: string): string {
  const base = `https://wa.me/${digitos(numero)}`
  return mensagem ? `${base}?text=${encodeURIComponent(mensagem)}` : base
}

// Palavras genéricas no começo do nome de condomínio ("Condomínio Residencial", "Edifício",
// "Cond. Res."), com os conectivos entre elas ("Condomínio do Edifício").
const GENERICO_CONDOMINIO =
  /^(?:(?:condom[ií]nio|cond\.|residencial|res\.|edif[ií]cio|ed\.|conjunto|conj\.)(?:\s+(?:d[oae]s?)(?=\s))?\s+)+(?:d[oae]s?\s+)?/i

/**
 * Nome curto do condomínio, sem o genérico do começo, para onde falta espaço (rua de prédios,
 * barra do celular): "Condomínio Residencial Mirador do Imbuí" → "Mirador do Imbuí",
 * "Edifício Solar das Orquídeas" → "Solar das Orquídeas". O nome inteiro vai na dica e no
 * rótulo acessível. Se sobrar pouco ("Condomínio Residencial II"), devolve o nome inteiro.
 */
export function nomeCurto(nome: string): string {
  const inteiro = nome.trim().replace(/\s+/g, ' ')
  const curto = inteiro.replace(GENERICO_CONDOMINIO, '')
  return curto.replace(/[^\p{L}]/gu, '').length >= 3 ? curto : inteiro
}

/** "Maria José da Silva" → "MS" */
export function iniciais(nome: string | null | undefined): string {
  const partes = (nome ?? '').trim().split(/\s+/).filter(Boolean)
  if (partes.length === 0) return '?'
  const primeira = partes[0][0] ?? ''
  const ultima = partes.length > 1 ? (partes[partes.length - 1][0] ?? '') : ''
  return (primeira + ultima).toUpperCase()
}
