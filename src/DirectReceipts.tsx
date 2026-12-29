import { useEffect, useRef, useState } from 'react'
import { ExternalLink, RefreshCw } from 'lucide-react'
import { api } from './common'
import { money, type collectBills } from './management'
import { formatDate } from './model'
import { type useBilling } from './Billing'
import { paymentStates, type HostedLink, type Connection } from './billingModel'

export type BillingSync = { flush: () => Promise<number>; refresh: () => Promise<void> }
type Props = BillingSync & {
  billing: ReturnType<typeof useBilling>
  names: Map<string, string>
  bills: ReturnType<typeof collectBills>
}
const title: Record<Connection, string> = {
  off: '',
  none: 'Sem vínculo',
  paused: 'Vínculo pausado',
  ready: 'Conta vinculada',
  pending: 'Cadastro pendente',
}
const refKey = (student: string, invoice: string) => JSON.stringify([student, invoice])
export function DirectReceipts({ billing, names, bills, flush, refresh }: Props) {
  const { config, busy, error, run, reload, path } = billing
  const [choice, pick] = useState('')
  const [checkout, link] = useState<HostedLink & { invoiceKey: string }>()
  const [enroll, invite] = useState('')
  const [copied, copy] = useState('')
  const hosted = useRef<HTMLAnchorElement>(null)
  useEffect(() => {
    if (checkout || enroll) hosted.current?.focus()
  }, [checkout, enroll, config])
  if (!config?.enabled || config.connection === 'off') {
    return error ? (
      <p role="alert">
        {error}{' '}
        <button className="btn" onClick={reload}>
          Atualizar recebimentos
        </button>
      </p>
    ) : null
  }
  const { connection, receipts } = config
  const ready = connection === 'ready'
  const recent = new Map<string, (typeof receipts)[number]>()
  // Receipts arrive in newest-first order.
  for (const r of receipts) {
    const key = refKey(r.student, r.invoice)
    if (!recent.has(key)) recent.set(key, r)
  }
  const latest = Array.from(recent.values())
  const selected = bills.find((b) => refKey(b.student.id, b.invoice.id) === choice)
  const order = recent.get(choice)
  const invoiceKey = JSON.stringify([choice, selected?.invoice])
  const closed = !!order && ['expired', 'cancelled', 'refunded'].includes(order.status)
  const waiting = order?.status === 'pending'
  const stale =
    waiting &&
    (!selected ||
      !!selected.invoice.paid ||
      order.amount !== selected.invoice.amount ||
      (checkout?.id === order.id && checkout.invoiceKey !== invoiceKey))
  const activeUrl = waiting && !stale && checkout?.id === order?.id ? checkout?.url : undefined
  function account(action: 'connect' | 'account' | 'disconnect') {
    run(async (signal) => {
      const result = await api<{ url: string | null; status: Connection }>(
        path + '/' + action,
        {},
        'POST',
        signal,
      )
      if (
        !result ||
        !['paused', 'pending', 'ready'].includes(result.status) ||
        (result.url && new URL(result.url).origin !== 'https://connect.stripe.com')
      )
        throw Error('Confira o vínculo antes de continuar.')
      if (signal.aborted) return
      invite(result.url || '')
      link(undefined)
      copy('')
      reload()
    })
  }
  function generate() {
    if (!selected) return
    run(async (signal) => {
      const revision = await flush()
      if (signal.aborted) return
      const next = await api<HostedLink>(
        path + '/receipt',
        { student: selected.student.id, invoice: selected.invoice.id, revision },
        'POST',
        signal,
      )
      if (!next?.id || !next.url || new URL(next.url).origin !== 'https://checkout.stripe.com')
        throw Error('Confira o pagamento antes de continuar.')
      if (signal.aborted) return
      link({ ...next, invoiceKey })
      copy('')
      reload()
    })
  }
  function reconcile(action: 'reconcile' | 'cancel') {
    if (!order) return
    run(async (signal) => {
      await flush()
      if (signal.aborted) return
      const result = await api(path + '/' + action, { id: order!.id }, 'POST', signal)
      if (result?.id !== order!.id) throw Error('Confirme o estado do pagamento antes de continuar.')
      if (signal.aborted) return
      link(undefined)
      copy('')
      await refresh()
      if (!signal.aborted) reload()
    })
  }
  return (
    <section className="card billingPane" aria-label="Recebimento direto de teste">
      <div className="billingHeader">
        <h3>Recebimento direto de teste</h3>
        <span role="status">{title[connection]}</span>
      </div>
      <p>
        Use somente dados fictícios. A Stripe simula o recebimento na conta de teste do profissional. Você
        pode continuar registrando Pix manualmente.
      </p>
      <div className="billingActions">
        {!ready && (
          <button className="btn" disabled={busy} onClick={() => account('connect')}>
            {connection === 'none'
              ? 'Vincular conta de teste'
              : connection === 'paused'
                ? 'Retomar vínculo'
                : 'Reabrir cadastro'}
          </button>
        )}
        {connection === 'pending' && enroll && (
          <a ref={hosted} className="primary" href={enroll} target="_blank" rel="noreferrer">
            <ExternalLink size={16} />
            Concluir cadastro na Stripe
          </a>
        )}
        {(ready || connection === 'pending') && (
          <>
            <button className="btn" disabled={busy} onClick={() => account('account')}>
              <RefreshCw size={16} />
              Conferir vínculo
            </button>
            <button className="btn" disabled={busy} onClick={() => account('disconnect')}>
              Pausar recebimentos
            </button>
          </>
        )}
      </div>
      {connection === 'paused' && (
        <p>Novos links estão pausados. Confira ou cancele os pagamentos pendentes abaixo.</p>
      )}
      {(ready || latest.length > 0) && (
        <>
          <label className="receiptSelect">
            Cobrança de teste
            <select
              disabled={busy}
              value={choice}
              onChange={(e) => {
                pick(e.target.value)
                link(undefined)
                copy('')
              }}
            >
              <option value="">Selecione uma cobrança</option>
              {bills.map(({ student, invoice }) => {
                const k = refKey(student.id, invoice.id)
                if (invoice.paid && !recent.has(k)) return null
                return (
                  <option key={k} value={k}>
                    {names.get(student.id)} · {invoice.plan} · {formatDate(invoice.due)} ·{' '}
                    {money(invoice.amount)}
                  </option>
                )
              })}
              {latest
                .filter((r) => !bills.some((b) => b.student.id === r.student && b.invoice.id === r.invoice))
                .map((r) => (
                  <option key={r.id} value={refKey(r.student, r.invoice)}>
                    {names.get(r.student)} · Cobrança removida · {money(r.amount)} · {r.id.slice(0, 8)}
                  </option>
                ))}
            </select>
          </label>
          {order && (
            <div className="billingState" role="status">
              <strong>{names.get(order.student)}</strong>
              <b>{money(order.amount)}</b>
              <span>{paymentStates[order.status]}</span>
            </div>
          )}
          {stale && (
            <p role="alert">
              A cobrança mudou. Confira o recebimento ou cancele o link anterior antes de gerar outro.
            </p>
          )}
          {order?.status === 'conflict' && (
            <p role="alert">
              Os dados da cobrança mudaram. Confira a baixa manual e o pagamento no provedor antes de fazer
              ajustes.
            </p>
          )}
          <div className="billingActions">
            {ready &&
              selected &&
              !selected.invoice.paid &&
              !stale &&
              (!order || closed || waiting) &&
              !activeUrl && (
                <button className="primary" disabled={busy} onClick={generate}>
                  {waiting ? 'Retomar pagamento' : 'Gerar link de teste'}
                </button>
              )}
            {activeUrl && ready && (
              <>
                <a ref={hosted} className="primary" href={activeUrl} target="_blank" rel="noreferrer">
                  <ExternalLink size={16} />
                  Abrir pagamento de teste
                </a>
                <button
                  className="btn"
                  onClick={async () => {
                    try {
                      await navigator.clipboard.writeText(activeUrl)
                      copy('Link copiado.')
                    } catch {
                      copy('Copie o endereço do link de pagamento.')
                    }
                  }}
                >
                  Copiar link de teste
                </button>
              </>
            )}
            {order && !closed && (
              <>
                <button className="btn" disabled={busy} onClick={() => reconcile('reconcile')}>
                  <RefreshCw size={16} />
                  Conferir recebimento
                </button>
                {(waiting || order.status === 'failed') && (
                  <button className="btn" disabled={busy} onClick={() => reconcile('cancel')}>
                    {waiting ? 'Cancelar link de teste' : 'Encerrar tentativa recusada'}
                  </button>
                )}
              </>
            )}
          </div>
          {copied && activeUrl && <p role="status">{copied}</p>}
        </>
      )}
      {busy && <p role="status">Consultando o provedor…</p>}
      {error && (
        <p role="alert">
          {error}{' '}
          <button className="btn" onClick={reload}>
            Atualizar recebimentos
          </button>
        </p>
      )}
    </section>
  )
}
