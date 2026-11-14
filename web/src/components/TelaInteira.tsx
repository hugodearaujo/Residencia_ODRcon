import { useQuery } from '@tanstack/react-query'
import { CloudOff, RotateCw } from 'lucide-react'
import { consultaSessao } from '@/api/auth'
import { mensagemDeErro } from '@/api/http'
import { Card, CardContent } from '@/components/shadcn/card'
import { cx } from '@/lib/cx'
import { VERSAO } from '@/lib/versao'
import { lerBarraAberta, MEDIDAS_BARRA } from '@/shell/moldura'
import { Button } from './ui/Button'
import { Skeleton } from './ui/Skeleton'
import { SimboloPredio } from './Marca'

/**
 * A marca no topo da barra lateral (sobre a placa): símbolo, "ODRCon" e o nome da área. O texto
 * alinha com os rótulos da navegação; recolhida a barra, some e fica o símbolo no centro. As medidas
 * são em rem, como as da barra: com a letra do navegador maior, o símbolo cresce junto e continua no centro.
 */
export function MarcaNaBarra({ nomeArea }: { nomeArea?: string }) {
  return (
    // No computador o overflow-hidden esconde o texto enquanto a barra recolhe aos ícones; no painel
    // do celular (que nunca recolhe) a marca pode quebrar a linha, para "ODRCon" não ser cortado
    // com a letra grande do navegador.
    <div className="flex min-w-0 flex-1 items-center gap-2 overflow-hidden py-1 pl-1.5 in-data-[mobile=true]:flex-wrap in-data-[mobile=true]:overflow-visible [&>svg]:h-8 [&>svg]:w-7">
      <SimboloPredio />
      <div className="flex min-w-0 flex-col leading-tight transition-opacity duration-200 ease-saida group-data-[collapsible=icon]:opacity-0">
        <span className="text-lg font-bold tracking-[-0.01em] text-gravado">ODRCon</span>
        {nomeArea && <span className="text-sm text-gravado-2">{nomeArea}</span>}
      </div>
    </div>
  )
}

/**
 * A marca sobre fundo claro (login no celular, escolha da área, erros fora do painel): o símbolo
 * numa placa azul, como ícone de aplicativo, e "ODRCon" em nanquim.
 */
export function MarcaNoClaro({ subtitulo, className }: { subtitulo?: string; className?: string }) {
  return (
    <div className={cx('flex items-center gap-3', className)}>
      <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-placa shadow-xs [&>svg]:h-6 [&>svg]:w-auto">
        <SimboloPredio />
      </span>
      <span className="flex min-w-0 flex-col leading-tight">
        <span className="text-lg font-bold tracking-[-0.01em] text-foreground">ODRCon</span>
        {subtitulo && <span className="text-sm text-muted-foreground">{subtitulo}</span>}
      </span>
    </div>
  )
}

/** "ODRCon · versão …", embaixo das telas de entrada. */
export function RodapeVersao({ className }: { className?: string }) {
  return <p className={cx('text-xs text-muted-foreground', className)}>ODRCon · versão {VERSAO}</p>
}

function areaDoEndereco(): 'sindico' | 'odrcon' | null {
  if (typeof window === 'undefined') return null
  const caminho = window.location.pathname
  return caminho.startsWith('/sindico') ? 'sindico' : caminho.startsWith('/odrcon') ? 'odrcon' : null
}

const NOME_AREA = { sindico: 'Painel do síndico', odrcon: 'Equipe ODRCon' } as const
const ITENS_AREA = { sindico: 7, odrcon: 4 } as const
const LARGURAS = ['w-24', 'w-20', 'w-28', 'w-24', 'w-16', 'w-28', 'w-20']

/**
 * Enquanto a sessão (ou a moldura) carrega: o esqueleto da moldura, com as mesmas medidas da de
 * verdade (barra aberta ou recolhida, como a pessoa deixou; cabeçalho de 56 px; painel claro com 8 px
 * de moldura no computador), para a tela não pular quando ela chega. Só a marca e formas, sem dados.
 */
