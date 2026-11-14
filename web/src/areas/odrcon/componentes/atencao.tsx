// Motivos de atenção de um condomínio (texto pronto do servidor), os níveis em que a equipe os lê
// e a lista "Precisam de atenção".
//
// O servidor manda os motivos como texto, sem peso. Aqui eles ganham um nível, pelo texto (que
// aparece sempre como veio):
// - agir: o que a ODRCon precisa fazer. Chamado sem resposta há mais de 48 h (e, na visão geral,
//   os casos críticos do período). Tom crítico e octógono, a forma de "pare".
// - acompanhar: o que depende do síndico. Casos esperando o síndico há mais de 5 dias, acordo
//   abaixo de 50% em 90 dias. Tom pendente e a bandeira, a mesma da rua de prédios.
// - crescimento: adesão abaixo de 40%, sem diálogos há 30 dias. Só informação na tabela: sem
//   bandeira e fora de "Precisam de atenção".

import { ArrowDown, ArrowRight, Flag, OctagonAlert, ShieldAlert, type LucideIcon } from 'lucide-react'
import type { ReactNode } from 'react'
import { useLocation } from 'react-router'
import { cn } from 'cn'
import type { CriticosPorCategoria, ItemAtencao } from '@/api/tipos'
import { Badge, TextLink } from '@/components/ui'
import { pluralizar } from '@/lib/formato'
import { rotuloCategoriaCritico, type Tom } from '@/lib/rotulos'
import { CLASSE_LINHA_LISTA, CLASSE_LISTA, NomeCondominio } from './comum'

export type NivelAtencao = 'agir' | 'acompanhar' | 'crescimento'

const PESO: Record<NivelAtencao, number> = { agir: 3, acompanhar: 2, crescimento: 1 }

export const ROTULO_NIVEL: Record<NivelAtencao, string> = {
  agir: 'Agir agora',
  acompanhar: 'Acompanhar',
  crescimento: 'Crescimento',
}

/** Quem age em cada nível (o subtítulo de cada grupo de "Precisam de atenção"). */
const QUEM_AGE: Record<Exclude<NivelAtencao, 'crescimento'>, string> = {
  agir: 'O que a ODRCon precisa fazer.',
  acompanhar: 'O que depende do síndico.',
}

/** Ícone e tom de cada nível. Crescimento não tem ícone: não levanta bandeira. */
const VISUAL: Record<NivelAtencao, { icone?: LucideIcon; tom: Tom; cor: string }> = {
  agir: { icone: OctagonAlert, tom: 'critico', cor: 'text-critico' },
  acompanhar: { icone: Flag, tom: 'pendente', cor: 'text-pendente' },
  crescimento: { tom: 'neutro', cor: 'text-muted-foreground' },
}

/** Nível de um motivo, pelo texto do contrato. Um motivo que o servidor passe a mandar e que não
 *  esteja aqui entra como "acompanhar": com bandeira, para não sumir da lista. */
export function nivelDoMotivo(motivo: string): NivelAtencao {
  if (/^chamado sem resposta/i.test(motivo)) return 'agir'
  if (/^ades[ãa]o abaixo/i.test(motivo) || /^sem di[áa]logos/i.test(motivo)) return 'crescimento'
  return 'acompanhar'
}

/** O nível mais urgente entre os motivos (null sem motivo). */
export function nivelDoCondominio(motivos: readonly string[]): NivelAtencao | null {
  let nivel: NivelAtencao | null = null
  for (const motivo of motivos) {
    const deste = nivelDoMotivo(motivo)
    if (!nivel || PESO[deste] > PESO[nivel]) nivel = deste
  }
  return nivel
}

/** Os motivos do mais urgente ao menos urgente (dentro do nível, a ordem da API). */
export function motivosPorNivel(motivos: readonly string[]): string[] {
  return [...motivos].sort((a, b) => PESO[nivelDoMotivo(b)] - PESO[nivelDoMotivo(a)])
}

/** Os motivos que levantam a bandeira (agir e acompanhar), do mais urgente ao menos. */
export function motivosComBandeira(motivos: readonly string[]): string[] {
  return motivosPorNivel(motivos).filter((motivo) => nivelDoMotivo(motivo) !== 'crescimento')
}

