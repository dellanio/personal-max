import { mainEquipment, requiredSupports } from './assistEquipment.ts'
import { rowExercises, type Block, type Exercise } from './model.ts'
import { alternatives, technique } from './technique.ts'

export type Restriction = {
  kind: 'exercise' | 'equipment' | 'movement'
  target: string
  until: string
  timeZone: string
  reason: string
}
export type RestrictionList = { revision: number; rules: Restriction[]; suspended: number }

// The civil date belongs to the zone used when the trainer chose it, even after a move or DST change.
export function activeRule(rule: Restriction, now = new Date()) {
  if (!rule.until) return true
  return new Intl.DateTimeFormat('sv-SE', { timeZone: rule.timeZone }).format(now) <= rule.until
}

export function equipmentOf(e: Exercise) {
  // Custom exercises have no catalogued accessories.
  return technique(e.id) ? [mainEquipment(e), ...requiredSupports(e)] : [e.equipment]
}

// Resolve dates and families once. A suspension may examine many historical publications.
export function compileRestrictions(rules: Restriction[], now = new Date()) {
  const ids = new Set<string>(),
    equipment = new Set<string>(),
    families = new Set<string>()
  for (const rule of rules) {
    if (!activeRule(rule, now)) continue
    if (rule.kind === 'exercise') ids.add(rule.target)
    else if (rule.kind === 'equipment') equipment.add(rule.target)
    else {
      const family = technique(rule.target)?.family
      if (family) families.add(family)
      ids.add(rule.target)
    }
  }
  if (!ids.size && !equipment.size && !families.size) return
  return (e: Exercise) => {
    if (ids.has(e.id)) return true
    // Do not guess a family or missing equipment from free text.
    if (families.size) {
      const family = technique(e.id)?.family
      if (!family || families.has(family)) return true
    }
    return (
      equipment.size > 0 && (e.equipment === 'Outro' || equipmentOf(e).some((item) => equipment.has(item)))
    )
  }
}

export function blockedExercises(library: Exercise[], rules: Restriction[], now = new Date()) {
  const blocked = compileRestrictions(rules, now)
  return new Set<string>(blocked ? library.filter(blocked).map((e) => e.id) : [])
}

export function conflicts(block: Block, blocked: ReadonlySet<string>) {
  return block.rows.flatMap((row) =>
    rowExercises(row)
      .filter((id) => blocked.has(id))
      .map((id) => ({ row, id, alternative: id !== row.exercise })),
  )
}

// Prefer a documented variation. A matching target region is only a prompt for manual review.
export function compatibleChoice(original: Exercise, available: Exercise[]) {
  const variation = alternatives(original, available)[0]
  if (variation) return { exercise: variation, reason: 'mesma família e outro equipamento' }
  const similar = available.find(
    (e) => e.id !== original.id && e.kind === original.kind && e.muscle === original.muscle && !e.suspended,
  )
  if (similar) return { exercise: similar, reason: 'mesmo grupo muscular e categoria' }
}
