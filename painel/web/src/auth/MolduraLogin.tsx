// A moldura das telas de fora do painel (entrar, esqueci a senha, criar senha nova): o cartão
// centrado no chão, com a placa azul e a arte da área de um lado e o conteúdo do outro.

import { Fragment, useEffect, useRef, useState, type ReactNode, type Ref } from 'react'
import { useConfigPublica } from '@/api/auth'
import type { Area } from '@/api/tipos'
import { Marca } from '@/components/Marca'
import { Card, CardContent } from '@/components/shadcn/card'
import { MarcaNoClaro, RodapeVersao } from '@/components/TelaInteira'
import { TextLink } from '@/components/ui/TextLink'
import { ArteLogin } from '@/components/viz/ArteLogin'
import { cx } from '@/lib/cx'
import { linkWhatsapp } from '@/lib/formato'

export const TEXTOS: Record<Area, { nome: string; frase: string; outra: { pergunta: string; rotulo: string; para: string } }> = {
  sindico: {
    nome: 'Painel do síndico',
    frase: 'Veja o que está com você e acompanhe as mediações do seu condomínio, sem expor a conversa entre vizinhos.',
    outra: { pergunta: 'É da equipe ODRCon?', rotulo: 'Entrar na área da equipe', para: '/odrcon/entrar' },
  },
  odrcon: {
    nome: 'Equipe ODRCon',
    frase: 'Acompanhe a carteira de condomínios, o resultado das mediações e os chamados dos síndicos.',
    outra: { pergunta: 'É síndico?', rotulo: 'Entrar no painel do síndico', para: '/sindico/entrar' },
  },
}

/** Quanto vale o link de criar senha nova (RedefinicaoDeSenha.VALIDADE na API). */
export const VALIDADE_LINK = '1 hora'

export const EMAIL_VALIDO = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

/** O e-mail que outra tela do login passou pela navegação (state), para não digitar de novo. */
export function emailDoEstado(estado: unknown): string {
  const email = (estado as { email?: unknown } | null)?.email
  return typeof email === 'string' ? email : ''
}

/**
 * A placa azul do cartão (a partir de 768 px): a marca, o nome da área, a frase e a arte do prédio
 * (síndico) ou da rua de prédios (ODRCon) apoiada no pé do cartão. É o banner da página.
 */
function PlacaDoLogin({ area }: { area: Area }) {
  const textos = TEXTOS[area]
  return (
    // Os cantos da esquerda acompanham os do cartão (que não corta o que passa da borda).
    <header className="sobre-placa relative hidden min-h-[34rem] flex-col overflow-hidden rounded-l-xl md:flex">
      <div className="flex flex-col gap-10 px-8 pt-8 lg:px-10 lg:pt-10">
        <Marca />
        <div>
          <p className="text-2xl font-semibold tracking-[-0.01em] text-balance text-gravado lg:text-3xl">{textos.nome}</p>
          <p className="mt-2 max-w-[46ch] text-base text-pretty text-gravado-2">{textos.frase}</p>
        </div>
      </div>
      <ArteLogin area={area} chao className="mt-auto h-72 shrink-0 px-8 pt-4 pb-8 lg:px-10" />
    </header>
  )
}

/**
 * O cartão fica centrado na tela, e parado quando aparecem os erros: no envio, a posição
 * centrada vira fixa, e o que cresce (as mensagens dos campos, o aviso) empurra só o que vem embaixo,
 * em vez de subir o cartão pela metade do que cresceu. Mudar a largura da janela solta (volta a centrar).
 */
export function useTopoFixo() {
  const ref = useRef<HTMLDivElement>(null)
  const [topo, setTopo] = useState<number | null>(null)
  useEffect(() => {
    if (topo === null) return
    // Só a largura: no celular a altura muda com a barra do navegador e com o teclado.
    const largura = window.innerWidth
    const soltar = () => {
      if (window.innerWidth !== largura) setTopo(null)
    }
    window.addEventListener('resize', soltar)
    return () => window.removeEventListener('resize', soltar)
  }, [topo])
  const fixar = () => {
    const el = ref.current
    const pai = el?.parentElement
    if (!el || !pai || topo !== null) return
    setTopo(el.getBoundingClientRect().top - pai.getBoundingClientRect().top)
  }
  return { ref, topo, fixar }
}

