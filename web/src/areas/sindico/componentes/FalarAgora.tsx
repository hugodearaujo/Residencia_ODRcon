// Atalho para o WhatsApp da ODRCon, com a mensagem já começada (nome do condomínio incluído).

import { MessageCircle } from 'lucide-react'
import { useId } from 'react'
import { useConfigPublica } from '@/api/auth'
import { ButtonLink } from '@/components/ui'
import { cx } from '@/lib/cx'
import { linkWhatsapp } from '@/lib/formato'

export function FalarAgora({ condominio, className }: { condominio: string; className?: string }) {
  const config = useConfigPublica()
  const id = useId()
  const mensagem = `Olá, sou síndico do ${condominio} e preciso de ajuda com o painel.`
  return (
    <aside aria-labelledby={id} className={cx('rounded-md border border-fio bg-superficie p-5', className)}>
      <h2 id={id} className="text-lg font-semibold text-tinta">
        Prefere falar agora?
      </h2>
      <p className="mt-1 text-base text-tinta-2">Chame a equipe ODRCon no WhatsApp. A conversa já começa com o nome do condomínio.</p>
      <p className="placa-numero mt-4 text-2xl text-tinta">{config.suporteWhatsappExibicao}</p>
      <ButtonLink
        href={linkWhatsapp(config.suporteWhatsapp, mensagem)}
        variante="primario"
        icone={MessageCircle}
        larguraTotal
        className="mt-3"
        aria-label={`Abrir conversa com a ODRCon no WhatsApp, ${config.suporteWhatsappExibicao} (abre em nova aba)`}
      >
        Abrir no WhatsApp
      </ButtonLink>
    </aside>
  )
}