/** Peso para ordenar: o nível mais urgente e, no mesmo nível, quantos motivos. */
export function pesoAtencao(motivos: readonly string[]): number {
  const nivel = nivelDoCondominio(motivos)
  return (nivel ? PESO[nivel] * 10 : 0) + motivos.length
}

/** "Agir agora: Chamado sem resposta há mais de 48 h. Acompanhar: …" (rótulos acessíveis). */
export function motivosFalados(motivos: readonly string[]): string {
  const grupos = new Map<NivelAtencao, string[]>()
  for (const motivo of motivosPorNivel(motivos)) {
    const nivel = nivelDoMotivo(motivo)
    grupos.set(nivel, [...(grupos.get(nivel) ?? []), motivo])
  }
  return [...grupos].map(([nivel, lista]) => `${ROTULO_NIVEL[nivel]}: ${lista.join('; ')}`).join('. ')
}

/** Versão curta para a tabela; o texto completo fica na dica e no rótulo acessível. */
export function rotuloCurtoMotivo(motivo: string): string {
  const acordo = /^acordo abaixo de (\d+\s*%)/i.exec(motivo)
  if (acordo) return `Acordo abaixo de ${acordo[1]}`
  if (/esperando o s[ií]ndico/i.test(motivo)) return 'Esperando o síndico'
  if (/^chamado sem resposta/i.test(motivo)) return 'Chamado sem resposta'
  return motivo
}

/**
 * Motivos como etiquetas, do mais urgente ao menos: agir em tom crítico com o octógono,
 * acompanhar com a bandeira e crescimento numa etiqueta neutra, sem ícone. `curtos` para caber na
 * tabela (o texto completo vai na dica). `decorativo` quando o mesmo texto já está no rótulo
 * acessível em volta (ex.: link da linha).
 */
export function MotivosAtencao({
  motivos,
  curtos,
  decorativo,
  className,
}: {
  motivos: string[]
  curtos?: boolean
  decorativo?: boolean
  className?: string
}) {
  if (motivos.length === 0) return null
  return (
    <ul
      aria-label={decorativo ? undefined : 'Motivos de atenção'}
      aria-hidden={decorativo || undefined}
      className={cn('flex flex-wrap gap-1.5', className)}
    >
      {motivosPorNivel(motivos).map((motivo) => {
        const nivel = nivelDoMotivo(motivo)
        return (
          <li key={motivo} className="max-w-full">
            <Badge tom={VISUAL[nivel].tom} icone={VISUAL[nivel].icone} title={curtos ? motivo : undefined}>
              <span className="sr-only">{ROTULO_NIVEL[nivel]}: </span>
              {curtos ? rotuloCurtoMotivo(motivo) : motivo}
            </Badge>
          </li>
        )
      })}
    </ul>
  )
}

/** Os condomínios de "Precisam de atenção" por nível (cada um uma vez, no mais urgente). */
export function gruposDeAtencao(itens: readonly ItemAtencao[]): { agir: ItemAtencao[]; acompanhar: ItemAtencao[] } {
  const agir: ItemAtencao[] = []
  const acompanhar: ItemAtencao[] = []
  for (const item of itens) {
    const nivel = nivelDoCondominio(item.motivos)
    if (nivel === 'agir') agir.push(item)
    else if (nivel === 'acompanhar') acompanhar.push(item)
  }
  return { agir, acompanhar }
}

export interface CriticosDoPeriodo extends CriticosPorCategoria {
  dias: number
  /** Id do cartão com as categorias, para onde a linha leva. */
  alvo: string
}

/** "Violência (2) · Crime · Risco à vida ou à segurança": as categorias, da mais frequente (o "·"
 *  preso à categoria de antes, para nenhuma linha começar com ele). */
export function categoriasCriticos(criticos: CriticosPorCategoria): string {
  return [...criticos.porCategoria]
    .sort((a, b) => b.total - a.total)
    .map((c) => `${rotuloCategoriaCritico(c.categoria)}${c.total > 1 ? ` (${c.total})` : ''}`)
    .join('\u00a0· ')
}

/** Há algo em "Precisam de atenção"? (Os condomínios só com motivo de crescimento não contam.) */
export function temAtencao(itens: readonly ItemAtencao[], criticos: number): boolean {
  const { agir, acompanhar } = gruposDeAtencao(itens)
  return criticos > 0 || agir.length > 0 || acompanhar.length > 0
}

