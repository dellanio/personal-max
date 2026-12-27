export const obstacles = ['search', 'editing', 'recipient', 'student', 'none'] as const
export const obstacleName = {
  search: 'Encontrar exercícios',
  editing: 'Preencher a ficha',
  recipient: 'Conferir o destinatário',
  student: 'Usar a tela do aluno',
  none: 'Nenhuma dificuldade',
}
export type FieldResult = {
  assemblyMs: number
  firstSetMs: number
  baselineSeconds: number | null
  wrongRecipient: boolean
  obstacle: (typeof obstacles)[number] | null
}
export type SharedResult = FieldResult & { sharedAt: number }
export const minGroup = 3
export const maxTimeMs = 2 * 60 * 60 * 1000
export type FieldSummary = {
  count: number
  metrics?: {
    assemblyMs: number
    firstSetMs: number
    wrongRecipients: number
    obstacles: Record<(typeof obstacles)[number], number>
    comparison: { count: number; savedMs: number } | null
  }
}
export function duration(ms: number) {
  const seconds = Math.round(Math.abs(ms) / 1000)
  return String(Math.floor(seconds / 60)).padStart(2, '0') + ':' + String(seconds % 60).padStart(2, '0')
}
export function difference(saved: number) {
  if (Math.abs(saved) < 500) return 'Mesmo tempo'
  return duration(saved) + (saved > 0 ? ' a menos' : ' a mais')
}
export function readBaseline(input: string) {
  if (!/^\d{1,3}:[0-5]\d$/.test(input)) return null
  const [m, s] = input.split(':').map(Number)
  const seconds = m * 60 + s
  return seconds > 0 && seconds <= maxTimeMs / 1000 ? seconds : null
}
