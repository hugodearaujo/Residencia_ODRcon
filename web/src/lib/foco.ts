import { useEffect, useRef, useState } from 'react'

/**
 * Depois de mostrar os erros, leva o foco ao primeiro campo inválido do formulário. Num grupo
 * inválido que não recebe foco (um radiogroup), o foco vai para a opção que recebe o Tab.
 */
export function focarPrimeiroErro(form: HTMLFormElement | null) {
  window.setTimeout(() => {
    const invalido = form?.querySelector<HTMLElement>('[aria-invalid="true"]')
    const campo = invalido && invalido.tabIndex < 0 ? invalido.querySelector<HTMLElement>('[tabindex="0"]') : invalido
    if (!campo) return
    const calmo = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    campo.focus({ preventScroll: true })
    campo.scrollIntoView({ block: 'center', behavior: calmo ? 'auto' : 'smooth' })
  }, 0)
}

const ALCANCAVEIS = 'input:not([type="hidden"]), select, textarea, button, [tabindex]'

/**
 * Leva o foco ao primeiro controle de um formulário que acabou de abrir: o leitor de tela
 * anuncia o formulário (pelo título) e o campo, e o Tab continua dali.
 */
export function focarPrimeiroCampo(form: HTMLElement | null) {
  const campo = [...(form?.querySelectorAll<HTMLElement>(ALCANCAVEIS) ?? [])].find(
    (el) => el.tabIndex >= 0 && !el.matches(':disabled') && el.getClientRects().length > 0,
  )
  campo?.focus()
}

/**
 * Formulário que abre no lugar do botão que o chamou (o botão some enquanto ele está aberto).
 * Ao cancelar, o foco volta para o botão que abriu; ao salvar, para o botão do cabeçalho da
 * seção, que continua lá quando a lista deixa de estar vazia. Os botões são remontados ao
 * fechar, por isso cada um se registra com `refBotao(chave)`.
 *
 *   const form = useFormularioNoLugar<'cabecalho' | 'vazio'>('cabecalho')
 *   <Button ref={form.refBotao('cabecalho')} onClick={() => form.abrir('cabecalho')}>…
 *   {form.aberto && <Formulario aoFechar={form.fechar} aoSalvar={form.salvou} />}
 */
export function useFormularioNoLugar<Chave extends string>(principal: Chave) {
  const [aberto, setAberto] = useState(false)
  const origem = useRef<Chave>(principal)
  const devolverPara = useRef<Chave | null>(null)
  const botoes = useRef(new Map<Chave, HTMLElement>())

  useEffect(() => {
    if (aberto || !devolverPara.current) return
    const alvo = botoes.current.get(devolverPara.current) ?? botoes.current.get(principal)
    devolverPara.current = null
    alvo?.focus()
  }, [aberto, principal])

  return {
    aberto,
    abrir: (chave: Chave) => {
      origem.current = chave
      setAberto(true)
    },
    /** Cancelou: o foco volta para quem abriu. */
    fechar: () => {
      devolverPara.current = origem.current
      setAberto(false)
    },
    /** Salvou: o foco vai para o botão principal (o de quem abriu pode sumir com a lista nova). */
    salvou: () => {
      devolverPara.current = principal
      setAberto(false)
    },
    /** Fecha sem mexer no foco (a pessoa foi para outra aba ou outro condomínio). */
    descartar: () => {
      devolverPara.current = null
      setAberto(false)
    },
    refBotao: (chave: Chave) => (el: HTMLElement | null) => {
      if (el) botoes.current.set(chave, el)
      else botoes.current.delete(chave)
    },
  }
}
