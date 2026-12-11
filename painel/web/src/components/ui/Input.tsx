import { CheckIcon, ChevronDownIcon } from 'lucide-react'
import { useId, type ComponentProps, type ReactNode } from 'react'
import { cn } from 'cn'
import { Input as InputShadcn } from '@/components/shadcn/input'
import { Textarea as TextareaShadcn } from '@/components/shadcn/textarea'
import { descritoPor, obrigatorioAria, useCampo } from './Field'

/**
 * Classes base dos controles de texto, com a cara do Input do shadcn (também para quem precisar
 * montar um controle próprio, como o botão que abre uma escolha com a cara de um select).
 * - Fio `border-input` (fio-controle, 3:1), fundo papel, cantos de 6 px e `shadow-xs`.
 * - 36 px de altura com mouse e 44 px com ponteiro de toque; a altura é mínima, para o conteúdo
 *   de um controle próprio poder quebrar a linha.
 * - Abaixo de 1024 px a letra sobe para 17 px (com menos de 16 px o iOS dá zoom ao focar o campo).
 * - Foco: fio e anel `ring` a 70%; com `aria-invalid`, fio e anel `destructive`. No alto contraste
 *   do Windows o anel (sombra) some e o contorno transparente do `outline-hidden` aparece.
 */
export const CLASSE_CONTROLE = cn(
  'block w-full min-w-0 rounded-md border border-input bg-card px-2.5 py-1 text-foreground shadow-xs',
  'text-lg md:text-lg lg:text-base',
  'min-h-9 pointer-coarse:min-h-11',
  'transition-[color,border-color,box-shadow] outline-none placeholder:text-muted-foreground',
  'focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/70 focus-visible:outline-hidden',
  'aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20 aria-invalid:focus-visible:ring-destructive/70',
  'disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50',
)

/** Somente leitura: fundo `muted` e texto secundário (o campo continua focável e legível). */
const CLASSE_SOMENTE_LEITURA = 'read-only:bg-muted read-only:text-muted-foreground'

export interface InputProps extends ComponentProps<'input'> {
  invalido?: boolean
}

/** Campo de texto. Dentro de <Field> recebe id, aria-describedby, aria-invalid e aria-required sozinho. */
export function Input({ id, invalido, className, 'aria-describedby': extra, ...props }: InputProps) {
  const campo = useCampo()
  const erro = invalido ?? campo?.invalido ?? false
  return (
    <InputShadcn
      id={id ?? campo?.id}
      aria-invalid={erro || undefined}
      aria-required={obrigatorioAria(campo, props)}
      aria-describedby={descritoPor(campo, erro, extra)}
      className={cn(CLASSE_CONTROLE, CLASSE_SOMENTE_LEITURA, className)}
      {...props}
    />
  )
}

export interface TextareaProps extends ComponentProps<'textarea'> {
  invalido?: boolean
}

/** Texto longo. A altura vem de `rows` (padrão 4) e a pessoa pode esticar na vertical. */
export function Textarea({ id, invalido, className, rows = 4, 'aria-describedby': extra, ...props }: TextareaProps) {
  const campo = useCampo()
  const erro = invalido ?? campo?.invalido ?? false
  return (
    <TextareaShadcn
      id={id ?? campo?.id}
      rows={rows}
      aria-invalid={erro || undefined}
      aria-required={obrigatorioAria(campo, props)}
      aria-describedby={descritoPor(campo, erro, extra)}
      // O shadcn cresce com o conteúdo (field-sizing); aqui `rows` manda, como antes.
      className={cn(CLASSE_CONTROLE, 'field-sizing-fixed min-h-16 resize-y py-2 leading-6', CLASSE_SOMENTE_LEITURA, className)}
      {...props}
    />
  )
}

export interface SelectProps extends ComponentProps<'select'> {
  invalido?: boolean
}

/**
 * Select nativo (melhor no celular), com a cara do NativeSelect do shadcn. A marcação é a dele,
 * montada aqui porque o dele fixa a letra em 14 px, o que faria o iOS dar zoom.
 * O className vai para a moldura (largura, flex); o select ocupa a moldura inteira.
 */
export function Select({ id, invalido, className, children, 'aria-describedby': extra, ...props }: SelectProps) {
  const campo = useCampo()
  const erro = invalido ?? campo?.invalido ?? false
  return (
    <div
      data-slot="native-select-wrapper"
      className={cn('group/native-select relative has-[select:disabled]:opacity-50', className)}
    >
      <select
        data-slot="native-select"
        id={id ?? campo?.id}
        aria-invalid={erro || undefined}
        aria-required={obrigatorioAria(campo, props)}
        aria-describedby={descritoPor(campo, erro, extra)}
        className={cn(CLASSE_CONTROLE, 'cursor-pointer appearance-none pr-8 disabled:opacity-100')}
        {...props}
      >
        {children}
      </select>
      <ChevronDownIcon
        data-slot="native-select-icon"
        className="pointer-events-none absolute top-1/2 right-2.5 size-4 -translate-y-1/2 text-muted-foreground"
        aria-hidden
      />
    </div>
  )
}

export interface CheckboxProps extends Omit<ComponentProps<'input'>, 'type'> {
  rotulo: ReactNode
  descricao?: ReactNode
}

/**
 * Caixa de seleção nativa (API de <input>) com a cara do Checkbox do shadcn: 16 px, fio `input`,
 * marcada em `primary` com o visto branco. O rótulo inteiro é o alvo: 36 px com mouse, 44 px no toque.
 * Com `descricao`, o nome acessível é só o rótulo e a descrição vem como descrição (aria-describedby).
 */
export function Checkbox({ rotulo, descricao, className, id, disabled, 'aria-describedby': extra, ...props }: CheckboxProps) {
  const base = useId()
  const idRotulo = `${base}-rotulo`
  const idDescricao = `${base}-descricao`
  return (
    <label
      htmlFor={id}
      className={cn(
        'flex min-h-9 cursor-pointer items-start gap-3 py-1.5 pointer-coarse:min-h-11 pointer-coarse:py-2.5',
        disabled && 'cursor-not-allowed opacity-50',
        className,
      )}
    >
      {/* A caixa (16 px) fica no meio da primeira linha do rótulo (24 px). */}
      <span className="relative mt-1 flex size-4 shrink-0 items-center justify-center">
        <input
          type="checkbox"
          data-slot="checkbox"
          id={id}
          disabled={disabled}
          aria-labelledby={descricao ? idRotulo : undefined}
          aria-describedby={[descricao ? idDescricao : undefined, extra].filter(Boolean).join(' ') || undefined}
          className={cn(
            'peer size-4 shrink-0 cursor-pointer appearance-none rounded-[4px] border border-input bg-card shadow-xs',
            'transition-[color,border-color,box-shadow] outline-none',
            'checked:border-primary checked:bg-primary',
            'focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/70 focus-visible:outline-hidden',
            'aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20 aria-invalid:checked:border-primary',
            'disabled:cursor-not-allowed',
          )}
          {...props}
        />
        <CheckIcon
          className="pointer-events-none absolute size-3.5 text-primary-foreground opacity-0 peer-checked:opacity-100"
          aria-hidden
        />
      </span>
      <span className="flex min-w-0 flex-col gap-0.5">
        <span id={idRotulo} className="text-base text-foreground">
          {rotulo}
        </span>
        {descricao && (
          <span id={idDescricao} className="text-sm text-muted-foreground">
            {descricao}
          </span>
        )}
      </span>
    </label>
  )
}
