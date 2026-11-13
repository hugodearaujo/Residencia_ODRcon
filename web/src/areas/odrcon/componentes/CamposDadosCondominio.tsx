import { useId, type ReactNode } from 'react'
import { cn } from 'cn'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/shadcn/card'
import { DentroDeCartao, Field, Input, Select } from '@/components/ui'
import { mascararCep } from '@/lib/formato'
import { CLASSE_CARTAO } from './comum'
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

/**
 * Grupo de campos num cartão, com o título (h2) e a descrição no cabeçalho, como as seções. Os
 * campos ficam num fieldset nomeado pelo título (e descrito pela descrição): quem usa leitor de
 * tela ouve o grupo ao entrar nele e também acha o título navegando pelos títulos da página.
 */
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
  const idTitulo = useId()
  const idDescricao = useId()
  return (
    <Card className={cn(CLASSE_CARTAO, className)}>
      <CardHeader>
        <CardTitle className="text-lg font-semibold wrap-anywhere text-foreground">
          <h2 id={idTitulo}>{titulo}</h2>
        </CardTitle>
        {descricao && (
          <CardDescription id={idDescricao} className="max-w-[65ch]">
            {descricao}
          </CardDescription>
        )}
      </CardHeader>
      <CardContent className="block min-w-0">
        <fieldset
          aria-labelledby={idTitulo}
          aria-describedby={descricao ? idDescricao : undefined}
          // Contêiner das grades de campos: elas seguem a largura do cartão, não a da janela.
          className="@container/campos m-0 flex min-w-0 flex-col gap-5 border-0 p-0"
        >
          <DentroDeCartao>{children}</DentroDeCartao>
        </fieldset>
      </CardContent>
    </Card>
  )
}

/**
 * Um campo e outro curto ao lado (Bairro e CEP, Cidade e UF). Lado a lado a partir de 20rem de
 * cartão; mais estreito que isso (celular pequeno, letra grande do navegador), um embaixo do outro,
 * para o campo curto não vazar do cartão.
 */
const PAR_CURTO =
  'grid gap-x-4 gap-y-5 @xs/campos:grid-cols-[minmax(0,1fr)_8rem] @lg/campos:grid-cols-[minmax(0,1fr)_9rem] @lg/campos:gap-x-5'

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
        <div className="grid gap-5 @md/campos:grid-cols-2">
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
        <div className="grid gap-5 @md/campos:grid-cols-2">
          <Field rotulo="Responsável" ajuda="Síndico ou administradora" erro={erros.responsavel}>
            <Input {...campo('responsavel')} autoComplete="name" maxLength={120} />
          </Field>
          <Field rotulo="E-mail" opcional ajuda="Contato do condomínio" erro={erros.email}>
            <Input {...campo('email')} type="email" autoComplete="email" spellCheck={false} />
          </Field>
        </div>
      </GrupoCampos>

      <GrupoCampos titulo="Endereço">
        <div className="grid gap-5 @md/campos:grid-cols-[minmax(0,1fr)_9rem]">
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
        <div className={PAR_CURTO}>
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
        <div className={PAR_CURTO}>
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
