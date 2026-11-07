// Chaves do TanStack Query. Hierárquicas: invalidar um prefixo invalida tudo abaixo dele
// (ex.: chaves.sindico.dialogos(cid) cobre a lista com qualquer filtro e os detalhes).

import type { FiltrosDialogos, FiltrosMoradores, TipoDocumento } from './tipos'

export const chaves = {
  sessao: ['sessao'] as const,
  configPublica: ['publico', 'config'] as const,
  conta: ['conta'] as const,

  sindico: {
    tudo: (cid: string) => ['sindico', cid] as const,
    resumo: (cid: string, mes?: string) => ['sindico', cid, 'resumo', mes ?? 'atual'] as const,
    resumos: (cid: string) => ['sindico', cid, 'resumo'] as const,
    comVoce: (cid: string) => ['sindico', cid, 'com-voce'] as const,
    dialogos: (cid: string) => ['sindico', cid, 'dialogos'] as const,
    listaDialogos: (cid: string, filtros: FiltrosDialogos) => ['sindico', cid, 'dialogos', 'lista', filtros] as const,
    dialogo: (cid: string, id: string) => ['sindico', cid, 'dialogos', 'detalhe', id] as const,
    predio: (cid: string) => ['sindico', cid, 'predio'] as const,
    moradores: (cid: string) => ['sindico', cid, 'moradores'] as const,
    listaMoradores: (cid: string, filtros: FiltrosMoradores) => ['sindico', cid, 'moradores', filtros] as const,
    unidades: (cid: string) => ['sindico', cid, 'unidades'] as const,
    regras: (cid: string) => ['sindico', cid, 'regras'] as const,
    versoesRegras: (cid: string, tipo: TipoDocumento) => ['sindico', cid, 'regras', 'versoes', tipo] as const,
    dados: (cid: string) => ['sindico', cid, 'dados'] as const,
    chamados: (cid: string) => ['sindico', cid, 'chamados'] as const,
    chamado: (cid: string, id: string) => ['sindico', cid, 'chamados', id] as const,
  },

  odrcon: {
    tudo: ['odrcon'] as const,
    visaoGeral: (dias?: number) => (dias ? (['odrcon', 'visao-geral', dias] as const) : (['odrcon', 'visao-geral'] as const)),
    condominios: ['odrcon', 'condominios'] as const,
    condominio: (id: string) => ['odrcon', 'condominios', id] as const,
    painel: (id: string) => ['odrcon', 'condominios', id, 'painel'] as const,
    dados: (id: string) => ['odrcon', 'condominios', id, 'dados'] as const,
    predio: (id: string) => ['odrcon', 'condominios', id, 'predio'] as const,
    regras: (id: string) => ['odrcon', 'condominios', id, 'regras'] as const,
    unidades: (id: string) => ['odrcon', 'condominios', id, 'unidades'] as const,
    sindicos: ['odrcon', 'sindicos'] as const,
    listaSindicos: (condominioId?: string) => ['odrcon', 'sindicos', 'lista', condominioId ?? 'todos'] as const,
    chamados: ['odrcon', 'chamados'] as const,
    /** `status` já como a API recebe: "aberto,em_atendimento". */
    listaChamados: (filtros: { status?: string; condominioId?: string }) => ['odrcon', 'chamados', 'lista', filtros] as const,
    chamado: (id: string) => ['odrcon', 'chamados', 'detalhe', id] as const,
  },
}
