// Rótulos de tela para os valores do contrato. Uma fonte só: listas, filtros, badges e gráficos usam estes.

import type {
  AceiteRequerido,
  CategoriaChamado,
  Estado,
  OrigemSindico,
  StatusChamado,
  TipoDialogo,
  TipoDocumento,
  TipoEventoLinhaDoTempo,
} from '@/api/tipos'

/** Tons de estado disponíveis nos tokens (texto + fundo). */
export type Tom = 'neutro' | 'marca' | 'acordo' | 'pendente' | 'sem-acordo' | 'critico' | 'info'

/** Ordem do fluxo, do começo ao fim. */
export const ESTADOS: Estado[] = [
  'AGUARDANDO_REQUERIDO_ACEITAR',
  'AGUARDANDO_REQUERENTE_AVALIAR',
  'AGUARDANDO_REQUERIDO_PROPOSTA',
  'ENCERRADO_COM_ACORDO',
  'ENCERRADO_SEM_ACORDO',
]

export const ESTADOS_ABERTOS: Estado[] = [
  'AGUARDANDO_REQUERIDO_ACEITAR',
  'AGUARDANDO_REQUERENTE_AVALIAR',
  'AGUARDANDO_REQUERIDO_PROPOSTA',
]

export const ESTADOS_ENCERRADOS: Estado[] = ['ENCERRADO_COM_ACORDO', 'ENCERRADO_SEM_ACORDO']

export function estaAberto(estado: Estado): boolean {
  return ESTADOS_ABERTOS.includes(estado)
}

/** Rótulos do contrato: Aguardando resposta · Resposta em avaliação · Proposta da SophIA · Acordo · Sem acordo */
export const ROTULO_ESTADO: Record<Estado, string> = {
  AGUARDANDO_REQUERIDO_ACEITAR: 'Aguardando resposta',
  AGUARDANDO_REQUERENTE_AVALIAR: 'Resposta em avaliação',
  AGUARDANDO_REQUERIDO_PROPOSTA: 'Proposta da SophIA',
  ENCERRADO_COM_ACORDO: 'Acordo',
  ENCERRADO_SEM_ACORDO: 'Sem acordo',
}

/** Explicação curta de cada situação (dica, legenda, filtro). */
export const DESCRICAO_ESTADO: Record<Estado, string> = {
  AGUARDANDO_REQUERIDO_ACEITAR: 'A outra parte ainda não aceitou o convite nem respondeu.',
  AGUARDANDO_REQUERENTE_AVALIAR: 'A outra parte respondeu; quem abriu o diálogo está avaliando.',
  AGUARDANDO_REQUERIDO_PROPOSTA: 'A SophIA propôs um meio-termo; falta a resposta da outra parte.',
  ENCERRADO_COM_ACORDO: 'As partes chegaram a um acordo.',
  ENCERRADO_SEM_ACORDO: 'O diálogo terminou sem acordo.',
}

export const TOM_ESTADO: Record<Estado, Tom> = {
  AGUARDANDO_REQUERIDO_ACEITAR: 'pendente',
  AGUARDANDO_REQUERENTE_AVALIAR: 'pendente',
  AGUARDANDO_REQUERIDO_PROPOSTA: 'info',
  ENCERRADO_COM_ACORDO: 'acordo',
  ENCERRADO_SEM_ACORDO: 'sem-acordo',
}

export const ROTULO_TIPO_DIALOGO: Record<TipoDialogo, string> = {
  VIZINHO: 'Entre vizinhos',
  SINDICO: 'Com o síndico',
}

/** Origem do caso com o síndico, dito para o próprio síndico ("a você") ou para a ODRCon ("ao síndico"). */
export function rotuloOrigem(origem: OrigemSindico, paraOSindico = true): string {
  const quem = paraOSindico ? 'a você' : 'ao síndico'
  return origem === 'DIRECIONADO' ? `Direcionado ${quem}` : `Levado ${quem}`
}

export const DESCRICAO_ORIGEM: Record<OrigemSindico, string> = {
  DIRECIONADO: 'O morador abriu o diálogo diretamente com o síndico.',
  LEVADO: 'O morador levou ao síndico um diálogo com vizinho que terminou sem acordo.',
}

export const ROTULO_ACEITE: Record<AceiteRequerido, string> = {
  ACEITO: 'Aceitou',
  RECUSADO: 'Recusou',
  PENDENTE: 'Ainda não respondeu',
  ENCERRADO_PELA_SOPHIA: 'Encerrado pela SophIA',
}

export const TOM_ACEITE: Record<AceiteRequerido, Tom> = {
  ACEITO: 'acordo',
  RECUSADO: 'sem-acordo',
  PENDENTE: 'pendente',
  ENCERRADO_PELA_SOPHIA: 'critico',
}

export const ROTULO_EVENTO: Record<TipoEventoLinhaDoTempo, string> = {
  ABERTO: 'Diálogo aberto',
  ACEITE: 'Termo aceito',
  RESPOSTA: 'Resposta',
  PROPOSTA: 'Proposta da SophIA',
  ACORDO: 'Acordo',
  SEM_ACORDO: 'Sem acordo',
  RECUSADO: 'Convite recusado',
  ENCERRADO_PELA_SOPHIA: 'Encerrado pela SophIA',
  LEVADO_AO_SINDICO: 'Levado ao síndico',
}

export const TOM_EVENTO: Record<TipoEventoLinhaDoTempo, Tom> = {
  ABERTO: 'neutro',
  ACEITE: 'neutro',
  RESPOSTA: 'neutro',
  PROPOSTA: 'info',
  ACORDO: 'acordo',
  SEM_ACORDO: 'sem-acordo',
  RECUSADO: 'sem-acordo',
  ENCERRADO_PELA_SOPHIA: 'critico',
  LEVADO_AO_SINDICO: 'pendente',
}

export const ROTULO_STATUS_CHAMADO: Record<StatusChamado, string> = {
  aberto: 'Aberto',
  em_atendimento: 'Em atendimento',
  resolvido: 'Resolvido',
}

export const TOM_STATUS_CHAMADO: Record<StatusChamado, Tom> = {
  aberto: 'pendente',
  em_atendimento: 'info',
  resolvido: 'acordo',
}

export const ROTULO_CATEGORIA_CHAMADO: Record<CategoriaChamado, string> = {
  duvida: 'Dúvida',
  problema: 'Problema',
  regras: 'Regras do condomínio',
  cadastro: 'Cadastro',
  outro: 'Outro assunto',
}

export const ROTULO_TIPO_DOCUMENTO: Record<TipoDocumento, string> = {
  regimento: 'Regimento interno',
  estatuto: 'Estatuto',
}

/** Categorias de casos críticos (extraídas do [...] da descrição pelo servidor). */
export const ROTULO_CATEGORIA_CRITICO: Record<string, string> = {
  crime: 'Crime',
  violencia: 'Violência',
  sexual: 'Conteúdo sexual',
  risco: 'Risco à vida ou à segurança',
  discriminacao: 'Discriminação',
  recusado: 'Recusado pela SophIA',
}

export function rotuloCategoriaCritico(categoria: string): string {
  return ROTULO_CATEGORIA_CRITICO[categoria] ?? categoria
}
