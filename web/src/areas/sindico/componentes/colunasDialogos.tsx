// Colunas da tabela de diálogos (lista de Diálogos e "Diálogos recentes" da visão geral).

import { FileCheck2 } from 'lucide-react'
import type { DialogoLinha } from '@/api/tipos'
import { AceiteBadge, StatusBadge, type Coluna } from '@/components/ui'
import { formatarData } from '@/lib/formato'
import { MarcaNovo } from './marcas'
import { ParDeUnidades, PlacaUnidade, textoPar } from './Unidades'

export function colunasDialogos({ comAceite = true }: { comAceite?: boolean } = {}): Coluna<DialogoLinha>[] {
  const colunas: Coluna<DialogoLinha>[] = [
    {
      id: 'unidades',
      cabecalho: 'Unidades',
      principal: true,
      celula: (d) => (
        <span className="inline-flex flex-wrap items-center gap-x-2.5 gap-y-1">
          <ParDeUnidades dialogo={d} />
          {d.novo && <MarcaNovo />}
        </span>
      ),
    },
    {
      id: 'aberto',
      cabecalho: 'Aberto em',
      celula: (d) => <time dateTime={d.abertoEm}>{formatarData(d.abertoEm)}</time>,
      className: 'whitespace-nowrap lg:w-32',
    },
    {
      id: 'situacao',
      cabecalho: 'Situação',
      celula: (d) => <StatusBadge estado={d.estado} />,
    },
  ]
  if (comAceite) {
    colunas.push({
      id: 'aceite',
      cabecalho: 'Termo de aceite',
      // Cada parte numa linha; sem lugar (celular estreito, texto grande), a etiqueta desce para
      // baixo da placa em vez de empurrar a página para o lado.
      celula: (d) => (
        <span className="inline-flex max-w-full min-w-0 flex-col gap-1 max-lg:items-end">
          <span className="inline-flex max-w-full flex-wrap items-center gap-x-2 gap-y-1 max-lg:justify-end">
            <PlacaUnidade nome={d.unidadeRequerente} tamanho="sm" />
            <AceiteBadge aceite={d.aceite.requerente} />
          </span>
          <span className="inline-flex max-w-full flex-wrap items-center gap-x-2 gap-y-1 max-lg:justify-end">
            {d.unidadeRequerida ? (
              <PlacaUnidade nome={d.unidadeRequerida} tamanho="sm" />
            ) : (
              <span className="text-sm font-medium text-tinta-2">Você</span>
            )}
            <AceiteBadge aceite={d.aceite.requerido} />
          </span>
        </span>
      ),
    })
  }
  colunas.push({
    id: 'acordo',
    cabecalho: 'Termo de acordo',
    celula: (d) =>
      d.temTermoAcordo ? (
        <span className="inline-flex items-center gap-1.5 font-medium text-acordo">
          <FileCheck2 className="size-4 shrink-0" aria-hidden />
          Disponível
        </span>
      ) : (
        <span className="text-tinta-2">
          <span aria-hidden>—</span>
          <span className="sr-only">Não há</span>
        </span>
      ),
  })
  return colunas
}

/** Rótulo acessível do link da linha: "Diálogo Apto 304 com Apto 204, aberto em 02/11/2026, novo". */
export function rotuloLinkDialogo(d: DialogoLinha): string {
  return `Diálogo ${textoPar(d)}, aberto em ${formatarData(d.abertoEm)}${d.novo ? ', novo' : ''}`
}
