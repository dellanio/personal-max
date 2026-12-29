import type { FieldResult, FieldSummary, SharedResult } from './fieldModel.ts'
export const plans = ['free', 'pro', 'studio'] as const
export type Plan = (typeof plans)[number]
export const planName = { free: 'Essencial', pro: 'Profissional', studio: 'Estúdio' }
export const signals = ['roster', 'draft', 'ai', 'publish', 'session'] as const
export type Signal = (typeof signals)[number]
export const signalNames = {
  roster: 'Cadastraram alunos',
  draft: 'Salvaram treinos',
  ai: 'Geraram sugestões com IA',
  publish: 'Publicaram fichas',
  session: 'Receberam registros de treino',
}
export const answers = ['yes', 'maybe', 'no'] as const
export const options = { yes: 'Sim', maybe: 'Depende do preço', no: 'Não' }
export type Answer = (typeof answers)[number]
export type Subscription = {
  billing?: boolean
  plan: Plan
  active: Plan
  ends: number | null
  version: number
  requested: number | null
  consent: number | null
  feedback: Answer | null
}
export type PilotAction =
  | { action: 'shareTest'; consent: true; result: FieldResult }
  | { action: 'removeTest' }
  | { action: 'plan'; plan: Plan }
  | { action: 'metrics'; enabled: boolean }
  | { action: 'feedback'; answer: Answer }
  | { action: 'request'; plan: 'pro' | 'studio' }
  | { action: 'withdraw' }
export type Report = {
  fieldResult: SharedResult | null
  admin: boolean
  renewals: boolean
  subscription: Subscription | null
  history: { created: number; message: string }[]
  start: string
  end: string
  students: number
  links: number
  publications: number
  sessions: number
  participants: number
  trend: { date: string; sessions: number; publications: number }[]
  people?: { name: string; sessions: number; last: string; publications: number }[]
  teachers?: { name: string; edits: number; publications: number }[]
}
export type Dashboard = {
  field: FieldSummary
  total: number
  distribution: Record<Plan, number>
  participating: number
  usage: Record<Signal, number>
  answers: Record<Answer, number>
  requests: { ticket: string; plan: Plan; requested: number; ends: number; version: number }[]
}
export const pilotDate = (ms: number) =>
  new Date(ms).toLocaleDateString('pt-BR', { timeZone: 'America/Sao_Paulo' })
