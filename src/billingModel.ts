export type PaidPlan = 'pro' | 'studio'
export const paymentStates = {
  pending: 'Aguardando pagamento',
  active: 'Ativa',
  failed: 'Pagamento pendente',
  refunded: 'Estornada',
  cancelled: 'Cancelada',
  expired: 'Checkout vencido',
  paid: 'Recebida',
  conflict: 'Revisar conciliação',
} as const
export type PaymentState = keyof typeof paymentStates
export type PaymentSummary = {
  id: string
  plan: PaidPlan | null
  amount: number
  status: PaymentState
  until: number | null
  created: number
}
export type BillingInfo =
  | { enabled: false }
  | { enabled: true; prices: Record<PaidPlan, number>; subscription: PaymentSummary | null }
export type HostedLink = { url: string; id: string }
