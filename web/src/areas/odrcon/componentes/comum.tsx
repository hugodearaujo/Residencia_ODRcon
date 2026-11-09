// Peças pequenas repetidas nas páginas da equipe ODRCon.

import { Search, X } from 'lucide-react'
import { useId, useRef, type ReactNode } from 'react'
import { eApiError, mensagemDeErro } from '@/api/http'
import type { PeriodoDias } from '@/api/tipos'
import { Callout, Input, SegmentedControl } from '@/components/ui'
import { cx } from '@/lib/cx'
import { diaNoFuso, formatarMes, paraData } from '@/lib/formato'

/** Nome do condomínio com a marca de demonstração (colada na última palavra) quando for o caso. */
export { NomeComDemo as NomeCondominio } from '@/components/ui'

/** "Aracaju – SE" (ou só um dos dois; null sem nenhum). */
export function textoLocal(cidade: string | null | undefined, uf: string | null | undefined): string | null {
  const partes = [cidade?.trim(), uf?.trim()].filter(Boolean)
  return partes.length ? partes.join(' – ') : null
}

/** Mês de entrada na carteira: "abr/2026". */
export function mesDesde(iso: string | null | undefined): string {
  return formatarMes(diaNoFuso(iso)?.slice(0, 7))
}

/** Texto para busca: sem acento e sem diferença de maiúsculas. */
export function normalizar(texto: string | null | undefined): string {
  return (texto ?? '')
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
    .trim()
}

/** Instante em milissegundos (ou null) para ordenar datas ISO. */
export function instante(iso: string | null | undefined): number | null {
  return paraData(iso)?.getTime() ?? null
}

/**
 * Valor de tabela com uma linha de apoio: embaixo no computador, ao lado no celular
 * (onde a célula vira "rótulo … valor"; se ali não couber, a linha de apoio quebra).
 */
export function ValorComDetalhe({
  valor,
  detalhe,
  apagado,
  empilhar,
}: {
  valor: ReactNode
  detalhe?: ReactNode
  apagado?: boolean
  /** Linha de apoio embaixo também no celular (textos longos, como nome + último acesso). */
  empilhar?: boolean
}) {
  return (
    <span className="inline-block">
      <span className={cx(apagado && 'text-tinta-2')}>{valor}</span>
      {detalhe && (
        <>
          {/* O "·" é só visual: sem esta vírgula, o leitor de tela ouve "2012,5 por 100 unid." */}
          <span className="sr-only">, </span>
          <span className={cx('block text-sm text-tinta-2', empilhar ? 'max-lg:mt-0.5' : 'max-lg:ml-1 max-lg:inline lg:whitespace-nowrap')}>
            {!empilhar && (
              <span className="lg:hidden" aria-hidden>
                ·{' '}
              </span>
            )}
            {detalhe}
          </span>
        </>
      )}
    </span>
  )
}

/** Número de contagem numa tabela: zero fica apagado, o resto em destaque. */
export function Contagem({ valor }: { valor: number }) {
  return <span className={valor === 0 ? 'text-tinta-2' : 'font-semibold text-tinta'}>{valor}</span>
}

export interface CampoBuscaProps {
  valor: string
  aoMudar: (valor: string) => void
  /** Nome acessível do campo ("Buscar condomínio"). */
  rotulo: string
  placeholder?: string
  className?: string
}

/** Campo de busca com lupa e botão de limpar. */
export function CampoBusca({ valor, aoMudar, rotulo, placeholder, className }: CampoBuscaProps) {
  const id = useId()
  const campo = useRef<HTMLInputElement>(null)
  return (
    <div className={cx('relative', className)}>
      <label htmlFor={id} className="sr-only">
        {rotulo}
      </label>
      <Search
        className="pointer-events-none absolute top-1/2 left-3 size-[1.125rem] -translate-y-1/2 text-tinta-2"
        aria-hidden
      />
      <Input
        ref={campo}
        id={id}
        type="search"
        value={valor}
        onChange={(e) => aoMudar(e.target.value)}
        placeholder={placeholder}
        autoComplete="off"
        spellCheck={false}
        className="pr-11 pl-10 [&::-webkit-search-cancel-button]:appearance-none"
      />
      {valor && (
        // O alvo ocupa a altura do campo (44 px no celular, 40 no computador); o quadrado
        // claro do hover e o anel de foco continuam do tamanho do desenho, no ::before.
        // O botão some com a busca vazia: o foco volta para o campo em vez de cair na página.
        <button
          type="button"
          onClick={() => {
            aoMudar('')
            campo.current?.focus()
          }}
          aria-label="Limpar busca"
          className={cx(
            'absolute inset-y-0 right-0 inline-flex w-11 items-center justify-center text-tinta-2 hover:text-tinta lg:w-10',
            'before:absolute before:inset-0 before:m-auto before:size-9 before:rounded-xs before:transition-colors before:duration-150 hover:before:bg-superficie-2 lg:before:size-8',
            'focus-visible:outline-none focus-visible:before:outline-2 focus-visible:before:outline-offset-2',
          )}
        >
          <X className="relative size-4" aria-hidden />
        </button>
      )}
    </div>
  )
}

