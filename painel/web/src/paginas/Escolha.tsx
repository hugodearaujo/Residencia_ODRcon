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
 * Com a letra do navegador grande num celular, tudo cabe no cartão: a coluna é `minmax(0, 1fr)` (o
 * conteúdo quebra em vez de alargá-la), a folga cai para 16 px num cartão estreito e, numa lista
 * estreita, cada entrada põe o texto embaixo do ícone e da seta, na largura toda.
 */
export function Escolha() {
  useTituloDocumento('Entrar')
  return (
    <div className="flex min-h-svh flex-col items-center justify-center px-4 py-8 sm:p-6 md:p-10">
      <div className="flex w-full max-w-sm flex-col gap-6 md:max-w-4xl">
        <header className="md:hidden">
          <MarcaNoClaro subtitulo="Painel de gestão" />
        </header>

        <Card className="@container/cartao gap-0 p-0">
          <CardContent className="grid grid-cols-1 gap-0 p-0 md:grid-cols-2">
            {/* Os cantos da esquerda acompanham os do cartão (que não corta o que passa da borda). */}
            <header className="sobre-placa hidden min-h-[34rem] flex-col overflow-hidden rounded-l-xl md:flex">
              <div className="flex flex-col gap-10 px-8 pt-8 lg:px-10 lg:pt-10">
                <Marca />
                <p className="text-2xl font-semibold tracking-[-0.01em] text-gravado lg:text-3xl">Painel de gestão</p>
              </div>
              <ArteLogin area="odrcon" chao className="mt-auto h-72 shrink-0 px-8 pt-4 pb-8 lg:px-10" />
            </header>

            <main className="flex min-w-0 flex-col justify-center p-6 wrap-break-word @max-[22rem]/cartao:p-4 sm:p-8 lg:p-10">
              <h1 className="text-2xl font-semibold tracking-[-0.01em] text-foreground">Como você vai entrar?</h1>
              <p className="mt-1.5 text-base text-pretty text-muted-foreground">
                O painel tem uma entrada para cada lado da mediação. Use o mesmo e-mail e senha do portal da ODRCon.
              </p>
              {/* Uma lista dividida dentro do cartão (nunca cartão dentro de cartão): as linhas, sem borda
                  nem sombra próprias, ganham o fundo suave no hover e a seta, como "Com você agora". */}
              <ul className="@container/opcoes mt-6 flex flex-col divide-y">
                {OPCOES.map(({ para, titulo, texto, icone: Icone }) => (
                  <li key={para} className="py-1.5 first:pt-0 last:pb-0">
                    <Item
                      asChild
                      className="-mx-3 gap-4 rounded-md px-3 py-3 hover:bg-muted @max-[16rem]/opcoes:gap-x-2 @max-[16rem]/opcoes:gap-y-2.5"
                    >
                      <Link to={para}>
                        <ItemMedia>
                          <span className="flex size-10 items-center justify-center rounded-lg bg-placa text-gravado">
                            <Icone className="size-5" aria-hidden />
                          </span>
                        </ItemMedia>
                        <ItemContent className="min-w-0 gap-0.5 @max-[16rem]/opcoes:order-last @max-[16rem]/opcoes:basis-full">
                          <ItemTitle className="line-clamp-none w-auto text-lg font-semibold text-foreground">{titulo}</ItemTitle>
                          <ItemDescription className="line-clamp-none text-base text-pretty @max-[16rem]/opcoes:hyphens-auto">
                            {texto}
                          </ItemDescription>
                        </ItemContent>
                        <ItemActions className="@max-[16rem]/opcoes:ml-auto">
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
