// Tipos do contrato da API (docs/contrato-api.md). Nomes de campos idênticos ao contrato:
// se o contrato mudar, este arquivo muda junto.

// ───────────────────────── Tipos comuns ─────────────────────────

export type Area = 'sindico' | 'odrcon'

export type Estado =
  | 'AGUARDANDO_REQUERIDO_ACEITAR' // vizinho (ou síndico) ainda não aceitou/respondeu
  | 'AGUARDANDO_REQUERENTE_AVALIAR' // respondeu; quem reclamou está avaliando
  | 'AGUARDANDO_REQUERIDO_PROPOSTA' // a SophIA propôs um meio-termo; falta o requerido
  | 'ENCERRADO_COM_ACORDO'
  | 'ENCERRADO_SEM_ACORDO'

export type TipoDialogo = 'VIZINHO' | 'SINDICO'

/** LEVADO = aberto até 3 dias depois de um diálogo sem acordo do mesmo morador */
export type OrigemSindico = 'DIRECIONADO' | 'LEVADO'

export type StatusChamado = 'aberto' | 'em_atendimento' | 'resolvido'

export type CategoriaChamado = 'duvida' | 'problema' | 'regras' | 'cadastro' | 'outro'

export interface CondominioResumo {
  id: string
  nome: string
  cidade: string | null
  uf: string | null
  demo: boolean
}

export interface Pagina<T> {
  itens: T[]
  total: number
  pagina: number
  tamanho: number
}

/** Corpo de erro: { erro, campos } */
export interface CorpoErro {
  erro: string
  campos?: Record<string, string>
}

// ───────────────────────── Autenticação e conta ─────────────────────────

export interface Sessao {
  usuario: { id: string; nome: string; email: string; telefone: string | null }
  area: Area
  condominios: CondominioResumo[] // só na área do síndico; vazio na ODRCon
  ultimoAcessoAnterior: string | null // painel.visitas.anterior_em, para marcar o que é novo
}

export interface Conta {
  id: string
  nome: string
  email: string
  telefone: string | null
}

export interface ConfigPublica {
  suporteWhatsapp: string // "5579998150492"
  suporteWhatsappExibicao: string // "(79) 99815-0492"
}

export interface LoginEntrada {
  email: string
  senha: string
  area: Area
}

/** POST /api/auth/esqueci-senha → 202 (sempre, exista a conta ou não) */
export interface EsqueciSenhaEntrada {
  email: string
  area: Area
}

/** POST /api/auth/redefinir-senha/conferir → 200 | 410 (link expirado, usado ou inexistente) */
export interface LinkRedefinicao {
  email: string
  area: Area
}

/** POST /api/auth/redefinir-senha → Sessao (já entra) | 204 (sem acesso à área) | 400 | 410 */
export interface RedefinirSenhaEntrada {
  token: string
  novaSenha: string // 8 a 72 caracteres
}

export interface TrocaSenhaEntrada {
  senhaAtual: string
  novaSenha: string // mín. 8 caracteres
}

export interface ContaEntrada {
  nome: string
  telefone: string | null
}

// ───────────────────────── Área do síndico ─────────────────────────

export interface Contagens {
  abertos: number
  acordos: number
  semAcordo: number
  direcionadosAoSindico: number
  levadosAoSindico: number
  taxaAcordo: number | null // acordos / encerrados no mês
  tempoMedianoAcordoHoras: number | null
}

export interface PontoSerie {
  mes: string
  abertos: number
  acordos: number
  semAcordo: number
  /**
   * true no mês em curso (America/Maceio): contado só até agora. O servidor sempre manda;
   * opcional aqui só para os dados de exemplo da galeria.
   */
  parcial?: boolean
}

export interface Adesao {
  unidades: number
  unidadesComMorador: number
  moradores: number
  moradoresComWhatsapp: number
  moradoresQueUsaram: number
}

/** Com que trecho do mês anterior `mesAnterior` foi contado. */
export interface Comparacao {
  /** `mes` é o mês em curso: o anterior vai só até o mesmo dia e hora de agora. */
  parcial: boolean
  /** Pronto para "vs. …": "1 a 6 de outubro" | "1º de outubro" | "outubro" (mês inteiro). */
  rotulo: string
}

export interface ResumoSindico {
  mes: string
  mesAtual: Contagens // o mês `mes` (no mês em curso, até agora)
  mesAnterior: Contagens // o trecho do mês anterior descrito em `comparacao`
  comparacao: Comparacao
  emAndamento: number // abertos agora, de qualquer mês
  comVoce: { total: number; maisAntigoDesde: string | null } // vez do síndico
  serie: PontoSerie[] // 6 meses até `mes`; o mês em curso vem com parcial: true
  adesao: Adesao
  criticos: { mes: number; ultimos90Dias: number }
  chamados: { abertos: number; naoLidos: number }
  novidades: { desde: string | null; dialogosNovos: number; encerradosDesde: number; respostasSuporte: number }
}

export type VezDe = 'SINDICO' | 'MORADOR'

