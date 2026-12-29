export const domainStates = {
  pending: 'Aguardando comprovação',
  verified: 'DNS verificado',
  active: 'Ativo',
  suspended: 'Suspenso',
  revoked: 'Revogado',
} as const
export type DomainState = keyof typeof domainStates
export type Registration = {
  id: string
  host: string
  status: DomainState
  challenge: string
  expires: number
  checked: number
  validUntil: number
  reason: string
}
export type DomainSettings = { enabled: boolean; target: string; domain: Registration | null }
