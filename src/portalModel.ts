import type { RecordLog } from './model.ts'
export const isBinding = (id: unknown): id is string =>
  typeof id === 'string' && /^[a-f\d]{8}-[a-f\d]{4}-4[a-f\d]{3}-[89ab][a-f\d]{3}-[a-f\d]{12}$/i.test(id)

export type Access = {
  id: string
  email: string
  status: 'pending' | 'active' | 'expired'
  expires: number
  invite?: string
}
export type PortalPage = {
  watchAvailable?: boolean
  nutrition?: boolean
  id: string
  student: string
  trainer: string
  appointments: import('./calendar').Occurrence[]
  additionalLessonStarts?: number[]
  goal?: number
  days: number
  links: { title: string; label: string; token: string; week: number; count: number; version: number }[]
  logs: RecordLog[]
}

export type ReminderPreferences = {
  internal: boolean
  lessons: boolean
  invoices: boolean
  zone: string
  quietStart: string
  quietEnd: string
}
export type ReminderPanel = ReminderPreferences & {
  revision: number
  push: boolean
  publicKey: string | null
  notices: { kind: 'lesson' | 'invoice'; at: number }[]
}
