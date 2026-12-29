export const statuses = {
  scheduled: 'Agendada',
  confirmed: 'Confirmada',
  attended: 'Presença',
  absent: 'Falta',
  cancelled: 'Cancelada',
} as const
export type Status = keyof typeof statuses
export type Occurrence = { start: number; finish: number; zone: string; status: Status; teacher: string }
export type Appointment = Occurrence & {
  id: string
  student: string
  member: string | null
  series: string
  step: number
  revision: number
  local: string
  minutes: number
}
export type Schedule = {
  events: Appointment[]
  assigned: (Occurrence & { name: string; studio: string })[]
  teachers: { id: string; name: string; students: string[] }[]
}
export const appointmentTime = (item: Occurrence, withDay = true) => {
  const zone = { timeZone: item.zone }
  return (
    new Date(item.start).toLocaleString('pt-BR', {
      ...zone,
      ...(withDay ? ({ weekday: 'short', day: '2-digit', month: '2-digit' } as const) : {}),
      hour: '2-digit',
      minute: '2-digit',
    }) +
    ' – ' +
    new Date(item.finish).toLocaleTimeString('pt-BR', { ...zone, hour: '2-digit', minute: '2-digit' })
  )
}
export const browserZone = () => Intl.DateTimeFormat().resolvedOptions().timeZone || 'America/Sao_Paulo'
export function dateInZone(date: number, zone: string) {
  const parts = new Intl.DateTimeFormat('sv-SE', {
    timeZone: zone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(date)
  return ['year', 'month', 'day'].map((t) => parts.find((p) => p.type === t)?.value).join('-')
}
