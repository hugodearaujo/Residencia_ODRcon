#!/usr/bin/env node
// Capturas de tela do painel para revisão (puppeteer-core + o Chrome instalado no Mac).
//
// Uso (de dentro de web/, com o dev server e a API rodando):
//   node scripts/capturar.mjs [opções] <rota> [<rota> ...]
//
// Opções:
//   --base URL            endereço do front (padrão http://localhost:5173)
//   --area sindico|odrcon área do login (padrão: deduzida da primeira rota)
//   --email E --senha S   entra pela API antes (GET /api/auth/csrf + POST /api/auth/login);
//                         sem --email, captura sem sessão (telas de login, escolha)
//   --larguras 1440,390   larguras capturadas (padrão 1440 e 390)
//   --altura N            altura da janela (padrão 900; no celular 844)
//   --saida DIR           pasta das imagens (padrão ../.impeccable/review, a partir de web/)
//   --prefixo TEXTO       prefixo do nome dos arquivos
//   --espera MS           espera extra depois de carregar (padrão 500)
//   --escala N            deviceScaleFactor (padrão 1)
//   --chrome CAMINHO      executável do Chrome
//   --local CHAVE=VALOR   grava no localStorage antes das rotas (pode repetir); ex.: o visual
//                         "Padrão" da ODRCon: --local odrcon-painel:visual:odrcon=padrao
//
// Rotas aceitam {cid}: vira o primeiro condomínio da sessão do síndico.
// Arquivos: <saida>/<prefixo><rota-em-slug>-<largura>.png. Erros do console da página são listados.
//
// Exemplos:
//   node scripts/capturar.mjs / /sindico/entrar /odrcon/entrar
//   node scripts/capturar.mjs --email sindico@teste.local --senha Teste@12345 /sindico/{cid} /sindico/{cid}/dialogos
//   node scripts/capturar.mjs --area odrcon --email equipe@odrcon.local --senha Teste@12345 /odrcon /odrcon/condominios

import { mkdir } from 'node:fs/promises'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import puppeteer from 'puppeteer-core'

const aqui = dirname(fileURLToPath(import.meta.url))

function lerArgumentos(argv) {
  const opcoes = {
    base: 'http://localhost:5173',
    area: null,
    email: null,
    senha: null,
    larguras: [1440, 390],
    altura: null,
    saida: resolve(aqui, '../../.impeccable/review'),
    prefixo: '',
    espera: 500,
    escala: 1,
    chrome: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    local: {},
    rotas: [],
  }
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i]
    const valor = () => {
      const v = argv[++i]
      if (v === undefined) throw new Error(`Falta o valor de ${arg}`)
      return v
    }
    switch (arg) {
      case '--base': opcoes.base = valor().replace(/\/$/, ''); break
      case '--area': opcoes.area = valor(); break
      case '--email': opcoes.email = valor(); break
      case '--senha': opcoes.senha = valor(); break
      case '--larguras': opcoes.larguras = valor().split(',').map(Number).filter(Boolean); break
      case '--altura': opcoes.altura = Number(valor()); break
      case '--saida': opcoes.saida = resolve(process.cwd(), valor()); break
      case '--prefixo': opcoes.prefixo = valor(); break
      case '--espera': opcoes.espera = Number(valor()); break
      case '--escala': opcoes.escala = Number(valor()); break
      case '--chrome': opcoes.chrome = valor(); break
      case '--local': {
        const par = valor()
        const igual = par.indexOf('=')
        if (igual < 1) throw new Error(`Use --local chave=valor (veio "${par}")`)
        opcoes.local[par.slice(0, igual)] = par.slice(igual + 1)
        break
      }
      case '-h':
      case '--help':
        console.log('Uso: node scripts/capturar.mjs [--email E --senha S] [--area sindico|odrcon] <rota> ... (veja o topo do arquivo)')
        process.exit(0)
      default:
        if (arg.startsWith('--')) throw new Error(`Opção desconhecida: ${arg}`)
        opcoes.rotas.push(arg)
    }
  }
  if (!opcoes.rotas.length) throw new Error('Informe ao menos uma rota (ex.: /sindico/entrar)')
  opcoes.area ??= opcoes.rotas.find((r) => r.startsWith('/odrcon')) ? 'odrcon' : 'sindico'
  return opcoes
}

