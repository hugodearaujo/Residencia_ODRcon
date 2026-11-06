import { useMemo } from 'react'
import { useSearchParams } from 'react-router'

/**
 * Filtros guardados na URL (?estado=...&pagina=2): recarregar, voltar e compartilhar mantêm a lista.
 *
 *   const [filtros, mudar, limpar] = useFiltrosUrl({ estado: '', mes: '', unidade: '', pagina: '1' })
 *   useDialogos(cid, { estado: filtros.estado || undefined, pagina: Number(filtros.pagina) })
 *   mudar({ estado: 'ENCERRADO_COM_ACORDO' })   // mudar qualquer filtro volta para a página 1
 *
 * Valores iguais ao padrão saem da URL. Os valores são sempre texto.
 */
export function useFiltrosUrl<T extends Record<string, string>>(
  padroes: T,
): [T, (mudancas: Partial<T>) => void, () => void] {
  const [parametros, setParametros] = useSearchParams()
  const texto = parametros.toString()
  const chavePadroes = JSON.stringify(padroes)

  const valores = useMemo(() => {
    const atuais = new URLSearchParams(texto)
    const base = JSON.parse(chavePadroes) as T
    return Object.fromEntries(Object.entries(base).map(([chave, padrao]) => [chave, atuais.get(chave) ?? padrao])) as T
  }, [texto, chavePadroes])

  const mudar = (mudancas: Partial<T>) =>
    setParametros(
      (atual) => {
        const novo = new URLSearchParams(atual)
        for (const [chave, valor] of Object.entries(mudancas)) {
          if (valor === undefined || valor === '' || valor === padroes[chave]) novo.delete(chave)
          else novo.set(chave, valor)
        }
        if ('pagina' in padroes && !('pagina' in mudancas)) novo.delete('pagina')
        return novo
      },
      { replace: true },
    )

  const limpar = () =>
    setParametros(
      (atual) => {
        const novo = new URLSearchParams(atual)
        for (const chave of Object.keys(padroes)) novo.delete(chave)
        return novo
      },
      { replace: true },
    )

  return [valores, mudar, limpar]
}
