export type Impact = {
  students: number
  assessments: number
  restrictions: number
  photos: number
  links: number
  sessions: number
  members: number
  joined: number
  uploads: number
}
export type PrivacyInfo = {
  email: string
  verified: string
  mailEnabled: boolean
  impact: Impact
  confirmation: string
  revision: number
}
