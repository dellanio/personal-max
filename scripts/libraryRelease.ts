import { libraryData as candidates, type LibraryData } from '../src/libraryData.ts'
import { isApproved, publishedCredit, signature, type Inventory } from './libraryAudit.ts'
import { technique } from './libraryCandidates.ts'
import type { Exercise } from '../src/model.ts'

// Run only after the complete candidate catalog has passed auditLibrary.
// Only contiguous, complete batches may extend the original catalog.
export function releaseSelection(entries: Exercise[], inventory: Inventory, credits: string) {
  const { base, changes, suspended = [] } = inventory
  let batches = 0
  for (const batch of [1, 2, 3]) {
    const rows = Object.values(changes).filter((e) => e.batch === batch)
    if (rows.length !== 130) throw Error('Lote ' + batch + ' incompleto.')
    if (batches === batch - 1 && rows.every((e) => isApproved(e))) batches = batch
  }
  const catalog: Exercise[] = []
  const media = new Set<string>()
  const approved = new Set<string>()
  for (const e of entries) {
    const old = base[e.id]
    const change = changes[e.id]
    if (old) for (const path of Object.keys(old.files)) media.add(path)
    if (change && change.batch <= batches) {
      approved.add(e.id)
      media.add(e.image)
      media.add(e.video || e.secondImage!)
      catalog.push(e)
    } else if (old) {
      if (!change) catalog.push(e)
      else {
        // In 1.1 every upgraded exercise was a two-photo entry.
        const prefix = '/media/' + e.id
        if (!old.files[prefix + '.webp'] || !old.files[prefix + '-2.webp'])
          throw Error('Par original ausente em ' + e.id)
        const restored = { ...e, video: '', image: prefix + '.webp', secondImage: prefix + '-2.webp' }
        delete restored.illustrated
        if (signature(restored, technique(e.id), old.credit, 'public') !== old.signature)
          throw Error(e.id + ': dados do exercício da versão 1.1 foram alterados sem aprovação')
        catalog.push(restored)
      }
    } else if (!change) throw Error('Cadastro sem inventário em ' + e.id)
  }
  if (
    catalog.length !== 270 + 110 * batches ||
    approved.size !== 130 * batches ||
    media.size !== 540 + 260 * batches
  )
    throw Error('Catálogo de produção incompleto.')

  const held = new Set(suspended)
  if (
    !Array.isArray(suspended) ||
    held.size !== suspended.length ||
    suspended.some((id) => !approved.has(id))
  )
    throw Error('Suspensão inválida. Use IDs únicos de uma versão aprovada.')
  for (const e of catalog) {
    if (!held.has(e.id)) continue
    // Suppress only the affected upgrade, never the 1.1 files or unrelated batches.
    media.delete(e.image)
    media.delete(e.video || e.secondImage!)
    approved.delete(e.id)
  }
  const ids = new Set(catalog.map((e) => e.id))
  const members = (row: string) =>
    row
      .split(' ')
      .filter((id) => ids.has(id))
      .join(' ')
  const source = candidates.source
    .trim()
    .split('\n')
    .flatMap((row) => {
      const fields = row.split('|')
      if (!ids.has(fields[0])) return []
      const original = base[fields[0]] && !approved.has(fields[0])
      return [original ? fields.slice(0, 6).join('|') : row]
    })
    .join('\n')
  const families = candidates.families
    .trim()
    .split('\n')
    .flatMap((row) => {
      const [group, ...cue] = row.split('|')
      const retained = members(group)
      return retained ? [[retained, ...cue].join('|')] : []
    })
    .join('\n')
  const libraryData: LibraryData = {
    source,
    families,
    ...(held.size ? { suspended } : {}),
    variations: candidates.variations.map(members).filter((group) => group.includes(' ')),
    // Movement-specific filters are part of the expansion. Preserve every
    // substitution in 1.1 until the first batch has actually been released.
    specificGroups: batches ? candidates.specificGroups.map(members).filter(Boolean) : [],
  }
  if (credits.includes('Free Exercise DB (Unlicense)') || credits.includes('Free Exercise DB, Unlicense'))
    throw Error('A licença do JSON não cobre os direitos das fotos.')
  const separator = 'Expansão ·'
  const pos = credits.indexOf(separator)
  if (pos === -1) throw Error('Seção de créditos ausente.')
  const baseCredits = credits.slice(0, pos).trimEnd() + '\n'
  const originals = new Set(baseCredits.split(/\r?\n/))
  for (const [id, old] of Object.entries(base))
    if (!originals.has(publishedCredit(old.credit))) throw Error(id + ': crédito de origem ausente')
  const added = new Set(credits.slice(pos).split(/\r?\n/))
  for (const id of approved) if (!added.has(changes[id].credit)) throw Error(id + ': crédito ausente')
  const expanded = [
    credits.slice(pos).split('\n')[0],
    '',
    ...[...approved].map((id) => changes[id].credit),
  ].join('\n')
  return {
    batches,
    catalog: catalog.filter((e) => !held.has(e.id)),
    libraryData,
    media,
    credits: batches ? baseCredits + '\n' + expanded + '\n' : baseCredits,
  }
}