export interface ItemComVoce {
  id: string
  origem: OrigemSindico
  estado: Estado
  vezDe: VezDe | null // null quando encerrado
  abertoEm: string
  atualizadoEm: string
  unidadeRequerente: string | null
  nomeRequerente: string
  descricao: string // o síndico é parte: pode ler
  casoOrigemId: string | null // LEVADO: o diálogo sem acordo que originou
}

export type AceiteRequerido = 'ACEITO' | 'RECUSADO' | 'PENDENTE' | 'ENCERRADO_PELA_SOPHIA'

export interface AceiteResumo {
  requerente: 'ACEITO'
  requerenteEm: string
  requerido: AceiteRequerido
  requeridoEm: string | null
}

export interface DialogoLinha {
  id: string
  tipo: TipoDialogo
  origem: OrigemSindico | null
  estado: Estado
  abertoEm: string
  encerradoEm: string | null
  atualizadoEm: string
  unidadeRequerente: string | null
  unidadeRequerida: string | null // null quando é com o síndico
  sindicoEParte: boolean
  aceite: AceiteResumo
  temTermoAcordo: boolean
  novo: boolean // aberto ou encerrado depois de ultimoAcessoAnterior
}

export type TipoEventoLinhaDoTempo =
  | 'ABERTO'
  | 'ACEITE'
  | 'RESPOSTA'
  | 'PROPOSTA'
  | 'ACORDO'
  | 'SEM_ACORDO'
  | 'RECUSADO'
  | 'ENCERRADO_PELA_SOPHIA'
  | 'LEVADO_AO_SINDICO'

export interface EventoLinhaDoTempo {
  tipo: TipoEventoLinhaDoTempo
  em: string
  texto: string // descritivo e sem conteúdo ("O Apto 204 aceitou o termo e respondeu")
}

export interface MensagemDialogo {
  autor: 'VOCE' | 'MORADOR'
  unidade: string | null
  texto: string
  em: string
}

export interface ConteudoDialogo {
  descricao: string
  proposta: string | null
  mensagens: MensagemDialogo[]
}

export interface DialogoDetalhe extends DialogoLinha {
  termoAceite: { versao: string; texto: string[] } // os 6 itens
  linhaDoTempo: EventoLinhaDoTempo[]
  termoAcordo: string | null // documento_final, só com ENCERRADO_COM_ACORDO
  conteudo: ConteudoDialogo | null // só quando sindicoEParte
  casoOrigemId: string | null
  levadoAoSindicoId: string | null // diálogo sem acordo que depois foi levado ao síndico
}

export interface FiltrosDialogos {
  estado?: Estado | Estado[] // vários viram "A,B"
  tipo?: TipoDialogo
  mes?: string // "AAAA-MM"
  unidade?: string
  pagina?: number
  tamanho?: number
}

export interface UnidadePredio {
  nome: string
  bloco: string | null
  andar: number | null
  final: string | null
  ativa: boolean
  moradores: number
  comWhatsapp: number
  dialogosAtivos: number // diálogos em andamento em que a unidade é parte
  comVoce: boolean // a unidade tem caso aguardando o síndico
}

export interface AndarPredio {
  numero: number
  unidades: (UnidadePredio | null)[] // alinhadas a `finais` (null = não existe)
}

export interface BlocoPredio {
  nome: string | null
  finais: string[]
  andares: AndarPredio[] // do mais alto ao mais baixo
}

export interface Predio {
  tipo: 'TORRES' | 'CASAS' | 'MISTO'
  blocos: BlocoPredio[]
  casas: UnidadePredio[]
  outras: UnidadePredio[]
  totais: { unidades: number; comMorador: number; comDialogoAtivo: number; comVoce: number }
}

export interface MoradorLinha {
  userId: string
  nome: string
  telefone: string | null
  unidades: string[]
  usouSophia: boolean
  ultimoDialogoEm: string | null
  temLogin: boolean // existe em auth.users (entra no portal)
}

export interface FiltrosMoradores {
  busca?: string
  unidade?: string
}

export interface MoradorNovo {
  nome: string
  unidade: string
  telefone: string
}

export interface MoradorEdicao {
  nome: string
  telefone: string
}

export type TipoUnidade = 'Apartamento' | 'Casa' | 'Outro'

/** Linha de GET .../unidades (o tipo vem como texto do banco) */
export interface UnidadeLinha {
  nome: string
  tipo: string
  ativa: boolean
  moradores: number
}

export interface UnidadesNovas {
  nomes: string[]
  tipo: TipoUnidade
}

export type TipoDocumento = 'regimento' | 'estatuto'

export interface Documento {
  id: string
  tipo: TipoDocumento
  titulo: string
  versao: number
  ativo: boolean
  dataVigencia: string | null
  conteudo: string
  atualizadoEm: string
}

export interface DocumentoNovo {
  tipo: TipoDocumento
  titulo: string
  conteudo: string
  dataVigencia: string | null
}

export interface CondominioDados {
  id: string
  nome: string
  cnpj: string | null
  endereco: string
  rua: string | null
  numero: string | null
  bairro: string | null
  cidade: string | null
  estado: string | null
  cep: string | null
  telefone: string
  email: string | null
  responsavel: string
  criadoEm: string
  demo: boolean
}

