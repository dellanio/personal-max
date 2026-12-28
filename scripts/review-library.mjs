import { mkdirSync, readFileSync, writeFileSync, readdirSync, renameSync, unlinkSync } from 'node:fs'
import { randomUUID } from 'node:crypto'
import { zipSync } from 'fflate'
import { catalog } from './libraryCandidates.ts'
import { auditLibrary } from './libraryAudit.ts'
import { applyReviews, refreshSignatures, reviewQueue } from './libraryReview.ts'
import { quantity } from '../tools/review/decisions.ts'

const inventoryPath = 'docs/biblioteca/revisoes.json'
const readInventory = () => readFileSync(inventoryPath, 'utf8')
const guide = `PersonalMax · revisão da biblioteca
Extraia a pasta inteira e abra index.html no navegador. A pasta funciona sem rede.
O catálogo é uma versão de avaliação, sem liberação automática para alunos.
Se o navegador não abrir arquivos locais, a equipe pode disponibilizar a pasta em um servidor local. Exemplo com Node.js 24, na pasta extraída, sem instalar dependências.

    node local.mjs

Abra http://127.0.0.1:5189/ no mesmo computador. Encerre o servidor usando Ctrl+C.

A fila segue três lotes, com dez grupos de 13 itens em cada lote. O filtro Piloto reúne os 12 vídeos iniciais. O número de linha de cada exercício corresponde à aba Fila da planilha.

Use um código de responsável que possa ser registrado no projeto. Revise cada movimento até o fim e abra a aba do seu papel. O profissional de educação física confere a execução. O responsável por direitos confere autoria, autorização e uso. Registre um pedido de ajuste quando houver dúvida.

Exporte os pareceres antes de sair. O navegador pode apagar dados locais. Para continuar em outro dispositivo, abra o painel e importe o JSON. Guarde os pareceres em local privado. Evite dados pessoais e documentos confidenciais.

O responsável pelo projeto deve conferir autoria e eventuais recusas antes de importar. A impressão digital identifica o conteúdo. Ela não autentica a pessoa que emitiu o parecer.
`

export async function buildReviewKit(inventory = JSON.parse(readInventory())) {
  const { build } = await import('vite')
  const react = (await import('@vitejs/plugin-react')).default
  const queue = reviewQueue(catalog, inventory)
  // A single classic script avoids module and fetch restrictions when opening a file:// URL.
  const result = await build({
    configFile: false,
    publicDir: false,
    logLevel: 'error',
    plugins: [react()],
    define: { 'process.env.NODE_ENV': JSON.stringify('production') },
    build: {
      write: false,
      lib: {
        entry: 'tools/review/main.tsx',
        name: 'PersonalMaxReview',
        formats: ['iife'],
        fileName: 'review',
        cssFileName: 'review',
      },
    },
  })
  const assets = (Array.isArray(result) ? result : [result]).flatMap((item) => item.output)
  const js = assets.find((item) => item.type === 'chunk' && item.isEntry)
  const css = assets.find((item) => item.fileName.endsWith('.css'))
  if (!css || !js) throw Error('Falha ao compilar o painel.')
  const data = JSON.stringify(queue).replaceAll('<', '\\u003c')
  const html = `<!doctype html>
<html lang="pt-BR"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<meta name="referrer" content="no-referrer">
<title>Revisão da biblioteca · PersonalMax</title>
<link rel="icon" href="mark.svg" type="image/svg+xml">
<link rel="stylesheet" href="review.css">
<script id="library" type="application/json">${data}</script>
<script defer src="review.js"></script></head><body><div id="root">Abra este arquivo após extrair a pasta inteira.</div></body></html>`
  const files = {
    'index.html': Buffer.from(html),
    'review.js': Buffer.from(js.code),
    'review.css': Buffer.from(css.source),
    'local.mjs': readFileSync('tools/review/local.mjs'),
    'acompanhamento.xlsx': readFileSync('docs/superpowers/plans/2026-12-27-biblioteca-600.xlsx'),
    'mark.svg': readFileSync('public/mark.svg'),
    'LEIA-ME.txt': Buffer.from(guide),
    'origem.txt': readFileSync('docs/biblioteca/ORIGINAIS.md'),
    'licencas/DejaVu.txt': readFileSync('tools/studio/DejaVu.txt'),
    'creditos.txt': Buffer.from(queue.map((e) => e.credit).join('\n') + '\n'),
  }
  for (const name of [
    'react',
    'react-dom',
    'scheduler',
    'lucide-react',
    '@fontsource-variable/inter',
    '@fontsource-variable/manrope',
  ]) {
    const folder = 'node_modules/' + name + '/'
    const license = readdirSync(folder).find((f) => /^LICENSE(?:\.(?:txt|md))?$/i.test(f))
    if (!license) throw Error('Confira a licença de ' + name)
    files['licencas/' + name.split('/').pop() + '.txt'] = readFileSync(folder + license)
  }
  const studio = 'tools/studio/'
  for (const name of readdirSync(studio)) {
    if (/^[\w-]+\.(?:h|cpp|py)$/.test(name) || ['shots.json', '.clang-format'].includes(name))
      files[studio + name] = readFileSync(studio + name)
  }
  for (const item of queue) {
    for (const path of [item.image, item.video || item.secondImage]) {
      if (!/^media\/[\w-]+\.(mp4|webp)$/.test(path)) throw Error('Caminho inválido em ' + item.id)
      files[path] = readFileSync('public/' + path)
    }
  }
  return files
}