function slug(rota) {
  const s = rota.replace(/^\/+|\/+$/g, '').replace(/[^a-zA-Z0-9]+/g, '-')
  return s || 'raiz'
}

async function entrar(pagina, { base, email, senha, area }) {
  await pagina.goto(`${base}/`, { waitUntil: 'domcontentloaded' })
  const resultado = await pagina.evaluate(
    async ({ email, senha, area }) => {
      await fetch('/api/auth/csrf', { credentials: 'include' })
      const cookie = document.cookie.split('; ').find((c) => c.startsWith('XSRF-TOKEN='))
      const token = cookie ? decodeURIComponent(cookie.slice('XSRF-TOKEN='.length)) : ''
      const resposta = await fetch('/api/auth/login', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json', 'X-XSRF-TOKEN': token },
        body: JSON.stringify({ email, senha, area }),
      })
      let corpo = null
      try {
        corpo = await resposta.json()
      } catch {
        corpo = null
      }
      return { status: resposta.status, corpo }
    },
    { email, senha, area },
  )
  if (resultado.status !== 200) {
    throw new Error(`Login falhou (${resultado.status}): ${JSON.stringify(resultado.corpo)}`)
  }
  return resultado.corpo
}

async function main() {
  const opcoes = lerArgumentos(process.argv.slice(2))
  await mkdir(opcoes.saida, { recursive: true })

  const navegador = await puppeteer.launch({
    executablePath: opcoes.chrome,
    headless: true,
    args: ['--no-first-run', '--no-default-browser-check', '--hide-scrollbars', '--lang=pt-BR'],
  })

  const errosConsole = []
  try {
    const pagina = await navegador.newPage()
    await pagina.emulateTimezone('America/Maceio')
    pagina.on('console', (msg) => {
      if (msg.type() === 'error') errosConsole.push(`[console] ${pagina.url()} ${msg.text()}`)
    })
    pagina.on('pageerror', (erro) => errosConsole.push(`[pageerror] ${pagina.url()} ${erro.message}`))

    let sessao = null
    if (opcoes.email) {
      sessao = await entrar(pagina, opcoes)
      console.log(`Sessão: ${sessao.usuario?.nome} (${sessao.area})`)
    }
    const cid = sessao?.condominios?.[0]?.id

    if (Object.keys(opcoes.local).length) {
      if (!opcoes.email) await pagina.goto(`${opcoes.base}/`, { waitUntil: 'domcontentloaded' })
      await pagina.evaluate((pares) => {
        for (const [chave, valor] of Object.entries(pares)) localStorage.setItem(chave, valor)
      }, opcoes.local)
    }

    for (const largura of opcoes.larguras) {
      const celular = largura < 768
      await pagina.setViewport({
        width: largura,
        height: opcoes.altura ?? (celular ? 844 : 900),
        deviceScaleFactor: opcoes.escala,
        isMobile: celular,
        hasTouch: celular,
      })
      for (const rotaModelo of opcoes.rotas) {
        if (rotaModelo.includes('{cid}') && !cid) {
          console.warn(`Pulando ${rotaModelo}: sem condomínio na sessão (use --email de um síndico)`)
          continue
        }
        const rota = rotaModelo.replaceAll('{cid}', cid ?? '')
        await pagina.goto(`${opcoes.base}${rota}`, { waitUntil: 'networkidle2', timeout: 30_000 })
        await pagina.evaluate(() => document.fonts.ready)
        await new Promise((r) => setTimeout(r, opcoes.espera))
        const arquivo = resolve(opcoes.saida, `${opcoes.prefixo}${slug(rotaModelo.replaceAll('{cid}', 'cid'))}-${largura}.png`)
        await pagina.screenshot({ path: arquivo, fullPage: true })
        console.log(`${arquivo}  ←  ${rota} @ ${largura}px`)
      }
    }
  } finally {
    await navegador.close()
  }

  if (errosConsole.length) {
    console.log('\nErros na página:')
    for (const e of errosConsole) console.log(`  ${e}`)
  }
}

main().catch((erro) => {
  console.error(erro.message ?? erro)
  process.exit(1)
})
