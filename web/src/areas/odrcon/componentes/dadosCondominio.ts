// Formulário dos dados do condomínio (cadastro e edição pela ODRCon): estado, máscaras e validação.
// A validação espelha a do servidor (CondominiosService.validar); o servidor continua sendo a regra.

import type { CondominioDados, CondominioDadosOdrcon } from '@/api/tipos'
import { digitos, mascararTelefone } from '@/lib/formato'

export interface FormDados {
  nome: string
  cnpj: string
  responsavel: string
  telefone: string
  email: string
  rua: string
  numero: string
  endereco: string
  bairro: string
  cidade: string
  estado: string
  cep: string
}

export type CampoDados = keyof FormDados
export type ErrosDados = Partial<Record<CampoDados, string>>

export const CAMPOS_DADOS: CampoDados[] = [
  'nome',
  'cnpj',
  'responsavel',
  'telefone',
  'email',
  'rua',
  'numero',
  'endereco',
  'bairro',
  'cidade',
  'estado',
  'cep',
]

export const UFS = [
  'AC', 'AL', 'AM', 'AP', 'BA', 'CE', 'DF', 'ES', 'GO', 'MA', 'MG', 'MS', 'MT', 'PA',
  'PB', 'PE', 'PI', 'PR', 'RJ', 'RN', 'RO', 'RR', 'RS', 'SC', 'SE', 'SP', 'TO',
]

export const DADOS_VAZIOS: FormDados = {
  nome: '',
  cnpj: '',
  responsavel: '',
  telefone: '',
  email: '',
  rua: '',
  numero: '',
  endereco: '',
  bairro: '',
  cidade: '',
  estado: '',
  cep: '',
}

export function formDeDados(d: CondominioDados): FormDados {
  return {
    nome: d.nome ?? '',
    cnpj: d.cnpj ?? '',
    responsavel: d.responsavel ?? '',
    telefone: d.telefone ?? '',
    email: d.email ?? '',
    rua: d.rua ?? '',
    numero: d.numero ?? '',
    endereco: d.endereco ?? '',
    bairro: d.bairro ?? '',
    cidade: d.cidade ?? '',
    estado: d.estado ?? '',
    cep: d.cep ?? '',
  }
}

/** "Av. Beira Mar, 1000": o endereço completo como o portal grava. */
export function comporEndereco(rua: string, numero: string): string {
  const r = rua.trim()
  const n = numero.trim()
  return r && n ? `${r}, ${n}` : r
}

/** O endereço completo acompanha rua e número enquanto ninguém o escrever à mão. */
export function enderecoSegueRua(f: FormDados): boolean {
  const atual = f.endereco.trim()
  return atual === '' || atual === comporEndereco(f.rua, f.numero)
}

/** Muda um campo; rua e número atualizam o endereço completo quando ele ainda é automático. */
export function mudarCampo(f: FormDados, campo: CampoDados, valor: string): FormDados {
  const novo = { ...f, [campo]: valor }
  if ((campo === 'rua' || campo === 'numero') && enderecoSegueRua(f)) {
    novo.endereco = comporEndereco(novo.rua, novo.numero)
  }
  return novo
}

/** CNPJ numérico ou alfanumérico (Receita, 2026): 12 letras ou números + 2 dígitos. */
export function mascararCnpj(valor: string): string {
  const c = valor
    .toUpperCase()
    .replace(/[^0-9A-Z]/g, '')
    .slice(0, 14)
  if (c.length <= 2) return c
  if (c.length <= 5) return `${c.slice(0, 2)}.${c.slice(2)}`
  if (c.length <= 8) return `${c.slice(0, 2)}.${c.slice(2, 5)}.${c.slice(5)}`
  if (c.length <= 12) return `${c.slice(0, 2)}.${c.slice(2, 5)}.${c.slice(5, 8)}/${c.slice(8)}`
  return `${c.slice(0, 2)}.${c.slice(2, 5)}.${c.slice(5, 8)}/${c.slice(8, 12)}-${c.slice(12)}`
}

/** Máscara de telefone que também aceita o número colado com +55. */
export function mascararTelefoneBr(valor: string): string {
  const d = digitos(valor)
  return mascararTelefone(d.length > 11 && d.startsWith('55') ? d.slice(2) : d)
}

export function telefoneValido(valor: string): boolean {
  let d = digitos(valor)
  if ((d.length === 12 || d.length === 13) && d.startsWith('55')) d = d.slice(2)
  return (d.length === 10 || d.length === 11) && d[0] !== '0' && d[1] !== '0'
}

/**
 * Telefone válido ou igual ao gravado (mesmos dígitos). Como no servidor
 * (Telefones.mascaraOuAtual), o número que ninguém mexeu passa como está, mesmo fora do padrão:
 * os dados de demonstração usam DDD 00 e editar outro campo não pode exigir trocar o telefone.
 */
export function telefoneAceito(valor: string, gravado: string | null | undefined): boolean {
  const atual = digitos(gravado)
  return (atual !== '' && atual === digitos(valor)) || telefoneValido(valor)
}

export function emailValido(valor: string): boolean {
  return /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(valor.trim())
}

/** @param telefoneGravado na edição, o telefone que veio do servidor: se não mudou, passa como está. */
export function validarDados(f: FormDados, telefoneGravado?: string | null): ErrosDados {
  const erros: ErrosDados = {}
  const nome = f.nome.trim()
  if (nome.length < 3 || nome.length > 200) erros.nome = 'Informe o nome do condomínio (de 3 a 200 caracteres).'
  const cnpj = f.cnpj.toUpperCase().replace(/[^0-9A-Z]/g, '')
  if (cnpj && !/^[0-9A-Z]{12}\d{2}$/.test(cnpj)) erros.cnpj = 'CNPJ inválido. Confira os números.'
  const responsavel = f.responsavel.trim()
  if (responsavel.length < 2 || responsavel.length > 120) erros.responsavel = 'Informe o responsável (de 2 a 120 caracteres).'
  if (!telefoneAceito(f.telefone, telefoneGravado)) erros.telefone = 'Informe o telefone com DDD, por exemplo (79) 98836-1716.'
  if (f.email.trim() && !emailValido(f.email)) erros.email = 'E-mail inválido.'
  if (f.endereco.trim().length < 3) erros.endereco = 'Informe o endereço completo.'
  if (!f.cidade.trim()) erros.cidade = 'Informe a cidade.'
  if (!f.estado) erros.estado = 'Escolha o estado.'
  if (f.cep.trim() && digitos(f.cep).length !== 8) erros.cep = 'O CEP tem 8 números.'
  return erros
}

export function paraEntrada(f: FormDados): CondominioDadosOdrcon {
  const opcional = (v: string) => (v.trim() ? v.trim() : null)
  return {
    nome: f.nome.trim(),
    cnpj: opcional(f.cnpj),
    endereco: f.endereco.trim(),
    rua: opcional(f.rua),
    numero: opcional(f.numero),
    bairro: opcional(f.bairro),
    cidade: opcional(f.cidade),
    estado: opcional(f.estado),
    cep: opcional(f.cep),
    telefone: f.telefone.trim(),
    email: opcional(f.email),
    responsavel: f.responsavel.trim(),
  }
}
