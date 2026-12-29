import { z } from 'zod'

// The browser CSP forbids dynamic code generation, including the validator's feature probe.
if (typeof window !== 'undefined') z.config({ jitless: true })

const rule = z.strictObject({
  kind: z.enum(['exercise', 'equipment', 'movement']),
  target: z.string().trim().min(1).max(90),
  until: z.union([z.literal(''), z.iso.date()]),
  timeZone: z
    .string()
    .max(80)
    .refine((timeZone) => {
      try {
        new Intl.DateTimeFormat('sv-SE', { timeZone })
        return !/^[+-]/.test(timeZone)
      } catch {
        return false
      }
    }),
  reason: z.string().trim().max(600),
})
export const restrictionUpdate = z.strictObject({
  revision: z.int().nonnegative(),
  rules: z.array(rule).max(120),
})
export const restrictionList = restrictionUpdate.extend({ suspended: z.int().nonnegative() })
export type RestrictionList = z.infer<typeof restrictionList>
export type Restriction = z.infer<typeof rule>
