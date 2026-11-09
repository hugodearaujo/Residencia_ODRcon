import { RotateCw } from 'lucide-react'
import { mensagemDeErro } from '@/api/http'
import { Button } from './ui/Button'
import { Marca } from './Marca'

/** Enquanto a sessão carrega: o esqueleto do shell (barras na placa, como o painel de verdade), sem piscar conteúdo. */
export function TelaCarregando() {
  return (
    <div role="status" className="min-h-dvh lg:grid lg:grid-cols-[16rem_minmax(0,1fr)]">
      <span className="sr-only">Carregando o painel…</span>
      <div className="sobre-placa hidden lg:block" />
      <div className="flex flex-col">
        <div className="sobre-placa h-14 lg:hidden" />
        <div className="sobre-placa hidden h-16 border-b border-placa-fio lg:block" />
      </div>
    </div>
  )
}

/** Falha que impede abrir o painel (servidor fora do ar, sem conexão). */
export function TelaFalha({ erro, aoTentarDeNovo }: { erro: unknown; aoTentarDeNovo?: () => void }) {
  return (
    <div className="flex min-h-dvh flex-col">
      <header className="sobre-placa px-6 py-5">
        <Marca />
      </header>
      <main className="mx-auto flex w-full max-w-lg flex-1 flex-col justify-center gap-4 px-6 py-12">
        <h1 className="text-2xl font-semibold text-tinta">Não foi possível abrir o painel</h1>
        <p className="text-base text-tinta-2">{mensagemDeErro(erro)}</p>
        {aoTentarDeNovo && (
          <div>
            <Button variante="primario" icone={RotateCw} onClick={aoTentarDeNovo}>
              Tentar de novo
            </Button>
          </div>
        )}
      </main>
    </div>
  )
}
