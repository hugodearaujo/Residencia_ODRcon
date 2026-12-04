// Tabela visualmente oculta: o equivalente acessível de cada gráfico (leitor de tela).
// Fica dentro de um <div> oculto: uma <table> ignora width: 1px e alargaria a página.

export interface TabelaDadosProps {
  legenda: string
  colunas: string[]
  /** A primeira célula de cada linha vira o cabeçalho da linha. */
  linhas: string[][]
}

export function TabelaDados({ legenda, colunas, linhas }: TabelaDadosProps) {
  return (
    <div className="vz-oculto">
      <table>
        <caption>{legenda}</caption>
        <thead>
          <tr>
            {colunas.map((c) => (
              <th key={c} scope="col">
                {c}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {linhas.map((linha, i) => (
            <tr key={`${linha[0]}-${i}`}>
              {linha.map((celula, j) =>
                j === 0 ? (
                  <th key={j} scope="row">
                    {celula}
                  </th>
                ) : (
                  <td key={j}>{celula}</td>
                ),
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
