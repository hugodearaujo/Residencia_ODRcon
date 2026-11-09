import { CircleAlert } from 'lucide-react'
import { createContext, useContext, useId, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { cx } from '@/lib/cx'

interface ContextoCampo {
  id: string
  ajudaId?: string
  erroId?: string
  invalido: boolean
  /** O controle é exposto como obrigatório (aria-required) a leitores de tela. */
  obrigatorio?: boolean
}

const Contexto = createContext<ContextoCampo | null>(null)

/** Lido por Input, Textarea e Select para ligar id, aria-describedby, aria-invalid e aria-required sozinhos. */
export function useCampo(): ContextoCampo | null {
  return useContext(Contexto)
}

/** Junta os ids de descrição do campo com os que vierem por prop. */
export function descritoPor(campo: ContextoCampo | null, invalido: boolean, extra?: string): string | undefined {
  const ids = [campo?.ajudaId, invalido ? campo?.erroId : undefined, extra].filter(Boolean)
  return ids.length ? ids.join(' ') : undefined
}

/** aria-required do controle: só quando o campo é obrigatório e a pessoa pode preenchê-lo. */
export function obrigatorioAria(
  campo: ContextoCampo | null,
  controle: { disabled?: boolean; readOnly?: boolean },
): true | undefined {
  return campo?.obrigatorio && !controle.disabled && !controle.readOnly ? true : undefined
}

export interface FieldProps {
  rotulo: ReactNode
  /** Dica entre o rótulo e o campo (formato esperado, para que serve). */
  ajuda?: ReactNode
  /** Mensagem de erro; também marca o campo como inválido. Use erro.campo('nome') de ApiError. */
  erro?: ReactNode
  /** Mostra "(opcional)" ao lado do rótulo. Campos sem isso são entendidos como obrigatórios. */
  opcional?: boolean
  /**
   * Força (ou desliga) o aria-required. Padrão: obrigatório quando não é `opcional` e está dentro de
   * um <form>; filtros (fora de formulário ou em role="search") nunca são obrigatórios.
   */
  obrigatorio?: boolean
  id?: string
  className?: string
  children: ReactNode
}

/**
 * Campo de formulário: rótulo, dica, controle e erro.
 * <Field rotulo="Telefone" ajuda="Com DDD" erro={erro?.campo('telefone')}><Input .../></Field>
 */
export function Field({ rotulo, ajuda, erro, opcional, obrigatorio, id, className, children }: FieldProps) {
  const gerado = useId()
  const idCampo = id ?? `campo-${gerado}`
  const ajudaId = ajuda ? `${idCampo}-ajuda` : undefined
  const erroId = erro ? `${idCampo}-erro` : undefined
  const invalido = Boolean(erro)

  // "Sem (opcional) é obrigatório" vale para formulários; um filtro de lista não pede nada.
  const caixa = useRef<HTMLDivElement>(null)
  const [emFormulario, setEmFormulario] = useState(false)
  useLayoutEffect(() => {
    setEmFormulario(Boolean(caixa.current?.closest('form:not([role="search"])')))
  }, [])
  const exigido = obrigatorio ?? (!opcional && emFormulario)

  return (
    <div ref={caixa} className={cx('flex flex-col gap-1.5', className)}>
      <label htmlFor={idCampo} className="text-base font-medium text-tinta">
        {rotulo}
        {opcional && <span className="font-normal text-tinta-2"> (opcional)</span>}
      </label>
      {ajuda && (
        <p id={ajudaId} className="-mt-0.5 text-sm text-tinta-2">
          {ajuda}
        </p>
      )}
      <Contexto.Provider value={{ id: idCampo, ajudaId, erroId, invalido, obrigatorio: exigido }}>{children}</Contexto.Provider>
      {erro && (
        <p id={erroId} className="flex items-start gap-1.5 text-sm font-medium text-critico">
          <CircleAlert className="mt-px size-4 shrink-0" aria-hidden />
          <span>{erro}</span>
        </p>
      )}
    </div>
  )
}