export type TopoFixo = ReturnType<typeof useTopoFixo>

/** O cartão com a placa da área ao lado (a partir de 768 px) e o conteúdo na coluna do formulário. */
export function MolduraLogin({ area, posicao, children }: { area: Area; posicao: TopoFixo; children: ReactNode }) {
  const textos = TEXTOS[area]
  return (
    <div
      className={cx('flex min-h-svh flex-col items-center px-4 py-8 sm:p-6 md:p-10', posicao.topo === null && 'justify-center')}
      style={posicao.topo === null ? undefined : { paddingTop: posicao.topo }}
    >
      <div ref={posicao.ref} className="flex w-full max-w-sm flex-col gap-6 md:max-w-4xl">
        {/* No celular a placa sai do cartão: fica a marca, acima dele (e ela é o banner) */}
        <header className="md:hidden">
          <MarcaNoClaro subtitulo={textos.nome} />
        </header>

        {/* Com a letra grande num celular: a coluna é minmax(0, 1fr) (o conteúdo quebra em vez de
            alargá-la) e a folga cai para 16 px num cartão estreito. */}
        <Card className="@container/cartao gap-0 p-0">
          <CardContent className="grid grid-cols-1 gap-0 p-0 md:grid-cols-2">
            <PlacaDoLogin area={area} />

            {/* O conteúdo começa no alto da coluna (como no login-04): quando os erros aparecem, o título
                fica onde estava, mesmo que a placa ao lado seja mais alta. */}
            <main className="flex min-w-0 flex-col p-6 wrap-break-word @max-[22rem]/cartao:p-4 sm:p-8 lg:p-10">{children}</main>
          </CardContent>
        </Card>

        <footer>
          <RodapeVersao className="text-center" />
        </footer>
      </div>
    </div>
  )
}

/** Título e frase do alto da coluna. O título recebe o foco quando a tela troca de estado (tabIndex -1). */
export function CabecalhoLogin({ titulo, children, tituloRef }: { titulo: ReactNode; children?: ReactNode; tituloRef?: Ref<HTMLHeadingElement> }) {
  return (
    <div className="flex flex-col gap-1.5 text-center">
      <h1 ref={tituloRef} tabIndex={tituloRef ? -1 : undefined} className="text-2xl font-semibold tracking-[-0.01em] text-foreground outline-none">
        {titulo}
      </h1>
      {children && <p className="text-base text-balance text-muted-foreground">{children}</p>}
    </div>
  )
}

/** O pé da coluna: as linhas de ajuda, separadas do formulário por um fio. */
export function RodapeLogin({ children }: { children: ReactNode }) {
  return <div className="mt-7 flex flex-col gap-2.5 border-t pt-6 text-center text-base text-muted-foreground">{children}</div>
}

/** "<pergunta> Fale com a ODRCon no WhatsApp (79) 99815-0492", com a mensagem já escrita. */
export function AjudaWhatsapp({ pergunta, mensagem }: { pergunta: string; mensagem: string }) {
  const config = useConfigPublica()
  return (
    <p>
      {pergunta}{' '}
      <TextLink href={linkWhatsapp(config.suporteWhatsapp, mensagem)}>Fale com a ODRCon no WhatsApp</TextLink>{' '}
      {/* Um bloco só: o número desce inteiro para a linha de baixo; quebra só no espaço depois do
          DDD, e só se nem uma linha inteira o comporta (letra grande num celular estreito). */}
      <span className="inline-block max-w-full tabular-nums">
        {config.suporteWhatsappExibicao.split(' ').map((parte, i) => (
          <Fragment key={i}>
            {i > 0 && ' '}
            <span className="whitespace-nowrap">{parte}</span>
          </Fragment>
        ))}
      </span>
    </p>
  )
}
