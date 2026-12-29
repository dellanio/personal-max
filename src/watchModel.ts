export const activityTypes = {
  running: 'Corrida',
  walking: 'Caminhada',
  cycling: 'Ciclismo',
  strength: 'Musculação',
  swimming: 'Natação',
  other: 'Outra atividade',
} as const
export type WatchActivity = {
  id: string
  revision: number
  started: string
  zone: string
  localDate: string
  duration: number
  kind: keyof typeof activityTypes
  suggestions: { id: string; title: string; duration: number }[]
  session: string | null
  dismissed: boolean
}
export type WatchPage = {
  binding: string
  enabled: boolean
  grant: null | {
    id: string
    zone: string
    authorized: number
    expires: number
    lastSync: number | null
    lost: boolean
  }
  activities: WatchActivity[]
  added?: number
  revoked?: boolean
}
