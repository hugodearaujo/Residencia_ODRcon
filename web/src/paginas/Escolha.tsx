import type { LucideIcon } from 'lucide-react'
import { Building, ChevronRight, UsersRound } from 'lucide-react'
import { Link } from 'react-router'
import { Marca } from '@/components/Marca'
import { Card, CardContent } from '@/components/shadcn/card'
import { Item, ItemActions, ItemContent, ItemDescription, ItemMedia, ItemTitle } from '@/components/shadcn/item'
import { MarcaNoClaro, RodapeVersao } from '@/components/TelaInteira'
import { useTituloDocumento } from '@/components/ui/PageHeader'
import { ArteLogin } from '@/components/viz/ArteLogin'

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

/**
 * "/" — escolha da área antes do login, no mesmo cartão do login: a placa com a rua de prédios de
 * um lado e as duas entradas do outro. No celular, a marca acima do cartão.
 */
export function Escolha() {
  useTituloDocumento('Entrar')
  return (
    <div className="flex min-h-svh flex-col items-center justify-center px-4 py-8 sm:p-6 md:p-10">
      <div className="flex w-full max-w-sm flex-col gap-6 md:max-w-4xl">
        <header className="md:hidden">
          <MarcaNoClaro subtitulo="Painel de gestão" />
        </header>

        <Card className="gap-0 p-0">
          <CardContent className="grid gap-0 p-0 md:grid-cols-2">
            <header className="sobre-placa hidden min-h-[34rem] flex-col overflow-hidden md:flex">
              <div className="flex flex-col gap-10 px-8 pt-8 lg:px-10 lg:pt-10">
                <Marca />
                <p className="text-2xl font-semibold tracking-[-0.01em] text-gravado lg:text-3xl">Painel de gestão</p>
              </div>
              <ArteLogin area="odrcon" chao className="mt-auto h-72 shrink-0 px-8 pt-4 pb-8 lg:px-10" />
            </header>

            <main className="flex flex-col justify-center p-6 sm:p-8 lg:p-10">
              <h1 className="text-2xl font-semibold tracking-[-0.01em] text-foreground">Como você vai entrar?</h1>
              <p className="mt-1.5 text-base text-pretty text-muted-foreground">
                O painel tem uma entrada para cada lado da mediação. Use o mesmo e-mail e senha do portal da ODRCon.
              </p>
              <ul className="mt-7 flex flex-col gap-3">
                {OPCOES.map(({ para, titulo, texto, icone: Icone }) => (
                  <li key={para}>
                    <Item asChild variant="outline" className="flex-nowrap gap-4 rounded-lg p-4 shadow-xs hover:bg-muted">
                      <Link to={para}>
                        <ItemMedia>
                          <span className="flex size-10 items-center justify-center rounded-lg bg-placa text-gravado">
                            <Icone className="size-5" aria-hidden />
                          </span>
                        </ItemMedia>
                        <ItemContent className="min-w-0 gap-0.5">
                          <ItemTitle className="line-clamp-none text-lg font-semibold text-foreground">{titulo}</ItemTitle>
                          <ItemDescription className="line-clamp-none text-base text-pretty">{texto}</ItemDescription>
                        </ItemContent>
                        <ItemActions>
                          <ChevronRight
                            className="size-5 text-muted-foreground transition-transform duration-150 group-hover/item:translate-x-0.5"
                            aria-hidden
                          />
                        </ItemActions>
                      </Link>
                    </Item>
                  </li>
                ))}
              </ul>
            </main>
          </CardContent>
        </Card>

        <footer>
          <RodapeVersao className="text-center" />
        </footer>
      </div>
    </div>
  )
}