/** Quantos itens há em cada grupo, para a descrição do cartão. */
export function resumoAtencao(itens: readonly ItemAtencao[], criticos: number): string {
  const { agir, acompanhar } = gruposDeAtencao(itens)
  const partesAgir = [
    criticos > 0 ? pluralizar(criticos, 'caso crítico', 'casos críticos') : null,
    agir.length > 0 ? pluralizar(agir.length, 'condomínio', 'condomínios') : null,
  ].filter(Boolean)
  const frases = [
    partesAgir.length > 0 ? `${partesAgir.join(' e ')} para agir agora` : null,
    acompanhar.length > 0 ? `${pluralizar(acompanhar.length, 'condomínio', 'condomínios')} para acompanhar` : null,
  ].filter(Boolean)
  return frases.length > 0 ? `${frases.join('; ')}.` : 'Nada para agir agora nem para acompanhar.'
}

/**
 * "Precisam de atenção": primeiro "Agir agora" (os casos críticos do período, quando há, e os
 * condomínios com chamado sem resposta), depois "Acompanhar" (o que depende do síndico). Uma linha
 * por condomínio, no nível mais urgente dele, com o nome (que leva ao condomínio) e os motivos com
 * bandeira; o que é só crescimento fica na tabela. Dentro do cartão as listas vão de ponta a
 * ponta, como as linhas da tabela. `compacta`: como a marca de demonstração aparece.
 */
export function ListaAtencao({
  itens,
  criticos,
  compacta = 'celular',
  className,
}: {
  itens: ItemAtencao[]
  criticos?: CriticosDoPeriodo
  compacta?: boolean | 'celular'
  className?: string
}) {
  const { agir, acompanhar } = gruposDeAtencao(itens)
  const comCriticos = criticos !== undefined && criticos.total > 0
  return (
    <div className={cn('flex flex-col gap-6', className)}>
      {(comCriticos || agir.length > 0) && (
        <GrupoAtencao nivel="agir">
          {comCriticos && <LinhaCriticos criticos={criticos} />}
          {agir.map((item) => (
            <LinhaCondominio key={item.condominioId} item={item} nivel="agir" compacta={compacta} />
          ))}
        </GrupoAtencao>
      )}
      {acompanhar.length > 0 && (
        <GrupoAtencao nivel="acompanhar">
          {acompanhar.map((item) => (
            <LinhaCondominio key={item.condominioId} item={item} nivel="acompanhar" compacta={compacta} />
          ))}
        </GrupoAtencao>
      )}
    </div>
  )
}

function GrupoAtencao({ nivel, children }: { nivel: 'agir' | 'acompanhar'; children: ReactNode }) {
  const Icone = VISUAL[nivel].icone ?? Flag
  return (
    <div>
      <h3 className="flex items-center gap-2 text-base font-semibold text-foreground">
        <Icone className={cn('size-4 shrink-0', VISUAL[nivel].cor)} strokeWidth={2.25} aria-hidden />
        {ROTULO_NIVEL[nivel]}
      </h3>
      {/* Quem age, numa linha própria (alinhada ao título, depois do ícone): com a letra grande ela
          quebra sem deixar um separador sozinho no começo da linha. */}
      <p className="mt-0.5 pl-6 text-sm text-muted-foreground">{QUEM_AGE[nivel]}</p>
      {/* Contêiner: numa lista estreita (celular pequeno, letra grande) o ícone entra na linha do
          nome e a seta sai, para o texto ficar com a largura toda em vez de partir as palavras. */}
      <ul className={cn(CLASSE_LISTA, '@container/atencao mt-2')}>{children}</ul>
    </div>
  )
}

const CLASSE_LINHA = cn(
  'group relative flex items-start gap-3 py-3 transition-colors duration-150 hover:bg-muted/50',
  CLASSE_LINHA_LISTA,
)

/**
 * Um condomínio. Em "Agir agora", o nome e, embaixo, os motivos por extenso, com o que é da ODRCon
 * em destaque. Em "Acompanhar", mais baixa: o nome e os motivos na versão curta seguem na mesma
 * linha enquanto cabem (o texto inteiro fica para leitores de tela e na dica).
 */
