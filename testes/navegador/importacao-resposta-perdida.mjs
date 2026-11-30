// Importação quando a resposta se perde no caminho (Vercel/Render cortam a
// espera com erro 5xx, mas o Spring termina o trabalho). A tela deve
// consultar o histórico e mostrar o resultado real. Tudo simulado: o envio
// (POST /api/uploads) nunca chega ao servidor. Não grava no banco.
import { chromium } from 'playwright-core'
import { readFileSync, writeFileSync } from 'node:fs'
import { CHROME, ENV_JAVA, RAIZ } from './config.mjs'

const env = Object.fromEntries(readFileSync(ENV_JAVA, 'utf8').split(/\r?\n/).filter(l => l.includes('=') && !l.startsWith('#'))
  .map(l => [l.slice(0, l.indexOf('=')).trim(), l.slice(l.indexOf('=') + 1).trim()]))
const B = 'http://localhost:5173'
const out = process.argv[2] || `${RAIZ}/testes/navegador/saida`
let ok = 0; let falha = 0
const confere = (n, c, d = '') => { c ? ok++ : falha++; console.log(`[${c ? 'OK   ' : 'FALHA'}] ${n} ${d}`) }

// Planilha pequena e válida, só para chegar à confirmação
const ARQ = `${out}/resposta-perdida.csv`
writeFileSync(ARQ, '﻿codigo_cliente,nome_cliente,consultor,segmento,nivel_cliente,faturamento_anual,data_contratacao,servicos_contratados\n' +
  'T-1,Cliente Teste Um,Ana Souza,Indústria,A,1000000,2025-01-10,Firewall\n' +
  'T-2,Cliente Teste Dois,Carlos Lima,Comércio,B,500000,2025-02-10,Backup\n', 'utf8')

const b = await chromium.launch({ executablePath: CHROME })

async function rodar(caso, statusFinal, mensagemFinal) {
  const ctx = await b.newContext({ viewport: { width: 1366, height: 900 } })
  const p = await ctx.newPage()
  const erros = []; p.on('pageerror', e => erros.push(e.message))
  let enviou = false; let postsReais = 0; let maiorId = 0
  await p.route('**/api/uploads', async r => {
    if (r.request().method() === 'POST') {
      enviou = true
      await new Promise(s => setTimeout(s, 1500))
      return r.fulfill({ status: 504, contentType: 'text/plain', body: 'An error occurred with your deployment' })
    }
    const resp = await r.fetch(); const lista = await resp.json()
    if (!enviou) { maiorId = Math.max(0, ...lista.map(u => u.id)); return r.fulfill({ response: resp, json: lista }) }
    const novo = { id: maiorId + 1, tipoOperacao: 'UPLOAD', nomeArquivo: 'resposta-perdida.csv', dataHora: new Date().toISOString(),
      status: statusFinal, linhasLidas: 2, mensagem: mensagemFinal, enviadoPor: 'Teste', linhasImportadas: 2 }
    return r.fulfill({ response: resp, json: [novo, ...lista] })
  })
  p.on('request', r => { if (r.method() === 'POST' && r.url().includes('/api/uploads')) postsReais++ })

  await p.goto(B + '/login')
  await p.locator('input[type=email]').fill(env.ADMIN_EMAIL)
  await p.locator('input[type=password]').fill(env.ADMIN_PASSWORD)
  await p.locator('button[type=submit]').click()
  await p.waitForURL('**/dashboard')
  await p.goto(B + '/upload'); await p.waitForTimeout(1500)
  await p.locator('input[type=file]').setInputFiles(ARQ)
  await p.getByRole('button', { name: /Verificar planilha/i }).click(); await p.waitForTimeout(1500)
  await p.getByRole('button', { name: /continuar/i }).first().click(); await p.waitForTimeout(800)
  const entendi = p.getByRole('checkbox', { name: /Entendi que/ })
  if (await entendi.count()) await entendi.check()
  await p.getByRole('button', { name: /Importar \d+ clientes?/ }).click()
  await p.waitForTimeout(9000)
  const tela = (await p.locator('main').innerText()).replace(/\s+/g, ' ')
  await p.screenshot({ path: `${out}/resposta-perdida-${caso}.png` })
  await ctx.close()
  return { tela, erros, postsReais }
}

const sucesso = await rodar('sucesso', 'NORMALIZADO', 'ETL concluído: 2 clientes tratados.')
confere('504 + histórico "Importado": tela vai para Concluído', /importados?/i.test(sucesso.tela) && !/encontrou um problema/.test(sucesso.tela),
  (sucesso.tela.match(/[^.]*importados?[^.]*\./i) || [''])[0].slice(0, 120))
confere('a confirmação foi enviada uma vez só', sucesso.postsReais === 1, `${sucesso.postsReais} envio(s)`)
confere('sem erros de JavaScript (sucesso)', sucesso.erros.length === 0, sucesso.erros.join(' | '))

const comErro = await rodar('erro', 'ERRO_ETL', 'Não foi possível concluir o ETL.')
confere('504 + histórico com erro: mostra o motivo do servidor', /Não foi possível concluir o ETL/.test(comErro.tela) && !/encontrou um problema/.test(comErro.tela))
confere('sem erros de JavaScript (erro)', comErro.erros.length === 0, comErro.erros.join(' | '))

await b.close()
console.log(`\nResumo: ${ok} OK, ${falha} FALHA`)
