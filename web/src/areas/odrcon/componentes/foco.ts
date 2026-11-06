/** Depois de mostrar os erros, leva o foco ao primeiro campo inválido do formulário. */
export function focarPrimeiroErro(form: HTMLFormElement | null) {
  window.setTimeout(() => {
    const campo = form?.querySelector<HTMLElement>('[aria-invalid="true"]')
    if (!campo) return
    const calmo = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    campo.focus({ preventScroll: true })
    campo.scrollIntoView({ block: 'center', behavior: calmo ? 'auto' : 'smooth' })
  }, 0)
}
