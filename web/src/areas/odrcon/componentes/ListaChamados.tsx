// Caixa de entrada dos chamados: não lidos em destaque, idade sem resposta e situação.

import { Hourglass, OctagonAlert } from 'lucide-react'
import { cn } from 'cn'
import type { ChamadoLinha } from '@/api/tipos'
import { Badge, RelativeTime, StatusChamadoBadge, TextLink, useAgora } from '@/components/ui'
import { formatarRelativo } from '@/lib/formato'
import { ROTULO_CATEGORIA_CHAMADO } from '@/lib/rotulos'
import { CLASSE_LINHA_LISTA, CLASSE_LISTA, NomeCondominio } from './comum'

const HORA = 3_600_000

/**
 * Tempo desde a última mensagem do síndico sem resposta da ODRCon, no mesmo formato das outras
 * idades da lista ("há 9 dias", "há 5 h"). O servidor manda horas inteiras (0 abaixo de uma hora).
 * Com 48 h ou mais é o "Agir agora" da visão geral: o octógono, no âmbar-terra da espera (o
 * vermelho fica para os casos críticos); antes disso, a ampulheta.
 */
export function SemResposta({ horas, className }: { horas: number; className?: string }) {
  const agora = useAgora()
  const atrasado = horas >= 48
  return (
    <Badge
      tom="pendente"
      icone={atrasado ? OctagonAlert : Hourglass}
      className={cn(atrasado && 'font-semibold', className)}
    >
      Sem resposta {horas < 1 ? 'há menos de 1 h' : formatarRelativo(agora - horas * HORA, agora)}
    </Badge>
  )
}

/**
 * Lista de chamados. Fora de cartão (a página Suporte) fica num contêiner com fio, como a tabela;
 * dentro de um cartão (o condomínio) vai de ponta a ponta, sem borda nem fundo próprios.
 */
export function ListaChamados({
  chamados,
  mostrarCondominio = true,
  className,
}: {
  chamados: ChamadoLinha[]
  mostrarCondominio?: boolean
  className?: string
}) {
  return (
    // Contêiner: numa lista estreita (celular pequeno, letra grande) o ponto de não lido entra na
    // linha do assunto, para o texto ficar com a largura toda.
    <ul className={cn(CLASSE_LISTA, '@container/chamados', className)}>
      {chamados.map((c) => (
        <ItemChamado key={c.id} chamado={c} mostrarCondominio={mostrarCondominio} />
      ))}
    </ul>
  )
}

/**
 * O ponto de não lido: cheio na cor da marca (no alto contraste, na cor do texto, que o modo não
 * apaga). Lido não tem marca nenhuma, só o lugar dela, para os assuntos ficarem alinhados: um anel
 * vazio parecia um botão de opção.
 */
function PontoNaoLido({ naoLido, className }: { naoLido: boolean; className?: string }) {
  return (
    <span
      aria-hidden
      className={cn('size-2 shrink-0 rounded-full', naoLido && 'bg-primary forced-colors:bg-[CanvasText]', className)}
    />
  )
}

function ItemChamado({ chamado: c, mostrarCondominio }: { chamado: ChamadoLinha; mostrarCondominio: boolean }) {
  return (
    <li
      className={cn(
        'relative flex flex-col gap-2 py-3.5 transition-colors duration-150 sm:flex-row sm:items-start sm:gap-6',
        CLASSE_LINHA_LISTA,
        c.naoLido ? 'bg-primary/5 hover:bg-primary/10' : 'hover:bg-muted/50',
      )}
    >
      <div className="flex min-w-0 flex-1 gap-3">
        <PontoNaoLido naoLido={c.naoLido} className="mt-2 hidden @[20rem]/chamados:block" />
        <div className="min-w-0 wrap-anywhere">
          {c.naoLido && <PontoNaoLido naoLido className="mr-2 inline-block align-middle @[20rem]/chamados:hidden" />}
          <TextLink variante="linha" to={`/odrcon/suporte/${c.id}`} className={c.naoLido ? undefined : 'font-medium'}>
            {c.naoLido && <span className="sr-only">Não lido: </span>}
            {c.assunto}
          </TextLink>
          <p className="mt-0.5 text-sm text-muted-foreground">
            {mostrarCondominio && (
              <>
                <NomeCondominio nome={c.condominio.nome} demo={c.condominio.demo} compacta="celular" />
                {' · '}
              </>
            )}
            {ROTULO_CATEGORIA_CHAMADO[c.categoria]} · aberto <RelativeTime em={c.abertoEm} />
          </p>
        </div>
      </div>
      {/* Situação e idade à direita no computador; no celular, embaixo, alinhadas com o assunto.
          "Atualizado há N dias" quebra a linha quando não cabe (letra grande), em vez de ser cortado. */}
      <div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1.5 @[20rem]/chamados:max-sm:pl-5 sm:max-w-[18rem] sm:shrink-0 sm:flex-col sm:items-end">
        <span className="flex max-w-full flex-wrap items-center gap-1.5 sm:justify-end">
          {c.semRespostaHaHoras !== null && c.status !== 'resolvido' && <SemResposta horas={c.semRespostaHaHoras} />}
          <StatusChamadoBadge status={c.status} />
        </span>
        <span className="text-sm text-muted-foreground sm:whitespace-nowrap">
          Atualizado <RelativeTime em={c.atualizadoEm} />
        </span>
      </div>
    </li>
  )
}
