import { useEffect, useRef, useState } from 'react'
import { Bell, ChevronDown } from 'lucide-react'
import { api, errorMessage } from './common'
import { browserZone } from './calendar'
import type { PortalPage, ReminderPanel } from './portalModel'

const route = 'portal/reminders'
const zones = Array.from(
  new Set([browserZone(), 'America/Sao_Paulo', 'UTC', ...(Intl.supportedValuesOf?.('timeZone') ?? [])]),
)
const support =
  window.isSecureContext &&
  'serviceWorker' in navigator &&
  'PushManager' in window &&
  'Notification' in window
function checked(value: ReminderPanel) {
  if (
    !value ||
    !Number.isSafeInteger(value.revision) ||
    !Array.isArray(value.notices) ||
    ![value.internal, value.push, value.lessons, value.invoices].every((v) => typeof v === 'boolean') ||
    ![value.zone, value.quietStart, value.quietEnd].every((v) => typeof v === 'string') ||
    !(value.publicKey === null || typeof value.publicKey === 'string')
  )
    throw Error('A resposta dos lembretes chegou incompleta. Recarregue para conferir.')
  return value
}
async function subscribe(key: string) {
  if (Notification.permission !== 'granted' && (await Notification.requestPermission()) !== 'granted')
    return null
  const registration = await navigator.serviceWorker.getRegistration()
  if (!registration?.active) throw Error('O navegador ainda está preparando os avisos. Tente novamente.')
  const manager = registration.pushManager
  const existing = await manager.getSubscription()
  const publicKey = Uint8Array.from(atob(key.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0))
  const old = new Uint8Array(existing?.options.applicationServerKey ?? new ArrayBuffer(0))
  if (existing && old.length === publicKey.length && old.every((n, i) => n === publicKey[i]))
    return existing
  if (existing) await existing.unsubscribe()
  return manager.subscribe({ userVisibleOnly: true, applicationServerKey: publicKey })
}