export function TelaCarregando() {
  const area = areaDoEndereco()
  const aberta = lerBarraAberta()
  // Passivo (não pede nada): a sessão, quando já chegou, diz se há a troca de condomínio no topo.
  const { data: sessao } = useQuery({ ...consultaSessao, enabled: false })
  const troca = area === 'sindico' && (sessao?.condominios.length ?? 0) > 1
  const itens = area ? ITENS_AREA[area] : 5

  return (
    <div role="status" className={cx(MEDIDAS_BARRA, 'flex min-h-svh w-full lg:bg-sidebar')}>
      <span className="sr-only">Carregando o painel…</span>

      {/* Barra (computador), nas posições da de verdade: Sidebar p-2, cabeçalho, grupo e rodapé */}
      <div
        aria-hidden
        className={cx(
          'sobre-placa hidden shrink-0 flex-col p-2 lg:flex',
          aberta ? 'w-(--sidebar-width)' : 'w-[calc(var(--sidebar-width-icon)+(--spacing(4)))]',
        )}
      >
        <div className="flex flex-col gap-1 px-2 pb-2">
          <div className="flex min-h-14 shrink-0 items-center border-b border-sidebar-border">
            <MarcaNaBarra nomeArea={aberta && area ? NOME_AREA[area] : undefined} />
          </div>
          {troca && (
            <div className="pt-1">
              <Skeleton className="h-12 rounded-md bg-sidebar-accent" />
            </div>
          )}
        </div>
        <div className="flex flex-col gap-1 p-2">
          {Array.from({ length: itens }, (_, i) => (
            <div
              key={i}
              className={cx(
                'flex h-(--sidebar-item) items-center gap-3',
                aberta ? 'px-3' : 'px-[calc((var(--sidebar-item)-1.125rem)/2)]',
              )}
            >
              <Skeleton className="size-[1.125rem] shrink-0 rounded-sm bg-sidebar-accent" />
              {aberta && <Skeleton className={cx('h-3.5 rounded-sm bg-sidebar-accent', LARGURAS[i % LARGURAS.length])} />}
            </div>
          ))}
        </div>
        <div className="mt-auto p-2">
          <div
            className={cx(
              'flex items-center gap-3',
              aberta ? 'h-12 px-3' : 'h-(--sidebar-item) px-[calc((var(--sidebar-item)-2rem)/2)]',
            )}
          >
            <Skeleton className="size-8 shrink-0 rounded-full bg-sidebar-accent" />
            {aberta && (
              <div className="flex flex-1 flex-col gap-1.5">
                <Skeleton className="h-3 w-3/4 rounded-sm bg-sidebar-accent" />
                <Skeleton className="h-3 w-1/2 rounded-sm bg-sidebar-accent" />
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Painel claro, com o cabeçalho: botão do menu, fio e título */}
      <div
        aria-hidden
        className={cx(
          'flex min-w-0 flex-1 flex-col bg-background lg:m-2 lg:rounded-xl lg:shadow-sm',
          aberta ? 'lg:ml-0' : 'lg:ml-2',
        )}
      >
        <div className="flex h-14 shrink-0 items-center gap-2 border-b px-4 sm:px-6 lg:px-8">
          <span className="-ml-3 flex size-11 shrink-0 items-center justify-center lg:pointer-fine:-ml-2.5 lg:pointer-fine:size-10">
            <Skeleton className="size-5 rounded-sm" />
          </span>
          <span className="mr-1.5 h-5 w-px shrink-0 bg-border" />
          <Skeleton className="h-4 w-[min(16rem,45%)] rounded-sm" />
        </div>
      </div>
    </div>
  )
}

/** Falha que impede abrir o painel (servidor fora do ar, sem conexão). */
export function TelaFalha({ erro, aoTentarDeNovo }: { erro: unknown; aoTentarDeNovo?: () => void }) {
  return (
    <div className="flex min-h-svh flex-col items-center justify-center gap-6 px-4 py-8 sm:p-6 md:p-10">
      <header className="w-full max-w-md">
        <MarcaNoClaro />
      </header>
      <main className="w-full max-w-md">
        {/* Cartão estreito (celular com a letra grande): a folga cai para 16 px e a palavra longa quebra */}
        <Card className="@container/cartao gap-0 p-0">
          <CardContent className="flex flex-col items-start gap-4 p-6 wrap-break-word @max-[22rem]/cartao:p-4 sm:p-8">
            <span className="flex size-10 items-center justify-center rounded-lg bg-muted text-muted-foreground">
              <CloudOff className="size-5" aria-hidden />
            </span>
            <div className="flex max-w-full flex-col gap-1.5">
              <h1 className="text-xl font-semibold text-foreground">Não foi possível abrir o painel</h1>
              <p className="text-base text-muted-foreground">{mensagemDeErro(erro)}</p>
            </div>
            {aoTentarDeNovo && (
              <Button variante="primario" icone={RotateCw} onClick={aoTentarDeNovo}>
                Tentar de novo
              </Button>
            )}
          </CardContent>
        </Card>
      </main>
      <RodapeVersao className="w-full max-w-md" />
    </div>
  )
}
