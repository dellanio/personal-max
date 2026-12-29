import { useEffect, useRef, useState } from 'react'
import { ExternalLink, RefreshCw } from 'lucide-react'
import { api, errorMessage } from './common'
import { money } from './management'
import { paymentStates, type BillingInfo, type HostedLink, type PaidPlan } from './billingModel'
import { planName, type Subscription } from './pilotModel'
import './billing.css'

export function useBilling(uid: string) {
  const [config, set] = useState<BillingInfo>()
  const [busy, lock] = useState(false)
  const [error, fail] = useState('')
  const [tick, retry] = useState(0)
  const path = 'billing/' + uid
  const pending = useRef(false)
  const request = useRef<AbortController | null>(null)
  const reload = () => {
    fail('')
    retry((x) => x + 1)
  }
  useEffect(() => {
    if (!uid) return
    const ctrl = new AbortController()
    api<BillingInfo>(path, undefined, 'GET', ctrl.signal)
      .then((c) => {
        if (typeof c?.enabled !== 'boolean') throw Error('Resposta incompleta. Atualize o painel.')
        if (!ctrl.signal.aborted) set(c)
      })
      .catch((e) => {
        if (!ctrl.signal.aborted) fail(errorMessage(e))
      })
    return () => {
      ctrl.abort()
      request.current?.abort()
    }
  }, [path, tick])
  async function run(task: (signal: AbortSignal) => Promise<void>) {
    if (pending.current) return
    const ctrl = new AbortController()
    request.current = ctrl
    pending.current = true
    lock(true)
    fail('')
    try {
      await task(ctrl.signal)
    } catch (e) {
      if (!ctrl.signal.aborted) fail(errorMessage(e))
    } finally {
      pending.current = false
      lock(false)
    }
  }
  return { config, busy, error, run, reload, path }
}
export function Billing({
  billing,
  refreshPlan,
  refresh,
  subscription: s,
}: {
  billing: ReturnType<typeof useBilling>
  refreshPlan: (signal: AbortSignal) => Promise<void>
  refresh: () => void
  subscription: Subscription
}) {
  const { config, busy, error, run, reload, path } = billing
  const [checkout, link] = useState<HostedLink>()
  const [confirm, ask] = useState(false)
  const hosted = useRef<HTMLAnchorElement>(null)
  useEffect(() => {
    if (checkout) hosted.current?.focus()
  }, [checkout, config])
  if (config?.enabled === false || (!config && !error)) return null
  const sub = (config?.enabled && config.subscription) || null
  const open = sub && !['cancelled', 'expired'].includes(sub.status)
  const trial = s.requested || (!s.billing && s.active !== 'free')
  function start(plan: PaidPlan) {
    run(async (signal) => {
      try {
        const next = await api<HostedLink>(path + '/subscription', { plan }, 'POST', signal)
        if (!next?.id || !next.url || new URL(next.url).origin !== 'https://checkout.stripe.com')
          throw Error('Confira o checkout antes de continuar.')
        if (!signal.aborted) link(next)
      } finally {
        // A reservation can survive an interrupted checkout. Refresh the
        // shared pilot revision without unmounting the hosted link.
        if (!signal.aborted) {
          try {
            await refreshPlan(signal)
          } finally {
            if (!signal.aborted) reload()
          }
        }
      }
    })
  }
  function sync(action: 'reconcile' | 'cancel') {
    if (!sub) return
    run(async (signal) => {
      const result = await api(path + '/' + action, { id: sub.id }, 'POST', signal)
      if (result?.id !== sub.id) throw Error('Confira o estado da assinatura antes de continuar.')
      if (!signal.aborted) {
        link(undefined)
        ask(false)
        refresh()
      }
    })
  }
  return (
    <section className="card billingPane" aria-label="Assinatura de teste">
      <div className="billingHeader">
        <h3>Assinatura de teste</h3>
        <span>Ambiente de testes</span>
      </div>
      <p>
        Use apenas dados de teste na página da Stripe. Este fluxo simula uma assinatura mensal. Participar
        do piloto continua gratuito.
      </p>
      {sub && sub.plan && (
        <div className="billingState" role="status">
          <b>
            {planName[sub.plan]} · {money(sub.amount)}/mês
          </b>
          <span>{paymentStates[sub.status]}</span>
          {sub.until && <small>Período até {new Date(sub.until).toLocaleDateString('pt-BR')}</small>}
        </div>
      )}
      {config?.enabled &&
        (!open ? (
          trial ? (
            <p>Conclua o ciclo gratuito ou retire o pedido de renovação para testar a assinatura.</p>
          ) : (
            <div className="billingChoices">
              {(['pro', 'studio'] as const).map((plan) => (
                <div key={plan}>
                  <span>{money(config.prices[plan])} por mês</span>
                  <button className="btn" disabled={busy} onClick={() => start(plan)}>
                    Testar {planName[plan]}
                  </button>
                </div>
              ))}
            </div>
          )
        ) : confirm ? (
          <>
            <p>
              Encerrar o teste agora? Os relatórios voltam ao Essencial. Seus treinos e links serão
              mantidos.
            </p>
            <div className="billingActions">
              <button className="btn" disabled={busy} onClick={() => ask(false)}>
                Voltar
              </button>
              <button className="btn" disabled={busy} onClick={() => sync('cancel')}>
                Confirmar cancelamento
              </button>
            </div>
          </>
        ) : (
          <div className="billingActions">
            {sub.status === 'pending' &&
              sub.plan &&
              (checkout?.id === sub.id ? (
                <a ref={hosted} className="primary" href={checkout.url} target="_blank" rel="noreferrer">
                  <ExternalLink size={17} />
                  Abrir checkout de teste
                </a>
              ) : (
                <button className="primary" disabled={busy} onClick={() => start(sub.plan!)}>
                  Retomar checkout
                </button>
              ))}
            <button className="btn" disabled={busy} onClick={() => sync('reconcile')}>
              <RefreshCw size={16} />
              Conferir pagamento
            </button>
            <button className="btn" disabled={busy} onClick={() => ask(true)}>
              Cancelar assinatura
            </button>
          </div>
        ))}
      {busy && <p role="status">Consultando o provedor…</p>}
      {error && (
        <>
          <p role="alert">{error}</p>
          <button
            className="btn"
            onClick={() => {
              link(undefined)
              refresh()
            }}
          >
            Atualizar painel
          </button>
        </>
      )}
    </section>
  )
}