async function main([command, ...args]) {
  const raw = readInventory()
  const inventory = JSON.parse(raw)
  const apply = args.includes('--apply')
  const paths = args.filter((path) => path !== '--apply')
  let updated
  if (command === 'refresh') {
    const { inventory: revised, ids } = refreshSignatures(catalog, inventory, 'public')
    if (ids.length) console.log('Revisar de novo · ' + ids.join(' '))
    if (apply && (!ids.length || ids.length !== paths.length || ids.some((id) => !paths.includes(id))))
      throw Error('Informe exatamente os IDs alterados após --apply. Nenhuma alteração gravada.')
    if (!apply && paths.length) throw Error('Simule com npm run library:refresh sem parâmetros.')
    if (!ids.length) {
      console.log('As assinaturas de conteúdo estão atualizadas.')
      return
    }
    updated = revised
  } else if (command === 'import' && paths.length === 1) {
    const data = JSON.parse(readFileSync(paths[0], 'utf8'))
    updated = applyReviews(inventory, data)
    const changes = data.opinions.filter((row) => row.decision === 'changes')
    console.log(
      quantity(data.opinions.length, 'parecer', 'pareceres') +
        '. ' +
        quantity(changes.length, 'pedido de ajuste', 'pedidos de ajuste') +
        '.',
    )
    for (const row of changes)
      console.log('Ajustar ' + row.id + ' · ' + (row.role === 'rights' ? 'direitos' : 'execução'))
  }
  if (updated) {
    const report = await auditLibrary(catalog, updated, 'public', { candidate: true })
    if (report.issues.length) throw Error(report.issues.join('\n'))
    console.log(
      quantity(report.pending.length, 'item ainda precisa', 'itens ainda precisam') + ' de revisão.',
    )
    if (!apply) {
      console.log(
        command === 'refresh'
          ? 'Simulação concluída. Confira as correções. Para invalidar os pareceres anteriores, use --apply com a lista exata de IDs.'
          : 'Simulação concluída. Confira a origem dos pareceres e use --apply para gravar.',
      )
      return
    }
    // Do not overwrite an edit made while the media was being verified.
    if (raw !== readInventory()) throw Error('O inventário mudou. Repita a validação.')
    const temp = inventoryPath + '.' + randomUUID() + '.tmp'
    writeFileSync(temp, JSON.stringify(updated, null, 2) + '\n', { flag: 'wx' })
    try {
      renameSync(temp, inventoryPath)
    } catch (err) {
      unlinkSync(temp)
      throw err
    }
    console.log(
      command === 'refresh'
        ? 'Assinaturas atualizadas. Gere outro kit e obtenha os dois novos pareceres de cada alteração.'
        : 'Inventário atualizado. Observações privadas ficam no JSON exportado.',
    )
    return
  }
  if (command !== 'export' || args.length)
    throw Error(
      'Use npm run library:review, npm run library:refresh ou npm run library:import -- arquivo.json [--apply].',
    )
  const report = await auditLibrary(catalog, inventory, 'public', { candidate: true })
  if (report.issues.length) throw Error(report.issues.join('\n'))
  const files = await buildReviewKit(inventory)
  mkdirSync('test-results', { recursive: true })
  const dest = 'test-results/revisao-biblioteca.zip'
  writeFileSync(dest, zipSync(files, { level: 0 }))
  console.log('Kit para revisão sem rede em ' + dest)
}
if (import.meta.main)
  main(process.argv.slice(2)).catch((err) => {
    console.error(err.message)
    process.exitCode = 1
  })
