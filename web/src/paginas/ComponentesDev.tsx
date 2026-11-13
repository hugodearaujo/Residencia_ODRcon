// Só no dev server: /_componentes mostra os componentes compartilhados com dados de exemplo.
// Serve de referência para as páginas e para conferir estados (vazio, carregando, erro).

import { Filter, Inbox, Pencil, Plus, Trash2, UserPlus } from 'lucide-react'
import { useState } from 'react'
import { ApiError } from '@/api/http'
import type { DialogoLinha, Estado } from '@/api/tipos'
import {
  AceiteBadge,
  Badge,
  Button,
  ButtonLink,
  Callout,
  Checkbox,
  ConfirmDialog,
  Contador,
  DemoTag,
  DescriptionList,
  Dialog,
  DialogFechar,
  DocumentoTexto,
  EmptyState,
  ErrorState,
  Field,
  IconButton,
  Input,
  Menu,
  MenuContent,
  MenuItem,
  MenuSeparator,
  MenuTrigger,
  PageHeader,
  Pagination,
  RelativeTime,
  Section,
  SegmentedControl,
  Select,
  Skeleton,
  SkeletonTexto,
  StatusBadge,
  StatusChamadoBadge,
  Table,
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
  Textarea,
  TextLink,
  Timeline,
  toast,
  useOrdenacao,
  type Coluna,
} from '@/components/ui'
import { formatarData, formatarHoras, formatarMes, formatarPercentual, formatarRelativo, formatarTelefone } from '@/lib/formato'
import { ESTADOS, ROTULO_EVENTO, ROTULO_TIPO_DIALOGO, TOM_EVENTO } from '@/lib/rotulos'

const agora = Date.now()
const horasAtras = (h: number) => new Date(agora - h * 3_600_000).toISOString()

const DIALOGOS: DialogoLinha[] = ESTADOS.flatMap((estado: Estado, i) => [
  {
    id: `d${i}a`,
    tipo: 'VIZINHO',
    origem: null,
    estado,
    abertoEm: horasAtras(30 + i * 50),
    encerradoEm: estado.startsWith('ENCERRADO') ? horasAtras(5 + i) : null,
    atualizadoEm: horasAtras(5 + i),
    unidadeRequerente: `${i + 1}0${i + 1}`,
    unidadeRequerida: `${i + 3}0${i + 2}`,
    sindicoEParte: false,
    aceite: { requerente: 'ACEITO', requerenteEm: horasAtras(30 + i * 50), requerido: i === 0 ? 'PENDENTE' : 'ACEITO', requeridoEm: i === 0 ? null : horasAtras(20 + i * 40) },
    temTermoAcordo: estado === 'ENCERRADO_COM_ACORDO',
    novo: i === 1,
  },
])

const COLUNAS: Coluna<DialogoLinha>[] = [
  { id: 'unidades', cabecalho: 'Unidades', principal: true, celula: (d) => `${d.unidadeRequerente} e ${d.unidadeRequerida ?? 'síndico'}`, ordenarPor: (d) => d.unidadeRequerente },
  { id: 'tipo', cabecalho: 'Tipo', celula: (d) => ROTULO_TIPO_DIALOGO[d.tipo], ocultarNoMobile: true },
  { id: 'estado', cabecalho: 'Situação', celula: (d) => <StatusBadge estado={d.estado} />, ordenarPor: (d) => ESTADOS.indexOf(d.estado) },
  { id: 'aceite', cabecalho: 'Aceite', celula: (d) => <AceiteBadge aceite={d.aceite.requerido} /> },
  { id: 'aberto', cabecalho: 'Aberto', alinhar: 'direita', celula: (d) => <RelativeTime em={d.abertoEm} />, ordenarPor: (d) => d.abertoEm },
]

const TERMO = `TERMO DE ACORDO

As partes, moradoras das unidades 101 e 202 do Condomínio Exemplo, acordam o seguinte:

1. O morador da unidade 202 fará a manutenção do ar-condicionado até 20/11/2026, para eliminar o gotejamento sobre a varanda da unidade 101.
2. Até lá, será usado um recipiente para coletar a água.
3. As partes voltam a conversar pela SophIA se o problema continuar depois do prazo.

Aracaju, 6 de novembro de 2026.`

