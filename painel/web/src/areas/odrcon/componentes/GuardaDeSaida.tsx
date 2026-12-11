// Aviso antes de sair com um texto escrito e não enviado (a resposta de um chamado, uma versão nova
// das regras): sair descartaria o texto sem dizer nada.

import { useEffect } from 'react'
import { useBlocker } from 'react-router'
import { ConfirmDialog } from '@/components/ui'

/**
 * Enquanto `ativa`, segura a saída da página: pela navegação do painel (um link, o voltar do
 * navegador) com a confirmação do painel; ao fechar ou recarregar a aba, com o aviso do próprio
 * navegador. Mudar só a busca ou o fragmento da mesma página não conta como sair.
 */
export function GuardaDeSaida({
  ativa,
  titulo,
  descricao,
}: {
  ativa: boolean
  titulo: string
  descricao: string
}) {
  const bloqueio = useBlocker(
    ({ currentLocation, nextLocation }) => ativa && currentLocation.pathname !== nextLocation.pathname,
  )

  useEffect(() => {
    if (!ativa) return
    const avisar = (evento: BeforeUnloadEvent) => {
      evento.preventDefault()
      // Navegadores mais antigos só avisam com o returnValue preenchido.
      evento.returnValue = ''
    }
    window.addEventListener('beforeunload', avisar)
    return () => window.removeEventListener('beforeunload', avisar)
  }, [ativa])

  // O texto foi enviado ou apagado com a confirmação aberta: nada mais a perder, a saída segue.
  useEffect(() => {
    if (!ativa && bloqueio.state === 'blocked') bloqueio.proceed()
  }, [ativa, bloqueio])

  return (
    <ConfirmDialog
      aberto={bloqueio.state === 'blocked'}
      aoMudar={(aberto) => {
        if (!aberto && bloqueio.state === 'blocked') bloqueio.reset()
      }}
      titulo={titulo}
      descricao={descricao}
      confirmar="Sair e descartar"
      cancelar="Continuar escrevendo"
      perigo
      aoConfirmar={() => {
        if (bloqueio.state === 'blocked') bloqueio.proceed()
      }}
    />
  )
}
