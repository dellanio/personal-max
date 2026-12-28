import { cpSync, copyFileSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { build } from 'vite'

async function buildRelease() {
  // The build must inspect the full source, even when NODE_ENV is set on the host.
  // The production runtime itself reads only the resulting snapshot.
  const env = process.env.NODE_ENV
  delete process.env.NODE_ENV
  const { catalog } = await import('../src/catalog.ts')
  const { auditLibrary } = await import('./libraryAudit.ts')
  const { releaseSelection } = await import('./libraryRelease.ts')
  if (env !== undefined) process.env.NODE_ENV = env

  const reviews = JSON.parse(readFileSync('docs/biblioteca/revisoes.json', 'utf8'))
  const report = await auditLibrary(catalog, reviews, 'public', { candidate: true })
  if (report.issues.length) throw Error(report.issues.join('\n'))
  const release = releaseSelection(catalog, reviews, readFileSync('public/creditos.txt', 'utf8'))
  const { libraryData, media, batches, credits } = release
  const summary = { batches, libraryData }
  mkdirSync('test-results', { recursive: true })
  const temp = mkdtempSync(resolve('test-results/release-'))
  const publicDir = join(temp, 'public')
  try {
    // Do not give Vite access to the candidate media directory or unreviewed text.
    cpSync('public', publicDir, {
      recursive: true,
      filter: (path) => !['public/media', 'public/creditos.txt'].includes(path.replaceAll('\\', '/')),
    })
    mkdirSync(join(publicDir, 'media'))
    writeFileSync(join(publicDir, 'creditos.txt'), credits)
    for (const path of media) copyFileSync(join('public', path), join(publicDir, path))

    const source = join(temp, 'library.json')
    writeFileSync(source, JSON.stringify(summary))
    await build({ publicDir, resolve: { alias: { '#library': source } } })
    await import('./offline.mjs')
    // A failed build must not leave a marker authorizing a candidate bundle.
    copyFileSync(source, 'dist/.vite/library.json')
    console.log(
      'Produção · ' +
        batches +
        ' lotes aprovados, ' +
        release.catalog.length +
        ' exercícios e ' +
        release.catalog.filter((e) => e.video).length +
        ' vídeos. ' +
        report.pending.length +
        ' demonstrações aguardam revisão.',
    )
  } finally {
    rmSync(temp, { recursive: true, force: true })
  }
}
if (process.argv.includes('--release') || process.env.NODE_ENV === 'production') await buildRelease()
else {
  await build()
  await import('./offline.mjs')
}
