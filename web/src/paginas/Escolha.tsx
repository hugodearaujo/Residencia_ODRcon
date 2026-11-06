import type { LucideIcon } from 'lucide-react'
import { Building, ChevronRight, UsersRound } from 'lucide-react'
import { Link } from 'react-router'
import { Marca } from '@/components/Marca'
import { useTituloDocumento } from '@/components/ui/PageHeader'
import { VERSAO } from '@/lib/versao'

const OPCOES: { para: string; titulo: string; texto: string; icone: LucideIcon }[] = [
  {
    para: '/sindico/entrar',
    titulo: 'Sou síndico',
    texto: 'Veja o que está com você e as mediações do seu condomínio.',
    icone: Building,
  },
  {
    para: '/odrcon/entrar',
    titulo: 'Sou da equipe ODRCon',
    texto: 'Acompanhe a carteira de condomínios e os chamados dos síndicos.',
    icone: UsersRound,
  },
]

/** "/" — escolha da área antes do login. */
export function Escolha() {
  useTituloDocumento('Entrar')
  return (
    <div className="flex min-h-dvh flex-col">
      <header className="sobre-placa">
        <div className="mx-auto w-full max-w-3xl px-6 py-5">
          <Marca subtitulo="Painel de gestão" />
        </div>
      </header>
      <main className="mx-auto w-full max-w-3xl flex-1 px-6 py-10 lg:py-16">
        <h1 className="text-2xl font-semibold text-tinta lg:text-3xl">Como você vai entrar?</h1>
        <p className="mt-2 max-w-[60ch] text-lg text-tinta-2">
          O painel tem uma entrada para cada lado da mediação. Use o mesmo e-mail e senha do portal da ODRCon.
        </p>
        <ul className="mt-8 border-y border-fio">
          {OPCOES.map(({ para, titulo, texto, icone: Icone }) => (
            <li key={para} className="border-b border-fio last:border-b-0">
              <Link
                to={para}
                className="group flex items-center gap-4 rounded-sm px-2 py-5 transition-colors duration-150 hover:bg-superficie sm:px-4"
              >
                <span className="flex size-12 shrink-0 items-center justify-center rounded-md bg-placa text-gravado">
                  <Icone className="size-6" aria-hidden />
                </span>
                <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                  <span className="text-xl font-semibold text-tinta">{titulo}</span>
                  <span className="text-base text-tinta-2">{texto}</span>
                </span>
                <ChevronRight
                  className="size-5 shrink-0 text-tinta-2 transition-transform duration-150 group-hover:translate-x-0.5"
                  aria-hidden
                />
              </Link>
            </li>
          ))}
        </ul>
      </main>
      <footer className="mx-auto w-full max-w-3xl px-6 pb-6 text-xs text-tinta-2">ODRCon · versão {VERSAO}</footer>
    </div>
  )
}
