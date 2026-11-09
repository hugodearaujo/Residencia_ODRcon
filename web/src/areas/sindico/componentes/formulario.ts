// Validação dos formulários do síndico: quando falta algo, o foco vai para o primeiro campo
// com erro (o leitor de tela lê o rótulo e a mensagem, ligada por aria-describedby).

import { useEffect, type RefObject } from 'react'
import { flushSync } from 'react-dom'
import { eApiError } from '@/api/http'

type Faltas = Record<string, string | undefined>

/**
 * Mostra as faltas e leva o foco ao primeiro campo com erro, na ordem das chaves de `faltas`
 * (escreva-as na ordem do formulário). A mensagem entra na tela antes do foco, para ser lida
 * junto com o campo. Devolve true quando há alguma falta (e o envio deve parar).
 */
export function mostrarFaltas<F extends Faltas>(
  faltas: F,
  setFaltas: (faltas: F) => void,
  campos: Partial<Record<keyof F, RefObject<HTMLElement | null>>>,
): boolean {
  flushSync(() => setFaltas(faltas))
  const primeira = Object.keys(faltas).find((chave) => faltas[chave])
  if (primeira === undefined) return false
  campos[primeira as keyof F]?.current?.focus()
  return true
}

/**
 * Erro de campo vindo do servidor (400 com `campos`): depois de a mensagem aparecer, o foco vai
 * para o primeiro campo marcado como inválido dentro do formulário.
 */
export function useFocoNoErroDoServidor(formulario: RefObject<HTMLFormElement | null>, erro: unknown) {
  useEffect(() => {
    if (!eApiError(erro) || Object.keys(erro.campos).length === 0) return
    formulario.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus()
  }, [formulario, erro])
}
