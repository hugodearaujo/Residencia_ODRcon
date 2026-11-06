// A senha temporária, mostrada uma única vez: em destaque como uma plaquinha, com botão de copiar
// e a orientação de como entregar ao síndico.

import { Check, Copy, KeyRound, MessageSquareText } from 'lucide-react'
import { useEffect, useId, useState, type ReactNode } from 'react'
import { Button, toast } from '@/components/ui'
import { cx } from '@/lib/cx'
import { copiarTexto } from './comum'

export function PainelSenha({
  senha,
  titulo = 'Senha temporária',
  mensagem,
  children,
  className,
}: {
  senha: string
  titulo?: string
  /** Mensagem pronta para mandar ao síndico (endereço, e-mail e senha). */
  mensagem?: string
  /** Texto extra antes da orientação (para quem é a senha). */
  children?: ReactNode
  className?: string
}) {
  const [copiada, setCopiada] = useState(false)
  const idTitulo = useId()

  useEffect(() => {
    if (!copiada) return
    const t = window.setTimeout(() => setCopiada(false), 4000)
    return () => window.clearTimeout(t)
  }, [copiada])

  const copiar = async () => {
    if (await copiarTexto(senha)) {
      setCopiada(true)
      toast({ titulo: 'Senha copiada' })
    } else {
      toast({ titulo: 'Não foi possível copiar', descricao: 'Selecione a senha e copie com o teclado.', tom: 'erro' })
    }
  }

  const copiarMensagem = async () => {
    if (!mensagem) return
    if (await copiarTexto(mensagem)) toast({ titulo: 'Mensagem copiada', descricao: 'Cole no WhatsApp do síndico.' })
    else toast({ titulo: 'Não foi possível copiar', tom: 'erro' })
  }

  return (
    <section aria-labelledby={idTitulo} className={cx('rounded-md border border-fio bg-superficie p-5 lg:p-6', className)}>
      <h2 id={idTitulo} className="flex items-center gap-2 text-xl font-semibold text-tinta">
        <KeyRound className="size-5 text-marca" aria-hidden />
        {titulo}
      </h2>
      {children && <div className="mt-2 max-w-[60ch] text-base text-tinta">{children}</div>}
      <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center">
        <output
          aria-label="Senha temporária"
          className="sobre-placa inline-flex min-h-14 items-center justify-center rounded-sm px-5 text-2xl font-semibold tracking-[0.14em] select-all sm:justify-start"
        >
          {senha}
        </output>
        <Button icone={copiada ? Check : Copy} onClick={() => void copiar()} aria-live="polite">
          {copiada ? 'Copiada' : 'Copiar senha'}
        </Button>
        {mensagem && (
          <Button variante="discreto" icone={MessageSquareText} onClick={() => void copiarMensagem()}>
            Copiar mensagem pronta
          </Button>
        )}
      </div>
      <ul className="mt-4 flex max-w-[60ch] list-disc flex-col gap-1 pl-5 text-base text-tinta-2 marker:text-fio-controle">
        <li>Envie ao síndico por um canal seguro, como o WhatsApp dele. Não mande por e-mail aberto a outras pessoas.</li>
        <li>Ele entra com o e-mail e esta senha e troca a senha em Minha conta.</li>
        <li className="font-medium text-tinta">Esta senha aparece só agora: anote ou copie antes de sair da página.</li>
      </ul>
    </section>
  )
}

/** Mensagem pronta com o endereço do painel, o e-mail de acesso e a senha temporária. */
export function mensagemDeAcesso({ nome, email, senha }: { nome: string; email: string; senha: string }): string {
  const primeiroNome = nome.trim().split(/\s+/)[0] ?? ''
  return [
    `Olá${primeiroNome ? `, ${primeiroNome}` : ''}! Seu acesso ao painel do síndico da ODRCon está pronto.`,
    `Endereço: ${window.location.origin}/sindico/entrar`,
    `E-mail: ${email}`,
    `Senha temporária: ${senha}`,
    'No primeiro acesso, troque a senha em Minha conta.',
  ].join('\n')
}
