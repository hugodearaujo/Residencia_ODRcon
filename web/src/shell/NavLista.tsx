import type { LucideIcon } from 'lucide-react'
import { NavLink } from 'react-router'
import { Contador } from '@/components/ui/Badge'
import { cx } from '@/lib/cx'

export interface ItemNav {
  para: string
  rotulo: string
  icone: LucideIcon
  /** Só ativo no caminho exato (páginas índice como "Visão geral"). */
  exato?: boolean
  contador?: number
  /** Leitura do contador para leitores de tela: "3 casos esperando você". */
  rotuloContador?: string
  aoClicar?: () => void
}

/** Lista de navegação sobre a placa: item atual vira placa branca com texto azul (como andar aceso no painel). */
export function NavLista({ itens, aoNavegar }: { itens: ItemNav[]; aoNavegar?: () => void }) {
  return (
    <ul className="flex flex-col gap-0.5">
      {itens.map((item) => {
        const Icone = item.icone
        return (
          <li key={item.para + item.rotulo}>
            <NavLink
              to={item.para}
              end={item.exato}
              onClick={() => {
                item.aoClicar?.()
                aoNavegar?.()
              }}
              className={({ isActive }) =>
                cx(
                  'group flex min-h-11 items-center gap-3 rounded-sm px-3 text-base transition-colors duration-150 lg:min-h-10',
                  isActive
                    ? // No alto contraste do Windows o fundo some: o item atual vira o realce do sistema.
                      'bg-gravado font-semibold text-placa forced-colors:bg-[Highlight] forced-colors:text-[HighlightText] forced-colors:forced-color-adjust-none'
                    : 'text-gravado-2 hover:bg-placa-2 hover:text-gravado',
                )
              }
            >
              {({ isActive }) => (
                <>
                  <Icone className="size-[1.125rem] shrink-0" aria-hidden />
                  <span className="min-w-0 flex-1 truncate">{item.rotulo}</span>
                  {item.contador ? (
                    <Contador valor={item.contador} sobrePlaca={!isActive} rotulo={item.rotuloContador} />
                  ) : null}
                </>
              )}
            </NavLink>
          </li>
        )
      })}
    </ul>
  )
}

/** Botão com cara de item de navegação (ex.: "Sair"). */
export function BotaoNav({ icone: Icone, rotulo, aoClicar }: { icone: LucideIcon; rotulo: string; aoClicar: () => void }) {
  return (
    <button
      type="button"
      onClick={aoClicar}
      className="flex min-h-11 w-full items-center gap-3 rounded-sm px-3 text-left text-base text-gravado-2 transition-colors duration-150 hover:bg-placa-2 hover:text-gravado lg:min-h-10"
    >
      <Icone className="size-[1.125rem] shrink-0" aria-hidden />
      <span className="min-w-0 flex-1 truncate">{rotulo}</span>
    </button>
  )
}
