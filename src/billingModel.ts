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
  review: 'Em análise no provedor',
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
export type Connection = 'off' | 'none' | 'pending' | 'ready' | 'paused'
export type DirectReceipt = PaymentSummary & { student: string; invoice: string }
export type StudentRemovalCheck = {
  canReview: boolean
  pending: Pick<DirectReceipt, 'amount' | 'status' | 'invoice'>[]
  confirmation: string | null
}
export type StudentRemoval = { student: string; localOnly: true; confirmation: string }
export type BillingInfo =
  | { enabled: false }
  | {
      enabled: true
      prices: Record<PaidPlan, number>
      subscription: PaymentSummary | null
      connection: Connection
      receipts: DirectReceipt[]
    }
export type HostedLink = { url: string; id: string }
