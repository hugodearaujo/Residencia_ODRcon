// Componentes compartilhados do painel. Importe daqui: import { Button, Field, Input } from '@/components/ui'
// Props em português (titulo, descricao, acoes, variante, carregando...). Veja o comentário de cada componente.

export { Badge, StatusBadge, StatusChamadoBadge, AceiteBadge, DemoTag, NomeComDemo, Contador, ICONE_ESTADO } from './Badge'
export type { BadgeProps } from './Badge'
export { Button, ButtonLink, classesBotao } from './Button'
export type { ButtonProps, VarianteBotao, TamanhoBotao } from './Button'
export { Callout, ErrorState } from './Callout'
export type { CalloutProps, TomCallout } from './Callout'
export { DescriptionList } from './DescriptionList'
export type { ItemDescricao } from './DescriptionList'
export { Dialog, DialogFechar, ConfirmDialog, Sheet, SheetFechar } from './Dialog'
export { DocumentoTexto } from './DocumentoTexto'
export { EmptyState } from './EmptyState'
export { Field, useCampo } from './Field'
export { IconButton } from './IconButton'
export { Input, Textarea, Select, Checkbox, CLASSE_CONTROLE } from './Input'
export {
  Menu,
  MenuTrigger,
  MenuContent,
  MenuItem,
  MenuLinkItem,
  MenuSeparator,
  MenuLabel,
  Popover,
  PopoverTrigger,
  PopoverContent,
  PopoverClose,
} from './Menu'
export { PageHeader, useTituloDocumento } from './PageHeader'
export { Pagination } from './Pagination'
export { RelativeTime, useAgora } from './RelativeTime'
export { Section, DentroDeCartao, useDentroDeCartao } from './Section'
export type { SectionProps } from './Section'
export { SegmentedControl } from './SegmentedControl'
export type { OpcaoSegmento } from './SegmentedControl'
export { Skeleton, SkeletonTexto } from './Skeleton'
export { Table, useOrdenacao } from './Table'
export type { Coluna, Ordenacao } from './Table'
export { Tabs, TabsList, TabsTrigger, TabsContent } from './Tabs'
export { TextLink } from './TextLink'
export { Timeline } from './Timeline'
export type { ItemTimeline } from './Timeline'
export { Toaster, toast, useToast } from './Toast'
export { Tooltip, TooltipProvider } from './Tooltip'
export { CLASSE_TOM, TEXTO_TOM, PONTO_TOM, SUPERFICIE_TOM } from './tons'
