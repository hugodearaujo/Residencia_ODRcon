// Aviso antes de perder um texto escrito e ainda não enviado (a nova versão das regras, a resposta
// de um chamado, um chamado novo): sair da página, trocar de condomínio, voltar no navegador ou
// cancelar o formulário pede confirmação; fechar ou recarregar a aba ganha o aviso do navegador.

import { useCallback, useEffect, useLayoutEffect, useRef, useState, type ReactNode, type RefObject } from 'react'
import { useBlocker, type Location } from 'react-router'
import { ConfirmDialog } from '@/components/ui'

export interface TextosAviso {
  /** "Descartar a sua resposta?" */
  titulo: string
  /** O que se perde, em uma frase. */
  descricao: string
  /** Ação que descarta: "Descartar a resposta". */
  descartar: string
  /** Ação que fica: "Continuar escrevendo". */
  ficar: string
}

export interface OpcoesAviso {
  /** Campo que recebe o foco quando a pessoa decide ficar (o texto que ela estava escrevendo). */
  campo?: RefObject<HTMLElement | null>
  /**
   * Além de trocar de página, outra mudança de endereço que também descarta o texto (ex.: a aba do
   * documento em ?tipo=). Padrão: só a troca de página.
   */
  tambemBloquear?: (atual: Location, proximo: Location) => boolean
}

/**
 * Com `sujo`, toda saída pede confirmação:
 * - navegação para outra página (link, menu, troca de condomínio, voltar): useBlocker do roteador;
 * - fechar ou recarregar a aba: beforeunload (o navegador mostra o aviso dele);
 * - saídas dentro da página (Cancelar, X, trocar de aba): `confirmar(acao)`.
 * Antes de navegar de propósito depois de enviar, chame `liberar()`.
 *
 *   const aviso = useAvisoAoSair(texto.trim() !== '', TEXTOS, { campo: textoRef })
 *   <Button onClick={() => aviso.confirmar(aoFechar)}>Cancelar</Button>
 *   {aviso.dialogo}
 */
export function useAvisoAoSair(sujo: boolean, textos: TextosAviso, opcoes: OpcoesAviso = {}) {
  const sujoRef = useRef(sujo)
  const liberado = useRef(false)
  const tambem = useRef(opcoes.tambemBloquear)
  useLayoutEffect(() => {
    sujoRef.current = sujo
    tambem.current = opcoes.tambemBloquear
    // Texto limpo (enviado ou apagado): a próxima vez que sujar, volta a avisar.
    if (!sujo) liberado.current = false
  })

  // Função estável, lida na hora da navegação: o estado da última renderização vale, mesmo quando
  // a pessoa escreve e clica num link em seguida.
  const bloquear = useCallback(
    ({ currentLocation, nextLocation }: { currentLocation: Location; nextLocation: Location }) =>
      sujoRef.current &&
      !liberado.current &&
      (currentLocation.pathname !== nextLocation.pathname || Boolean(tambem.current?.(currentLocation, nextLocation))),
    [],
  )
  const blocker = useBlocker(bloquear)

  useEffect(() => {
    if (!sujo) return
    const avisar = (evento: BeforeUnloadEvent) => {
      if (liberado.current) return
      evento.preventDefault()
      // Navegadores antigos só mostram o aviso com returnValue preenchido.
      evento.returnValue = ''
    }
    window.addEventListener('beforeunload', avisar)
    return () => window.removeEventListener('beforeunload', avisar)
  }, [sujo])

  // Saída dentro da página esperando a confirmação.
  const [acaoPendente, setAcaoPendente] = useState<(() => void) | null>(null)
  const bloqueado = blocker.state === 'blocked'
  const aberto = bloqueado || acaoPendente !== null

  const confirmar = (acao: () => void) => {
    if (sujoRef.current && !liberado.current) setAcaoPendente(() => acao)
    else acao()
  }

  const descartar = () => {
    liberado.current = true
    if (bloqueado) blocker.proceed()
    if (acaoPendente) {
      const acao = acaoPendente
      setAcaoPendente(null)
      acao()
    }
  }

  const ficar = () => {
    if (bloqueado) blocker.reset()
    setAcaoPendente(null)
    // Quem fica volta ao texto (o foco só pode sair do diálogo depois que ele fecha).
    const campo = opcoes.campo?.current
    if (campo) window.setTimeout(() => campo.isConnected && campo.focus(), 0)
  }

  const dialogo: ReactNode = (
    <ConfirmDialog
      aberto={aberto}
      aoMudar={(abrir) => {
        if (!abrir) ficar()
      }}
      titulo={textos.titulo}
      descricao={textos.descricao}
      confirmar={textos.descartar}
      cancelar={textos.ficar}
      perigo
      aoConfirmar={descartar}
    />
  )

  return {
    dialogo,
    confirmar,
    /** Vai navegar de propósito (enviou e abre o que criou): não avisa. */
    liberar: () => {
      liberado.current = true
    },
  }
}