export function NotificationSettings({ page }: { page: PortalPage }) {
  const [open, setOpen] = useState(false)
  const [data, setData] = useState<ReminderPanel>()
  const [draft, setDraft] = useState<ReminderPanel>()
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')
  const [failure, setFailure] = useState('')
  const [readError, setReadError] = useState('')
  const [reload, setReload] = useState(0)
  const form = draft ?? data
  const unavailable = !support
    ? 'Este navegador não oferece Web Push.'
    : !form?.publicKey
      ? 'Web Push não está disponível nesta instalação.'
      : Notification.permission === 'denied'
        ? 'Para ativar, permita as notificações nas configurações do navegador.'
        : ''
  const reading = useRef<{ controller: AbortController; pending: boolean } | null>(null)
  function cancelRead() {
    reading.current?.controller.abort()
    reading.current = null
  }
  useEffect(() => cancelRead, [page.id])
  useEffect(() => {
    if (busy) return
    // A atualização da agenda pode chegar antes da resposta dos lembretes.
    // Agrupe as atualizações do mesmo vínculo em uma única consulta posterior.
    if (reading.current) {
      reading.current.pending = true
      return
    }
    async function read() {
      const controller = new AbortController()
      const current = { controller, pending: false }
      reading.current = current
      const timeout = window.setTimeout(() => controller.abort(), 30000)
      try {
        const result = await api<ReminderPanel>(
          route + '?binding=' + page.id,
          undefined,
          'GET',
          controller.signal,
        )
        if (reading.current !== current || controller.signal.aborted) return
        setData(checked(result))
        setReadError('')
      } catch (e) {
        if (reading.current === current) setReadError(errorMessage(e))
      } finally {
        clearTimeout(timeout)
        if (reading.current === current) {
          if (controller.signal.aborted)
            setReadError('A consulta dos lembretes demorou demais. Tente novamente.')
          reading.current = null
          if (current.pending) read()
        }
      }
    }
    read()
  }, [page, reload, busy])

  function edit(change: Partial<ReminderPanel>) {
    if (!form) return
    setDraft({ ...form, ...change })
    setFailure('')
    setMessage('')
  }
  async function save() {
    if (!form || busy) return
    setMessage('')
    setFailure('')
    const { internal, push, lessons, invoices, zone, quietStart, quietEnd, revision, publicKey } = form
    if ((internal || push) && !lessons && !invoices) {
      setFailure('Selecione aulas ou vencimentos para receber lembretes.')
      return
    }
    cancelRead()
    setBusy(true)
    try {
      let subscription: PushSubscription | null = null
      let feedback = 'Preferências salvas.'
      if (push && publicKey && support) {
        try {
          subscription = await subscribe(publicKey)
          if (!subscription) feedback = 'Permissão recusada. Salvamos as outras preferências.'
        } catch {
          feedback = 'Não foi possível ativar o Web Push. Salvamos as outras preferências.'
        }
      }
      const result = checked(
        await api<ReminderPanel>(
          route,
          {
            binding: page.id,
            revision,
            internal,
            lessons,
            invoices,
            zone,
            quietStart,
            quietEnd,
            subscription: subscription?.toJSON() ?? null,
          },
          'PUT',
        ),
      )
      setData(result)
      setReadError('')
      setDraft(undefined)
      setMessage(feedback)
    } catch (e) {
      setFailure(errorMessage(e))
    } finally {
      setBusy(false)
    }
  }
  const notices =
    data?.notices.filter(
      ({ kind, at }) =>
        kind !== 'lesson' ||
        (Array.isArray(page.additionalLessonStarts) && page.additionalLessonStarts.includes(at)) ||
        page.appointments.some(
          (item) => item.start === at && (item.status === 'scheduled' || item.status === 'confirmed'),
        ),
    ) ?? []
  return (
    <section className="portalReminders" aria-label="Lembretes">
      <button
        className="reminderToggle"
        aria-expanded={open}
        aria-controls="reminderPanel"
        onClick={() => setOpen(!open)}
      >
        <Bell size={18} /> Lembretes
        <ChevronDown size={18} />
      </button>
      {!readError && data && notices.length > 0 && (
        <ul aria-label="Avisos no portal" aria-live="polite">
          {notices.map(({ kind, at }, i) => (
            <li key={kind + at + '-' + i}>
              {kind === 'lesson'
                ? 'Sua aula começa às ' +
                  new Date(at).toLocaleTimeString('pt-BR', {
                    hour: '2-digit',
                    minute: '2-digit',
                    timeZone: data.zone,
                  }) +
                  ' (' +
                  data.zone.replaceAll('_', ' ') +
                  ').'
                : 'Uma fatura em aberto vence hoje.'}
            </li>
          ))}
        </ul>
      )}
      <div id="reminderPanel" hidden={!open}>
        {!form && !readError && <p role="status">Carregando lembretes…</p>}
        {form && (
          <form
            onSubmit={(e) => {
              e.preventDefault()
              save()
            }}
          >
            <fieldset disabled={busy}>
              <legend>Onde receber</legend>
              <label>
                <input
                  type="checkbox"
                  checked={form.internal}
                  onChange={(e) => edit({ internal: e.target.checked })}
                />
                Avisos no portal
              </label>
              <label>
                <input
                  type="checkbox"
                  checked={form.push}
                  disabled={!!unavailable && !form.push}
                  onChange={(e) => edit({ push: e.target.checked })}
                />
                Web Push neste aparelho
              </label>
              <small>
                {unavailable ||
                  'Ao salvar, o navegador pode pedir permissão. O aviso é genérico. Ao sair do portal, você desativa o envio para este aparelho.'}
              </small>
            </fieldset>
            <fieldset disabled={busy}>
              <legend>O que lembrar</legend>
              <label>
                <input
                  type="checkbox"
                  checked={form.lessons}
                  onChange={(e) => edit({ lessons: e.target.checked })}
                />
                Aulas
              </label>
              <label>
                <input
                  type="checkbox"
                  checked={form.invoices}
                  onChange={(e) => edit({ invoices: e.target.checked })}
                />
                Vencimentos
              </label>
              <small>
                Aulas com até uma hora de antecedência e faturas em aberto a partir das 9h do vencimento.
              </small>
            </fieldset>
            <fieldset className="reminderTimes" disabled={busy}>
              <legend>Horários</legend>
              <label>
                Fuso horário
                <select value={form.zone} onChange={(e) => edit({ zone: e.target.value })}>
                  {(!zones.includes(form.zone) ? [form.zone, ...zones] : zones).map((zone) => (
                    <option key={zone} value={zone}>
                      {zone.replaceAll('_', ' ')}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                Início do silêncio
                <input
                  type="time"
                  required
                  value={form.quietStart}
                  onChange={(e) => edit({ quietStart: e.target.value })}
                />
              </label>
              <label>
                Fim do silêncio
                <input
                  type="time"
                  required
                  value={form.quietEnd}
                  onChange={(e) => edit({ quietEnd: e.target.value })}
                />
              </label>
              <small>
                Horários iguais desativam o silêncio. As escolhas de eventos e horários valem para todos os
                seus aparelhos com este personal.
              </small>
            </fieldset>
            <button className="primary" disabled={busy}>
              {busy ? 'Salvando…' : 'Salvar lembretes'}
            </button>
          </form>
        )}
        {(failure || readError) && (
          <div role="alert">
            <p>{failure || readError}</p>
            <button
              className="btn"
              disabled={busy}
              onClick={() => {
                cancelRead()
                setData(undefined)
                setDraft(undefined)
                setFailure('')
                setReadError('')
                setMessage('')
                setReload(reload + 1)
              }}
            >
              Recarregar lembretes
            </button>
          </div>
        )}
        {message && <p role="status">{message}</p>}
      </div>
    </section>
  )
}
