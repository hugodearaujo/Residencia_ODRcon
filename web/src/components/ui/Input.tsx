import { Check, ChevronDown } from 'lucide-react'
import type { ComponentProps, ReactNode } from 'react'
import { cx } from '@/lib/cx'
import { descritoPor, obrigatorioAria, useCampo } from './Field'

/**
 * Classes base dos controles de texto (também para quem precisar montar um controle próprio).
 * Abaixo de 1024 px a letra sobe para 17px: com menos de 16px o iOS dá zoom ao focar o campo.
 */
export const CLASSE_CONTROLE = cx(
  'block w-full rounded-sm border border-fio-controle bg-superficie px-3 text-lg text-tinta lg:text-base',
  'transition-[border-color,box-shadow] duration-150 hover:border-tinta-2',
  'focus-visible:border-marca focus-visible:outline-2 focus-visible:outline-offset-0',
  'disabled:cursor-not-allowed disabled:bg-superficie-2 disabled:text-tinta-2 disabled:hover:border-fio-controle',
)

const CLASSE_INVALIDO = 'border-critico hover:border-critico focus-visible:border-critico'

export interface InputProps extends ComponentProps<'input'> {
  invalido?: boolean
}

/** Campo de texto. Dentro de <Field> recebe id, aria-describedby, aria-invalid e aria-required sozinho. */
export function Input({ id, invalido, className, 'aria-describedby': extra, ...props }: InputProps) {
  const campo = useCampo()
  const erro = invalido ?? campo?.invalido ?? false
  return (
    <input
      id={id ?? campo?.id}
      aria-invalid={erro || undefined}
      aria-required={obrigatorioAria(campo, props)}
      aria-describedby={descritoPor(campo, erro, extra)}
      className={cx(CLASSE_CONTROLE, 'min-h-11 py-2 read-only:bg-superficie-2 lg:min-h-10', erro && CLASSE_INVALIDO, className)}
      {...props}
    />
  )
}

export interface TextareaProps extends ComponentProps<'textarea'> {
  invalido?: boolean
}

export function Textarea({ id, invalido, className, rows = 4, 'aria-describedby': extra, ...props }: TextareaProps) {
  const campo = useCampo()
  const erro = invalido ?? campo?.invalido ?? false
  return (
    <textarea
      id={id ?? campo?.id}
      rows={rows}
      aria-invalid={erro || undefined}
      aria-required={obrigatorioAria(campo, props)}
      aria-describedby={descritoPor(campo, erro, extra)}
      className={cx(CLASSE_CONTROLE, 'resize-y py-2.5 leading-6 read-only:bg-superficie-2', erro && CLASSE_INVALIDO, className)}
      {...props}
    />
  )
}

export interface SelectProps extends ComponentProps<'select'> {
  invalido?: boolean
}

/** Select nativo (melhor no celular), com a cara dos outros campos. */
export function Select({ id, invalido, className, children, 'aria-describedby': extra, ...props }: SelectProps) {
  const campo = useCampo()
  const erro = invalido ?? campo?.invalido ?? false
  return (
    <div className={cx('relative', className)}>
      <select
        id={id ?? campo?.id}
        aria-invalid={erro || undefined}
        aria-required={obrigatorioAria(campo, props)}
        aria-describedby={descritoPor(campo, erro, extra)}
        className={cx(CLASSE_CONTROLE, 'min-h-11 cursor-pointer appearance-none py-2 pr-10 lg:min-h-10', erro && CLASSE_INVALIDO)}
        {...props}
      >
        {children}
      </select>
      <ChevronDown
        className="pointer-events-none absolute top-1/2 right-3 size-[1.125rem] -translate-y-1/2 text-tinta-2"
        aria-hidden
      />
    </div>
  )
}

export interface CheckboxProps extends Omit<ComponentProps<'input'>, 'type'> {
  rotulo: ReactNode
  descricao?: ReactNode
}

/** Caixa de seleção com rótulo clicável (alvo de toque inteiro). */
export function Checkbox({ rotulo, descricao, className, id, disabled, ...props }: CheckboxProps) {
  return (
    <label
      htmlFor={id}
      className={cx(
        'group flex min-h-11 cursor-pointer items-start gap-3 py-2 lg:min-h-10',
        disabled && 'cursor-not-allowed opacity-55',
        className,
      )}
    >
      <span className="relative mt-0.5 flex size-5 shrink-0 items-center justify-center">
        <input
          type="checkbox"
          id={id}
          disabled={disabled}
          className="peer size-5 cursor-pointer appearance-none rounded-xs border border-fio-controle bg-superficie transition-colors checked:border-marca checked:bg-marca hover:border-tinta-2 checked:hover:border-marca-forte checked:hover:bg-marca-forte disabled:cursor-not-allowed"
          {...props}
        />
        <Check
          className="pointer-events-none absolute size-3.5 text-superficie opacity-0 peer-checked:opacity-100"
          strokeWidth={3}
          aria-hidden
        />
      </span>
      <span className="flex flex-col gap-0.5">
        <span className="text-base text-tinta">{rotulo}</span>
        {descricao && <span className="text-sm text-tinta-2">{descricao}</span>}
      </span>
    </label>
  )
}
