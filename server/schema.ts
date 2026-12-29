import { kinds, maxSteps, techniqueIssue } from '../src/techniques.ts'
import { siteKeys, estimate, type Protocol } from '../src/skinfolds.ts'
import { z } from 'zod'
import { equipment, goals, levels } from '../src/assist.ts'
import { measureKeys, measures, type Measure } from '../src/assessment.ts'
import { rowExercises, today, validTarget } from '../src/model.ts'
import { increments, recoveries } from '../src/periodization.ts'
const name = z.string().trim().min(1).max(90)
const key = z.string().regex(/^[a-zA-Z0-9_-]{1,70}$/)
const text = z.string().max(1200)
const media = z.string().regex(/^($|\/people\/\d+\.jpg|\/uploads\/[a-f\d-]+\.(webp|mp4))$/)
const person = z.object({ name, photo: media })
const load = z.string().regex(/^\d{0,4}([,.]\d{0,2})?$/)
const reps = z.string().max(12)
const alternative = z.strictObject({ exercise: key, reps, load }).refine(validTarget)
const row = z
  .object({
    alternatives: z.array(alternative).max(3).optional(),
    id: key,
    exercise: key,
    sets: z.string().regex(/^\d{0,2}$/),
    reps,
    load,
    rest: z.string().regex(/^\d{0,4}$/),
    note: text,
    tempo: z.string().max(30),
  })
  .refine((r) => new Set(rowExercises(r)).size === (r.alternatives?.length ?? 0) + 1)
const seconds = z.int().min(0).max(3600)
const technique = z.strictObject({
  kind: z.enum(kinds),
  rows: z.array(key).min(1).max(12),
  transition: seconds,
  rest: seconds,
  drops: z.array(z.strictObject({ load, reps })).min(1).max(3).optional(),
})
const block = z
  .object({
    id: key,
    title: name,
    rows: z.array(row).max(120),
    note: text,
    techniques: z.array(technique).max(120).optional(),
  })
  .refine((b) => !techniqueIssue(b))
const cycle = z
  .strictObject({
    id: z.uuid(),
    name: z.string().trim().min(1).max(48),
    position: z.int().min(1).max(8),
    total: z.int().min(2).max(8),
    changeBps: z.int(),
  })
  .refine(
    ({ position, total, changeBps }) =>
      position <= total &&
      (changeBps < 0
        ? position === total && recoveries.includes(-changeBps)
        : increments.includes(changeBps / position)),
  )
// Individual weeks may be removed. The remaining stamps keep their original positions.
const weeks = z
  .array(z.object({ id: key, blocks: z.array(block).min(1), cycle: cycle.optional() }))
  .min(1)
  .refine((items) => {
    const cycles = new Map<string, { name: string; total: number; positions: Set<number>; step?: number }>()
    for (const { cycle: stamp } of items) {
      if (!stamp) continue
      const { id, name, position, total, changeBps } = stamp
      const group = cycles.get(id) ?? { name, total, positions: new Set<number>(), step: undefined }
      if (group.name !== name || group.total !== total || group.positions.has(position)) return false
      group.positions.add(position)
      if (changeBps >= 0) {
        const step = changeBps / position
        if (group.step !== undefined && group.step !== step) return false
        group.step = step
      }
      cycles.set(id, group)
    }
    return true
  })
const optionalDate = z.union([z.literal(''), z.iso.date()])
const invoices = z
  .array(
    z.object({
      id: z.uuid(),
      plan: name,
      amount: z.number().int().positive().max(999999999),
      due: z.iso.date(),
      paid: optionalDate,
    }),
  )
  .refine((rows) => new Set(rows.map((row) => row.id)).size === rows.length)
