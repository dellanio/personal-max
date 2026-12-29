export type NutritionAuthor = {
  name: string
  registration: string
  verifiedOn: string
  validUntil: string
}
export type NutritionGrant = {
  id: string
  reference: string
  revision: number
  authorized: string
  validUntil: string
  plan: NutritionPlan | null
}
export type NutritionPlan = {
  version: number
  from: string
  until: string
  created: string
  status: 'scheduled' | 'current' | 'expired' | 'withdrawn' | 'replaced' | 'revoked'
}
export type NutritionDesk = {
  workspace: string
  author: NutritionAuthor
  grants: NutritionGrant[]
}
export type NutritionArea = {
  binding: string
  enabled: boolean
  grant: (NutritionGrant & { author: NutritionAuthor }) | null
}
export type NutritionPreview = {
  binding: string
  invitation: string
  reference: string
  author: NutritionAuthor
}
