import type { Exercise, Student } from './model.ts'
export const roles = ['view', 'edit', 'publish'] as const
export type Role = (typeof roles)[number]
export const roleNames = { view: 'Consultar', edit: 'Editar', publish: 'Editar e publicar' }
export type Grant = { student: string; role: Role }
export type Member = {
  id: string
  email: string
  name: string | null
  expires: number | null
  version: number
  grants: Grant[]
}
export type SharedStudent = Pick<Student, 'name' | 'id' | 'goal' | 'level'> & { role: Role }
export type Studio = {
  name: string
  members: Member[]
  activity: { name: string; student: string; action: string; created: number }[]
  joined: { id: string; name: string; trainer: string; students: SharedStudent[] }[]
}
export type SharedPlan = SharedStudent & {
  weeks: Student['weeks']
  stamp: string
  custom: Exercise[]
  blocked: string[]
  links: { block: string; version: number; suspended?: boolean }[]
}
