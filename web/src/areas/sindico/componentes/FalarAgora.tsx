// Atalho para o WhatsApp da ODRCon, com a mensagem já começada (nome do condomínio incluído).

import { MessageCircle } from 'lucide-react'
import { useId } from 'react'
import { cn } from 'cn'
import { useConfigPublica } from '@/api/auth'
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/shadcn/card'
import { ButtonLink } from '@/components/ui'
import { linkWhatsapp } from '@/lib/formato'
import { CLASSE_CARTAO } from './CartaoPainel'

export function FalarAgora({ condominio, className }: { condominio: string; className?: string }) {
  const config = useConfigPublica()
  const id = useId()
  const mensagem = `Olá, sou síndico do ${condominio} e preciso de ajuda com o painel.`
  return (
    <aside aria-labelledby={id} className={cn('min-w-0', className)}>
      <Card className={CLASSE_CARTAO}>
        <CardHeader>
          <CardTitle className="text-lg font-semibold wrap-anywhere text-foreground">
            <h2 id={id}>Prefere falar agora?</h2>
          </CardTitle>
          <CardDescription className="text-pretty">
            Chame a equipe ODRCon no WhatsApp. A conversa já começa com o nome do condomínio.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <p className="placa-numero text-2xl text-foreground">{config.suporteWhatsappExibicao}</p>
        </CardContent>
        <CardFooter>
          <ButtonLink
            href={linkWhatsapp(config.suporteWhatsapp, mensagem)}
            variante="primario"
            icone={MessageCircle}
            larguraTotal
            aria-label={`Abrir conversa com a ODRCon no WhatsApp, ${config.suporteWhatsappExibicao} (abre em nova aba)`}
          >
            Abrir no WhatsApp
          </ButtonLink>
        </CardFooter>
      </Card>
    </aside>
  )
}
