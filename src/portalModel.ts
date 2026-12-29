import type { RecordLog } from './model.ts'
export type Access = {
  id: string
  email: string
  status: 'pending' | 'active' | 'expired'
  expires: number
  invite?: string
}
export type PortalPage = {
  id: string
  student: string
  trainer: string
  goal?: number
  days: number
  links: { title: string; label: string; token: string; week: number; count: number; version: number }[]
  logs: RecordLog[]
}
