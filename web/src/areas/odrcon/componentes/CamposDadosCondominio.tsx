import type { ReactNode } from 'react'
import { Field, Input, Select } from '@/components/ui'
import { cx } from '@/lib/cx'
import { mascararCep } from '@/lib/formato'
import {
  UFS,
  enderecoSegueRua,
  mascararCnpj,
  mascararTelefoneBr,
  mudarCampo,
  type CampoDados,
  type ErrosDados,
  type FormDados,
} from './dadosCondominio'

/** Grupo de campos com título (fieldset + legend), separado por um fio como as seções. */
export function GrupoCampos({
  titulo,
  descricao,
  children,
  className,
}: {
  titulo: ReactNode
  descricao?: ReactNode
  children: ReactNode
  className?: string
}) {
  return (
    <fieldset className={cx('min-w-0', className)}>
      <legend className="w-full border-b border-fio pb-2.5 text-xl font-semibold text-tinta">{titulo}</legend>
      {descricao && <p className="mt-2 max-w-[65ch] text-base text-tinta-2">{descricao}</p>}
      <div className="mt-5 flex flex-col gap-5">{children}</div>
    </fieldset>
  )
}

/** Campos dos dados do condomínio (nome, CNPJ, contato e endereço). */
export function CamposDadosCondominio({
  valor,
  aoMudar,
  erros,
}: {
  valor: FormDados
  aoMudar: (valor: FormDados) => void
  erros: ErrosDados
}) {
  const campo = (nome: CampoDados) => ({
    value: valor[nome],
    onChange: (e: { target: { value: string } }) => aoMudar(mudarCampo(valor, nome, e.target.value)),
  })
  const automatico = enderecoSegueRua(valor)

  return (
    <>
      <GrupoCampos titulo="Identificação">
        <Field rotulo="Nome do condomínio" erro={erros.nome}>
          <Input {...campo('nome')} autoComplete="organization" maxLength={200} />
        </Field>
        <div className="grid gap-5 sm:grid-cols-2">
          <Field rotulo="CNPJ" opcional erro={erros.cnpj}>
            <Input
              value={valor.cnpj}
              onChange={(e) => aoMudar(mudarCampo(valor, 'cnpj', mascararCnpj(e.target.value)))}
              autoComplete="off"
              spellCheck={false}
            />
          </Field>
          <Field rotulo="Telefone" erro={erros.telefone}>
            <Input
              value={valor.telefone}
              onChange={(e) => aoMudar(mudarCampo(valor, 'telefone', mascararTelefoneBr(e.target.value)))}
              type="tel"
              inputMode="tel"
              autoComplete="tel"
            />
          </Field>
        </div>
        <div className="grid gap-5 sm:grid-cols-2">
          <Field rotulo="Responsável" ajuda="Síndico ou administradora" erro={erros.responsavel}>
            <Input {...campo('responsavel')} autoComplete="name" maxLength={120} />
          </Field>
          <Field rotulo="E-mail" opcional ajuda="Contato do condomínio" erro={erros.email}>
            <Input {...campo('email')} type="email" autoComplete="email" spellCheck={false} />
          </Field>
        </div>
      </GrupoCampos>

      <GrupoCampos titulo="Endereço">
        <div className="grid gap-5 sm:grid-cols-[minmax(0,1fr)_9rem]">
          <Field rotulo="Rua ou avenida" opcional erro={erros.rua}>
            <Input {...campo('rua')} autoComplete="address-line1" maxLength={200} />
          </Field>
          <Field rotulo="Número" opcional erro={erros.numero}>
            <Input {...campo('numero')} maxLength={20} />
          </Field>
        </div>
        <Field
          rotulo="Endereço completo"
          ajuda={
            automatico
              ? 'Montado com a rua e o número. Complete se precisar (quadra, lote, complemento).'
              : 'Como aparece na correspondência.'
          }
          erro={erros.endereco}
        >
          <Input {...campo('endereco')} maxLength={300} />
        </Field>
        <div className="grid grid-cols-[minmax(0,1fr)_8rem] gap-x-4 gap-y-5 sm:grid-cols-[minmax(0,1fr)_9rem] sm:gap-x-5">
          <Field rotulo="Bairro" opcional erro={erros.bairro}>
            <Input {...campo('bairro')} maxLength={120} />
          </Field>
          <Field rotulo="CEP" opcional erro={erros.cep}>
            <Input
              value={valor.cep}
              onChange={(e) => aoMudar(mudarCampo(valor, 'cep', mascararCep(e.target.value)))}
              inputMode="numeric"
              autoComplete="postal-code"
            />
          </Field>
        </div>
        <div className="grid grid-cols-[minmax(0,1fr)_8rem] gap-x-4 gap-y-5 sm:grid-cols-[minmax(0,1fr)_9rem] sm:gap-x-5">
          <Field rotulo="Cidade" erro={erros.cidade}>
            <Input {...campo('cidade')} autoComplete="address-level2" maxLength={120} />
          </Field>
          <Field rotulo="UF" erro={erros.estado}>
            <Select {...campo('estado')} autoComplete="address-level1">
              <option value="">Escolha</option>
              {UFS.map((uf) => (
                <option key={uf} value={uf}>
                  {uf}
                </option>
              ))}
            </Select>
          </Field>
        </div>
      </GrupoCampos>
    </>
  )
}
