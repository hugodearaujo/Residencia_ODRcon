import { ChevronDown, LogOut, UserRound } from 'lucide-react'
import type { Area, Sessao } from '@/api/tipos'
import { Menu, MenuContent, MenuItem, MenuLabel, MenuLinkItem, MenuSeparator, MenuTrigger } from '@/components/ui/Menu'
import { cx } from '@/lib/cx'
import { iniciais } from '@/lib/formato'
import { VERSAO } from '@/lib/versao'
import { useSairDaConta } from './useSair'

/**
 * Menu da conta na barra superior: nome, Minha conta, Sair e a versão publicada.
 * `celular`: só as iniciais (o nome fica para leitores de tela).
 */
export function MenuConta({
  area,
  sessao,
  sobrePlaca,
  celular,
}: {
  area: Area
  sessao: Sessao
  sobrePlaca?: boolean
  celular?: boolean
}) {
  const { sair } = useSairDaConta(area)
  const { nome, email } = sessao.usuario
  return (
    <Menu>
      <MenuTrigger
        aria-label={`Conta de ${nome}`}
        className={cx(
          'flex min-h-11 items-center gap-2 rounded-sm pr-2 pl-1.5 transition-colors duration-150 lg:min-h-10',
          sobrePlaca ? 'text-gravado hover:bg-placa-2' : 'text-tinta hover:bg-superficie-2',
        )}
      >
        <span
          aria-hidden
          className={cx(
            'flex size-8 shrink-0 items-center justify-center rounded-full text-sm font-semibold',
            sobrePlaca ? 'bg-gravado text-placa' : 'bg-placa text-gravado',
          )}
        >
          {iniciais(nome)}
        </span>
        <span className={cx('max-w-[14rem] truncate text-base font-medium', celular ? 'sr-only' : 'max-xl:sr-only')}>
          {nome}
        </span>
        <ChevronDown className="size-4 shrink-0 opacity-70" aria-hidden />
      </MenuTrigger>
      <MenuContent className="w-64">
        <MenuLabel className="flex flex-col gap-0.5 py-2.5">
          <span className="truncate text-base font-semibold text-tinta">{nome}</span>
          <span className="truncate text-sm text-tinta-2">{email}</span>
        </MenuLabel>
        <MenuSeparator />
        <MenuLinkItem to={`/${area}/conta`} icone={UserRound}>
          Minha conta
        </MenuLinkItem>
        <MenuItem icone={LogOut} onSelect={sair}>
          Sair
        </MenuItem>
        <MenuSeparator />
        <p className="px-2.5 pt-1 pb-1.5 text-xs text-tinta-2">Versão {VERSAO}</p>
      </MenuContent>
    </Menu>
  )
}
