// A senha temporária, mostrada uma única vez: em destaque como uma plaquinha, com botão de copiar
// e a orientação de como entregar ao síndico. É uma seção: sozinha na página vira cartão; dentro
// de outro cartão (a "Senha de acesso" do síndico) fica plana, com o título em h3.

import { Check, Copy, KeyRound, MessageSquareText } from 'lucide-react'
import { useEffect, useState, type ReactNode } from 'react'
import { Button, Section, toast } from '@/components/ui'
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
    <Section
      titulo={
        <span className="inline-flex items-center gap-2">
          <KeyRound className="size-5 shrink-0 text-primary" aria-hidden />
          {titulo}
        </span>
      }
      className={className}
    >
      {children && <div className="mb-4 max-w-[60ch] text-base text-foreground">{children}</div>}
      {/* A placa e os botões quebram a linha quando não cabem (coluna estreita, letra grande). */}
      <div className="flex flex-wrap items-center gap-3">
        <output
          aria-label="Senha temporária"
          className="sobre-placa inline-flex min-h-14 max-w-full items-center justify-center rounded-md px-5 text-2xl font-semibold tracking-[0.14em] wrap-anywhere select-all max-sm:w-full"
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
      <ul className="mt-4 flex max-w-[60ch] list-disc flex-col gap-1 pl-5 text-base text-muted-foreground marker:text-fio-controle">
        <li>Envie ao síndico por um canal seguro, como o WhatsApp dele. Não mande por e-mail aberto a outras pessoas.</li>
        <li>Ele entra com o e-mail e esta senha e troca a senha em Minha conta.</li>
        <li className="font-medium text-foreground">Esta senha aparece só agora: anote ou copie antes de sair da página.</li>
      </ul>
    </Section>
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