export const workspace = z.object({
  branding: z
    .object({
      enabled: z.boolean(),
      name: z.string().trim().max(36),
      logo: z.string().regex(/^($|\/uploads\/[a-f0-9-]+\.webp)$/),
      color: z.string().regex(/^#[a-f0-9A-F]{6}$/),
      slug: z
        .string()
        .max(32)
        .regex(/^($|[a-z0-9]+(-[a-z0-9]+)*)$/),
      hideCredit: z.boolean(),
    })
    .refine((b) => !b.enabled || b.name.length > 0)
    .optional(),
  inactiveDays: z.number().int().min(1).max(90).optional(),
  payment: z
    .discriminatedUnion('method', [
      z.object({ method: z.literal('pix'), value: z.string().trim().max(100) }),
      z.object({ method: z.literal('url'), value: z.url({ protocol: /^https$/ }).max(500) }),
    ])
    .optional(),
  trainer: person,
  students: z.array(
    person.extend({
      id: key,
      phone: z
        .string()
        .regex(/^($|55[1-9]\d[2-9]\d{7,8})$/)
        .optional(),
      weeklyGoal: z.int().min(1).max(7).optional(),
      snooze: optionalDate.optional(),
      invoices: invoices.optional(),
      goal: name,
      level: name,
      expires: optionalDate,
      last: z.union([z.literal(''), z.iso.date()]),
      weeks,
    }),
  ),
  templates: z.array(block),
  custom: z.array(
    z.object({ id: key, name, muscle: name, equipment: name, kind: name, image: media, video: media }),
  ),
  favorites: z.array(key),
})
export const save = z
  .object({
    workspaceId: z.uuid(),
    data: workspace,
    revision: z.number().int(),
    studentRemoval: z
      .strictObject({
        student: key,
        localOnly: z.literal(true),
        confirmation: z.string().regex(/^[a-f0-9]{64}$/),
      })
      .optional(),
  })
  .refine(({ data }) => new Set(data.students.map((s) => s.id)).size === data.students.length)
export const account = z.object({
  email: z.email().max(254).toLowerCase(),
  password: z.string().min(8).max(128),
  name: name.optional(),
})
export const recover = z.strictObject({
  email: account.shape.email,
  password: account.shape.password,
  code: z.string().trim().min(1).max(80),
})
export const security = z.strictObject({
  current: account.shape.password,
  password: account.shape.password.optional(),
})
export const publication = z.object({
  workspaceId: z.uuid(),
  previous: z.number().int().nonnegative(),
  student: key,
  block: key,
  revision: z.number().int(),
})
export const log = z.object({
  id: z.uuid(),
  date: z.iso.date(),
  version: z.int().positive(),
  duration: z.number().int().nonnegative(),
  interrupted: z.literal(true).optional(),
  partial: z.literal(true).optional(),
  manual: z.boolean(),
  sets: z
    .array(
      z.object({
        row: key,
        alternative: key.optional(),
        set: z.int().min(1).max(99),
        round: z.int().min(1).max(99).optional(),
        stage: z.int().min(1).max(12).optional(),
        reps: reps.min(1),
        load,
        actualReps: z.int().min(0).max(999).optional(),
        feedback: z
          .strictObject({
            rpe: z.int().min(1).max(10).optional(),
            difficulty: z.enum(['Fácil', 'Adequada', 'Difícil']).optional(),
            discomfort: z.boolean().optional(),
          })
          .optional(),
      }),
    )
    .min(1)
    .max(maxSteps),
})
export const brief = z.strictObject({
  prompt: z.string().trim().min(2).max(400),
  goal: z.enum(goals),
  level: z.enum(levels),
  available: z.array(z.enum(equipment)).min(1).max(equipment.length),
  exclude: z.array(key).max(120),
  minutes: z.number().int().min(15).max(90),
  variation: z.number().int().nonnegative().max(10000),
})
export const assistRequest = brief.extend({ workspaceId: z.uuid(), student: key })
const fields = Object.fromEntries(
  measureKeys.map((k) => [
    k,
    z.number().min(measures[k][2]).max(measures[k][3]).multipleOf(0.1).optional(),
  ]),
) as Record<Measure, z.ZodOptional<z.ZodNumber>>
const protocol = z.strictObject({
  count: z.union([z.literal(3), z.literal(7)]),
  equation: z.enum(['M', 'F']),
  age: z.number().int().min(18).max(55),
  mm: z.partialRecord(z.enum(siteKeys), z.number().min(1).max(80).multipleOf(0.1)),
})
const record = z.strictObject({
  protocol: protocol.optional(),
  date: z.iso.date().refine((d) => d >= '1900-01-01' && d <= today()),
  values: z.strictObject(fields).refine((v) => Object.keys(v).length > 0),
  method: z.string().max(80),
  routine: text,
  limits: text,
  notes: text,
})
export const version = z.strictObject({ revision: z.number().int().positive() })
function verifyProtocol(data: { protocol?: Protocol; values: { fat?: number }; method: string }) {
  if (!data.protocol) return true
  const actual = estimate(data.protocol)
  return actual && actual.fat === data.values.fat && actual.method === data.method
}
export const assessment = record.refine(verifyProtocol)
export const editAssessment = record.extend(version.shape).refine(verifyProtocol)