function LinhaCondominio({
  item,
  nivel,
  compacta,
}: {
  item: ItemAtencao
  nivel: 'agir' | 'acompanhar'
  compacta: boolean | 'celular'
}) {
  const Icone = VISUAL[nivel].icone ?? Flag
  const motivos = motivosComBandeira(item.motivos)
  const curta = nivel === 'acompanhar'
  return (
    <li className={cn(CLASSE_LINHA, curta && 'py-2.5')}>
      <Icone
        className={cn('mt-1 hidden size-4 shrink-0 @[20rem]/atencao:block', VISUAL[nivel].cor)}
        strokeWidth={2.25}
        aria-hidden
      />
      {/* Palavra longa com a letra grande, em tela estreita, quebra em vez de passar da borda. */}
      <div className={cn('min-w-0 flex-1 wrap-anywhere', curta && 'flex flex-wrap items-baseline gap-x-3 gap-y-0.5')}>
        <TextLink variante="linha" to={`/odrcon/condominios/${item.condominioId}`}>
          <Icone
            className={cn('mr-1.5 inline size-4 align-[-0.125em] @[20rem]/atencao:hidden', VISUAL[nivel].cor)}
            strokeWidth={2.25}
            aria-hidden
          />
          <NomeCondominio nome={item.nome} demo={item.demo} compacta={curta || compacta} />
        </TextLink>
        {/* Os motivos seguidos, separados por "·" (preso ao motivo de antes: nenhuma linha começa com ele). */}
        <ul className={cn('text-sm text-muted-foreground', !curta && 'mt-0.5')}>
          {motivos.map((motivo, i) => (
            <li
              key={motivo}
              title={curta ? motivo : undefined}
              className={cn('inline', nivel === 'agir' && nivelDoMotivo(motivo) === 'agir' && 'font-medium text-foreground')}
            >
              {curta ? (
                <>
                  <span aria-hidden>{rotuloCurtoMotivo(motivo)}</span>
                  <span className="sr-only">{motivo}</span>
                </>
              ) : (
                motivo
              )}
              {/* Espaço não separável antes do "·": ele fica no fim da linha do motivo de antes. */}
              {i < motivos.length - 1 && <span aria-hidden>{'\u00a0· '}</span>}
            </li>
          ))}
        </ul>
      </div>
      <ArrowRight
        className="mt-1 hidden size-4 shrink-0 text-muted-foreground transition-transform duration-150 group-hover:translate-x-0.5 @[20rem]/atencao:block"
        aria-hidden
      />
    </li>
  )
}

/** Os casos críticos do período, no topo de "Agir agora"; a linha leva às categorias. */
function LinhaCriticos({ criticos }: { criticos: CriticosDoPeriodo }) {
  const { search } = useLocation()
  return (
    <li className={CLASSE_LINHA}>
      <ShieldAlert className="mt-1 hidden size-4 shrink-0 text-critico @[20rem]/atencao:block" strokeWidth={2.25} aria-hidden />
      <div className="min-w-0 flex-1 wrap-anywhere">
        {/* reloadDocument: o navegador segue a âncora sozinho (só muda o fragmento, sem recarregar)
            e o Tab continua a partir do cartão das categorias. */}
        <TextLink variante="linha" to={{ search, hash: criticos.alvo }} reloadDocument>
          <ShieldAlert
            className="mr-1.5 inline size-4 align-[-0.125em] text-critico @[20rem]/atencao:hidden"
            strokeWidth={2.25}
            aria-hidden
          />
          {pluralizar(criticos.total, 'caso crítico', 'casos críticos')} nos últimos {criticos.dias} dias
        </TextLink>
        <p className="mt-0.5 text-sm text-muted-foreground">
          <span className="font-medium text-foreground">{categoriasCriticos(criticos)}</span>
          {'\u00a0· '}
          {criticos.total === 1 ? 'encerrado' : 'encerrados'} pela SophIA por segurança
        </p>
      </div>
      <ArrowDown
        className="mt-1 hidden size-4 shrink-0 text-muted-foreground transition-transform duration-150 group-hover:translate-y-0.5 @[20rem]/atencao:block"
        aria-hidden
      />
    </li>
  )
}
