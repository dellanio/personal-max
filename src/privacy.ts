export type Impact = {
  students: number
  assessments: number
  restrictions: number
  photos: number
  links: number
  sessions: number
  lessons: number
  assigned: number
  members: number
  joined: number
  uploads: number
  portalAccess: number
  authorizations: number
  documents: number
  payments: number
  paymentProfiles: number
  domains: number
  aliases: number
}
export type PrivacyInfo = {
  email: string
  verified: string
  mailEnabled: boolean
  impact: Impact
  confirmation: string
  revision: number
}