export default function ComponentesDev() {
  const [visual, setVisual] = useState<'predio' | 'padrao'>('predio')
  const [pagina, setPagina] = useState(2)
  const [dialogo, setDialogo] = useState(false)
  const [confirmar, setConfirmar] = useState(false)
  const [carregando, setCarregando] = useState(false)
  const { linhas, ordenacao, aoOrdenar } = useOrdenacao(DIALOGOS, COLUNAS, { coluna: 'aberto', direcao: 'desc' })
  const erroExemplo = new ApiError(409, 'Esta unidade já tem um morador com esse telefone.', { telefone: 'Telefone já cadastrado na unidade 101' })

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 lg:px-8">
      <PageHeader
        titulo="Componentes"
        descricao="Referência dos componentes compartilhados (só no dev server)."
        voltar={{ para: '/', rotulo: 'Início' }}
        acoes={
          <>
            <Button icone={Filter}>Filtros</Button>
            <Button variante="primario" icone={Plus}>
              Novo morador
            </Button>
          </>
        }
      >
        <DemoTag />
        <Badge tom="marca">3 novos</Badge>
      </PageHeader>

      <div className="flex flex-col gap-12">
        <Section titulo="Botões" descricao="primario · secundario · discreto · perigo · carregando · desabilitado">
          <div className="flex flex-wrap items-center gap-3">
            <Button variante="primario">Salvar</Button>
            <Button>Cancelar</Button>
            <Button variante="discreto" icone={Pencil}>
              Editar
            </Button>
            <Button variante="perigo" icone={Trash2}>
              Remover residência
            </Button>
            <Button variante="primario" carregando={carregando} onClick={() => { setCarregando(true); setTimeout(() => setCarregando(false), 1500) }}>
              {carregando ? 'Salvando…' : 'Carregar 1,5 s'}
            </Button>
            <Button disabled>Desabilitado</Button>
            <Button tamanho="sm" icone={UserPlus}>
              Pequeno
            </Button>
            <IconButton icone={Pencil} rotulo="Editar morador" />
            <IconButton icone={Trash2} rotulo="Remover" variante="secundario" />
            <ButtonLink to="/" iconeDireita={Inbox}>
              Link com cara de botão
            </ButtonLink>
            <TextLink to="/">Link no texto</TextLink>
            <TextLink href="https://wa.me/5579998150492">WhatsApp</TextLink>
          </div>
        </Section>

        <Section titulo="Situações e etiquetas">
          <div className="flex flex-wrap items-center gap-2">
            {ESTADOS.map((e) => (
              <StatusBadge key={e} estado={e} />
            ))}
          </div>
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <StatusChamadoBadge status="aberto" />
            <StatusChamadoBadge status="em_atendimento" />
            <StatusChamadoBadge status="resolvido" />
            <AceiteBadge aceite="ACEITO" />
            <AceiteBadge aceite="RECUSADO" />
            <AceiteBadge aceite="PENDENTE" />
            <AceiteBadge aceite="ENCERRADO_PELA_SOPHIA" />
            <Badge tom="critico">2 críticos</Badge>
            <Badge>Neutro</Badge>
            <DemoTag />
            <Contador valor={4} rotulo="4 itens" />
          </div>
        </Section>

        <Section titulo="Formulário" variante="painel">
          <form className="grid max-w-3xl grid-cols-[minmax(0,1fr)] gap-5 sm:grid-cols-2" onSubmit={(e) => e.preventDefault()}>
            <Field rotulo="Nome do morador">
              <Input defaultValue="Maria José da Silva" />
            </Field>
            <Field rotulo="Telefone" ajuda="Com DDD. Ex.: (79) 98836-1716" erro={erroExemplo.campo('telefone')}>
              <Input inputMode="tel" defaultValue="(79) 98836-1716" />
            </Field>
            <Field rotulo="Unidade">
              <Select defaultValue="101">
                <option value="101">101</option>
                <option value="102">102</option>
              </Select>
            </Field>
            <Field rotulo="E-mail" opcional>
              <Input type="email" placeholder="nome@exemplo.com" />
            </Field>
            <Field rotulo="Mensagem" className="sm:col-span-2">
              <Textarea placeholder="Descreva o que aconteceu" />
            </Field>
            <Checkbox rotulo="Morador usa WhatsApp" descricao="A SophIA conversa com ele pelo número acima." defaultChecked />
            <div className="flex items-end justify-end gap-2 sm:col-span-2">
              <Button>Cancelar</Button>
              <Button type="submit" variante="primario">
                Cadastrar morador
              </Button>
            </div>
          </form>
        </Section>

        <Section titulo="Controles">
          <div className="flex flex-col gap-5">
            <SegmentedControl
              rotulo="Visual"
              opcoes={[
                { valor: 'predio', rotulo: 'Prédio' },
                { valor: 'padrao', rotulo: 'Padrão' },
              ]}
              valor={visual}
              aoMudar={setVisual}
            />
            <Tabs defaultValue="ativas">
              <TabsList>
                <TabsTrigger value="ativas">Versões em vigor</TabsTrigger>
                <TabsTrigger value="historico">Histórico</TabsTrigger>
              </TabsList>
              <TabsContent value="ativas">Conteúdo da aba em vigor.</TabsContent>
              <TabsContent value="historico">Histórico de versões.</TabsContent>
            </Tabs>
            <div className="flex flex-wrap gap-2">
              <Menu>
                <MenuTrigger asChild>
                  <Button>Mais ações</Button>
                </MenuTrigger>
                <MenuContent align="start">
                  <MenuItem icone={Pencil}>Editar</MenuItem>
                  <MenuSeparator />
                  <MenuItem icone={Trash2} perigo>
                    Remover
                  </MenuItem>
                </MenuContent>
              </Menu>
              <Button onClick={() => setDialogo(true)}>Abrir diálogo</Button>
              <Button variante="perigo" onClick={() => setConfirmar(true)}>
                Confirmar remoção
              </Button>
              <Button onClick={() => toast({ titulo: 'Morador cadastrado', descricao: 'Maria José da Silva, unidade 101.' })}>Toast</Button>
              <Button onClick={() => toast({ titulo: 'Não foi possível salvar', descricao: 'Tente de novo.', tom: 'erro' })}>Toast de erro</Button>
            </div>
          </div>
        </Section>

        <Section titulo="Tabela" descricao="Ordenável; no celular vira blocos">
          <Table
            colunas={COLUNAS}
            linhas={linhas}
            chave={(d) => d.id}
            legenda="Diálogos de exemplo"
            ordenacao={ordenacao}
            aoOrdenar={aoOrdenar}
            linkLinha={(d) => `/_componentes?d=${d.id}`}
            destacar={(d) => d.novo}
          />
          <Pagination pagina={pagina} tamanho={20} total={134} aoMudar={setPagina} />
        </Section>

        <div className="grid gap-12 lg:grid-cols-2">
          <Section titulo="O mês em números">
            <DescriptionList
              variante="pontilhada"
              itens={[
                { termo: 'Diálogos abertos', valor: 12 },
                { termo: 'Acordos', valor: 7 },
                { termo: 'Taxa de acordo', valor: formatarPercentual(0.7) },
                { termo: 'Tempo até o acordo', valor: formatarHoras(28) },
              ]}
            />
          </Section>
          <Section titulo="Dados do condomínio">
            <DescriptionList
              itens={[
                { termo: 'Telefone', valor: formatarTelefone('5579988361716') },
                { termo: 'Cadastro', valor: formatarData(horasAtras(800)) },
                { termo: 'Mês', valor: formatarMes('2026-11') },
                { termo: 'Última visita', valor: formatarRelativo(horasAtras(5)) },
              ]}
            />
          </Section>
          <Section titulo="Linha do tempo">
            <Timeline
              itens={(['ABERTO', 'ACEITE', 'PROPOSTA', 'ACORDO'] as const).map((tipo, i) => ({
                titulo: ROTULO_EVENTO[tipo],
                descricao: i === 1 ? 'O Apto 204 aceitou o termo e respondeu' : undefined,
                em: horasAtras(60 - i * 15),
                tom: TOM_EVENTO[tipo],
              }))}
            />
          </Section>
          <Section titulo="Metadados">
            <DescriptionList
              variante="empilhada"
              itens={[
                { termo: 'Aberto', valor: formatarData(horasAtras(60)) },
                { termo: 'Situação', valor: <StatusBadge estado="ENCERRADO_COM_ACORDO" /> },
                { termo: 'Tipo', valor: 'Entre vizinhos' },
              ]}
            />
          </Section>
        </div>

        <Section titulo="Avisos">
          <div className="flex flex-col gap-3">
            <Callout tom="info" titulo="A conversa entre vizinhos é privada">
              Você vê unidades, datas e a situação. O termo de acordo aparece quando há acordo.
            </Callout>
            <Callout tom="aviso" titulo="2 casos esperando há mais de 5 dias" acao={<Button tamanho="sm">Ver casos</Button>} />
            <Callout tom="sucesso" titulo="Regimento publicado">
              A SophIA já usa a versão 3.
            </Callout>
            <ErrorState erro={erroExemplo} aoTentarDeNovo={() => undefined} />
          </div>
        </Section>

        <div className="grid gap-12 lg:grid-cols-2">
          <Section titulo="Vazio">
            <EmptyState
              titulo="Nenhum diálogo neste mês"
              descricao="Quando um morador abrir um diálogo pela SophIA, ele aparece aqui."
              acao={<Button>Ver meses anteriores</Button>}
            />
          </Section>
          <Section titulo="Carregando">
            <div className="flex flex-col gap-4">
              <Skeleton className="h-8 w-48" />
              <SkeletonTexto linhas={4} />
            </div>
          </Section>
        </div>

        <DocumentoTexto titulo="Termo de acordo" subtitulo="Assinado pelas partes em 06/11/2026" texto={TERMO} />
      </div>

      <Dialog
        aberto={dialogo}
        aoMudar={setDialogo}
        titulo="Senha temporária"
        descricao="Mostrada uma única vez. Envie ao síndico por um canal seguro."
        rodape={
          <DialogFechar>
            <Button variante="primario">Já copiei</Button>
          </DialogFechar>
        }
      >
        <p className="placa-numero rounded-sm bg-superficie-2 px-4 py-3 text-center text-2xl tracking-wider text-tinta">K7m-PQ4x-Rw9h</p>
      </Dialog>
      <ConfirmDialog
        aberto={confirmar}
        aoMudar={setConfirmar}
        titulo="Remover a residência na unidade 101?"
        descricao="Maria José deixa de aparecer na unidade. O cadastro dela continua."
        confirmar="Remover residência"
        perigo
        aoConfirmar={() => setConfirmar(false)}
      />
    </div>
  )
}