/** PUT .../dados do síndico (nome e CNPJ só a ODRCon altera) */
export interface CondominioDadosEdicao {
  endereco: string
  rua: string | null
  numero: string | null
  bairro: string | null
  cidade: string | null
  estado: string | null
  cep: string | null
  telefone: string
  email: string | null
  responsavel: string
}

export interface ChamadoLinha {
  id: string
  condominio: CondominioResumo
  assunto: string
  categoria: CategoriaChamado
  status: StatusChamado
  abertoEm: string
  atualizadoEm: string
  ultimaMensagemDe: 'sindico' | 'odrcon'
  naoLido: boolean // para quem pergunta (síndico ou ODRCon)
  semRespostaHaHoras: number | null // última mensagem é do síndico e não resolvido: horas desde ela
}

export interface MensagemChamado {
  id: string
  autorPapel: 'sindico' | 'odrcon'
  autorNome: string
  mensagem: string
  em: string
}

export interface ChamadoDetalhe extends ChamadoLinha {
  abertoPor: { nome: string; email: string }
  resolvidoEm: string | null
  mensagens: MensagemChamado[]
}

export interface ChamadoNovo {
  assunto: string
  categoria: CategoriaChamado
  mensagem: string
}

export interface MensagemNova {
  mensagem: string
}

// ───────────────────────── Área da ODRCon ─────────────────────────

export type PeriodoDias = 7 | 30 | 90

export interface CriticosPorCategoria {
  total: number
  porCategoria: { categoria: string; total: number }[]
}

export interface ItemAtencao {
  condominioId: string
  nome: string
  demo: boolean
  motivos: string[]
}

export interface VisaoGeral {
  periodoDias: number
  carteira: { condominios: number; unidades: number; moradores: number; moradoresComWhatsapp: number; adesao: number | null }
  uso: { dialogos: number; dialogosPeriodoAnterior: number; por100Unidades: number | null; moradoresAtivos: number }
  resultado: {
    encerrados: number
    acordos: number
    taxaAcordo: number | null
    taxaAcordoPeriodoAnterior: number | null
    acordoNaPrimeiraRodada: number | null // fração dos acordos sem proposta da SophIA
    taxaAceiteConvite: number | null // requerido respondeu / requerido decidiu
    tempoMedianoAcordoHoras: number | null
  }
  sindico: { direcionados: number; levados: number; aguardandoSindico: number; aguardandoMaisDe5Dias: number }
  criticos: CriticosPorCategoria
  suporte: { abertos: number; naoLidos: number; semRespostaMaisDe48h: number }
  serie: PontoSerie[] // 8 meses até o atual (parcial: true)
  funil: { abertos: number; responderam: number; chegaramAProposta: number; acordos: number } // no período
  atencao: ItemAtencao[]
}

export interface CondominioLinha {
  id: string
  nome: string
  cidade: string | null
  uf: string | null
  demo: boolean
  desde: string
  unidades: number
  moradores: number
  adesao: number | null
  dialogos30d: number
  por100Unidades30d: number | null
  taxaAcordo90d: number | null
  aguardandoSindico: number
  chamadosAbertos: number
  sindicos: { userId: string; nome: string }[]
  ultimoAcessoSindico: string | null
  motivosAtencao: string[]
}

export interface CondominioPainel {
  linha: CondominioLinha
  serie: PontoSerie[] // 8 meses até o atual (parcial: true)
  estados: Record<Estado, number> // casos por situação, todos os tempos
  adesao: Adesao
  criticos: CriticosPorCategoria
}

/** blocos [] = sem bloco → "101"; com bloco → "A-101" */
export type GeradorUnidades =
  | { modo: 'TORRES'; blocos: string[]; andares: number; unidadesPorAndar: number }
  | { modo: 'CASAS'; quantidade: number; numeros?: string[] } // "Casa 1".."Casa N", ou "Casa {numeros[i]}"
  | { modo: 'LISTA'; nomes: string[] }

/** PUT /api/odrcon/condominios/{id}/dados e `dados` do POST de condomínio */
export interface CondominioDadosOdrcon extends CondominioDadosEdicao {
  nome: string
  cnpj: string | null
}

export interface CondominioNovo {
  dados: CondominioDadosOdrcon
  unidades: GeradorUnidades
}

export interface SindicoLinha {
  userId: string
  nome: string
  email: string
  telefone: string | null
  condominios: CondominioResumo[]
  ultimoAcesso: string | null // painel.visitas, área sindico
  pendentes: number
  pendenteMaisAntigoDesde: string | null
  chamadosAbertos: number
  criadoEm: string
}

export interface SindicoNovo {
  nome: string
  email: string
  telefone: string
  condominioId: string
}

export interface SindicoEdicao {
  nome: string
  telefone: string
}

export interface SindicoCriado {
  sindico: SindicoLinha
  senhaTemporaria: string | null // só quando o e-mail é novo; mostrada uma única vez
}

export interface SenhaTemporaria {
  senhaTemporaria: string
}

export interface FiltrosChamadosOdrcon {
  status?: StatusChamado
  condominioId?: string
}
