import type { Exercise } from '../src/model.ts'
import { technique } from './libraryCandidates.ts'
import { parseReport } from '../tools/review/decisions.ts'
import { reviewAlternatives, signature, type Inventory } from './libraryAudit.ts'

// A stable split of each editorial batch: 2 × (10 + 3) and 8 × (9 + 4).
export function reviewQueue(entries: Exercise[], inventory: Inventory) {
  const items = new Map(entries.map((e) => [e.id, e]))
  const ordered = Object.entries(inventory.changes).map(([id, change], index) => {
    const item = items.get(id)
    const cue = technique(id)
    if (!item || !cue) throw Error('Cadastro não encontrado para ' + id)
    return {
      ...item,
      image: item.image.slice(1),
      video: item.video.slice(1),
      secondImage: item.secondImage?.slice(1),
      ...change,
      execution: cue.execution,
      mistake: cue.mistake,
      options: reviewAlternatives(item, entries),
      existing: !!inventory.base[id],
      line: index + 6,
      pilot: index < 12,
    }
  })
  const queue = []
  for (const batch of [1, 2, 3]) {
    const rows = ordered.filter((row) => row.batch === batch)
    const video = rows.filter((row) => row.video)
    const pairs = rows.filter((row) => !row.video)
    if (video.length !== 92 || pairs.length !== 38)
      throw Error('Confira a distribuição do lote ' + batch + '.')
    for (let group = 1; group <= 10; group++) {
      const n = group <= 2 ? 10 : 9
      const panel = [...video.splice(0, n), ...pairs.splice(0, 13 - n)]
      for (const item of panel) queue.push({ ...item, group })
    }
  }
  if (queue.length !== ordered.length) throw Error('Há itens fora dos três lotes.')
  return queue
}
export type ReviewItem = ReturnType<typeof reviewQueue>[number]

// Re-evaluate ALL candidates because editing another exercise can change
// a substitution shown to the reviewer. Never refresh the 1.1 baseline.
export function refreshSignatures(entries: Exercise[], input: Inventory, dir: string) {
  const inventory = structuredClone(input)
  const ids: string[] = []
  for (const e of entries) {
    const row = inventory.changes[e.id]
    if (!row) continue
    const signed = signature(e, technique(e.id), row, dir, entries)
    if (signed === row.signature) continue
    ids.push(e.id)
    row.signature = signed
    delete row.coach
    delete row.rights
    // Preserve a rejection in case the exact same bytes are submitted again.
  }
  return { inventory, ids }
}

export function applyReviews(inventory: Inventory, report: unknown) {
  const incoming = parseReport(
    report,
    Object.entries(inventory.changes).map(([id, entry]) => ({
      id,
      signature: entry.signature,
      returned: entry.returned,
    })),
  )
  const result = structuredClone(inventory)
  for (const { id, role, signature, decision, by, date } of incoming) {
    const row = result.changes[id]
    const returned = row.returned?.[role]
    const prior = row[role] ?? returned
    if (prior && prior.signature === signature && (prior.by !== by || date < prior.date))
      throw Error('Parecer existente de outro responsável ou mais recente em ' + id + '.')
    if (decision === 'approved') {
      row[role] = { by, date, signature }
      if (row.returned) {
        delete row.returned[role]
        if (!Object.keys(row.returned).length) delete row.returned
      }
    } else {
      delete row[role]
      row.returned = { ...row.returned, [role]: { by, date, signature } }
    }
  }
  return result
}