const PERIODOS = [
  { valor: '7', rotulo: '7 dias' },
  { valor: '30', rotulo: '30 dias' },
  { valor: '90', rotulo: '90 dias' },
] as const

export function paraPeriodo(texto: string | null | undefined): PeriodoDias {
  return texto === '7' ? 7 : texto === '90' ? 90 : 30
}

/** Período da visão geral: últimos 7, 30 ou 90 dias. */
export function SeletorPeriodo({
  valor,
  aoMudar,
  className,
}: {
  valor: PeriodoDias
  aoMudar: (valor: PeriodoDias) => void
  className?: string
}) {
  return (
    <SegmentedControl
      rotulo="Período"
      opcoes={[...PERIODOS]}
      valor={String(valor) as (typeof PERIODOS)[number]['valor']}
      aoMudar={(v) => aoMudar(paraPeriodo(v))}
      className={className}
    />
  )
}

/** Erros por campo vindos da API (400/409), ou vazio. */
export function camposDoErro(erro: unknown): Record<string, string> {
  return eApiError(erro) ? erro.campos : {}
}

/**
 * Aviso de falha ao salvar. Mostra a mensagem do servidor e, se houver, os erros de campos
 * que não aparecem no formulário (os outros ficam ao lado de cada campo).
 */
export function AvisoDeErro({
  erro,
  camposVisiveis = [],
  titulo = 'Não foi possível salvar',
  className,
}: {
  erro: unknown
  camposVisiveis?: string[]
  titulo?: string
  className?: string
}) {
  if (!erro) return null
  const campos = camposDoErro(erro)
  const soltos = Object.entries(campos).filter(([campo]) => !camposVisiveis.includes(campo))
  return (
    <Callout tom="erro" titulo={titulo} className={className}>
      {mensagemDeErro(erro)}
      {soltos.length > 0 && (
        <ul className="mt-1 list-disc pl-5">
          {soltos.map(([campo, mensagem]) => (
            <li key={campo}>{mensagem}</li>
          ))}
        </ul>
      )}
    </Callout>
  )
}

/** Copia texto para a área de transferência (com plano B para navegadores sem a API). */
export async function copiarTexto(texto: string): Promise<boolean> {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(texto)
      return true
    }
  } catch {
    // tenta o jeito antigo abaixo
  }
  try {
    const area = document.createElement('textarea')
    area.value = texto
    area.setAttribute('readonly', '')
    area.style.position = 'fixed'
    area.style.opacity = '0'
    document.body.appendChild(area)
    area.select()
    const ok = document.execCommand('copy')
    area.remove()
    return ok
  } catch {
    return false
  }
}

/** Data sem hora do contrato ("2025-05-12") → "12/05/2025", sem passar pelo fuso. */
export function formatarDiaIso(dia: string | null | undefined): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(dia ?? '')
  return m ? `${m[3]}/${m[2]}/${m[1]}` : '—'
}

/**
 * E-mail que, sem espaço, quebra de linha logo depois do @ ("fulano@" / "dominio.com.br").
 * Só um pedaço maior que a linha inteira quebra no meio, como último recurso.
 */
export function EmailQuebravel({ email }: { email: string }) {
  const arroba = email.indexOf('@')
  if (arroba < 0) return <span className="[overflow-wrap:break-word]">{email}</span>
  return (
    <span className="[overflow-wrap:break-word]">
      {email.slice(0, arroba + 1)}
      <wbr />
      {email.slice(arroba + 1)}
    </span>
  )
}
