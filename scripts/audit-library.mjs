import { readFileSync } from 'node:fs'
import { catalog } from './libraryCandidates.ts'
import { auditLibrary } from './libraryAudit.ts'

export { auditLibrary }
if (import.meta.main) {
  const candidate = process.argv.includes('--candidate')
  const reviews = JSON.parse(readFileSync('docs/biblioteca/revisoes.json', 'utf8'))
  const report = await auditLibrary(catalog, reviews, 'public', { candidate })
  if (process.argv.includes('--json')) console.log(JSON.stringify(report))
  else {
    for (const [label, rows] of [
      ['Categoria', report.byCategory],
      ['Equipamento', report.byEquipment],
    ]) {
      console.table(
        Object.entries(rows).map(([name, [total, video, pairs]]) => ({
          [label]: name,
          Total: total,
          Vídeos: video,
          Pares: pairs,
        })),
      )
    }
    for (const line of report.issues) console.error(line)
    console.log(candidate ? 'Candidatos em análise' : 'Validação para publicação')
    console.log(
      report.exercises,
      'exercícios,',
      report.videos,
      'vídeos,',
      report.pairs,
      'pares,',
      report.missing,
      'ausências,',
      report.pending.length,
      'aguardando revisão,',
      report.suspended.length,
      'suspensões,',
      report.issues.length,
      'problemas.',
    )
  }
  if (report.issues.length) process.exitCode = 1
}
