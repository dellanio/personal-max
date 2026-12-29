import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import {
  Apple,
  ArrowRight,
  CalendarClock,
  ChartNoAxesCombined,
  ChevronRight,
  Dumbbell,
  KeyRound,
  LogOut,
  Mail,
  RefreshCw,
  ShieldCheck,
  Watch,
} from 'lucide-react'
import { api, Brand, errorMessage, HttpError } from './common'
import { isBinding, type PortalPage } from './portalModel'
import { appointmentTime, statuses } from './calendar'
import { Wearables } from './Wearables'
import { Evolution } from './Evolution'
import { NotificationSettings } from './NotificationSettings'
import { Nutrition } from './Nutrition'
import './portal.css'

function context() {
  const fragment = new URLSearchParams(location.hash.slice(1))
  return { invite: fragment.get('convite') ?? undefined, binding: fragment.get('vinculo') ?? undefined }
}
function bind(id: string) {
  history.replaceState(null, '', '/portal#vinculo=' + encodeURIComponent(id))
}
function signal() {
  if (typeof BroadcastChannel !== 'undefined') {
    const channel = new BroadcastChannel('pm-portal')
    channel.postMessage('session')
    channel.close()
  }
}
function Login({ message, enter }: { message: string; enter: (id: string) => void }) {
  const [email, setEmail] = useState('')
  const [code, setCode] = useState('')
  const [sent, setSent] = useState(false)
  const [invited, setInvited] = useState<string>()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [cooldown, setCooldown] = useState(0)
  const { invite, binding } = context()
  useEffect(() => {
    if (cooldown > 0) {
      const id = setTimeout(() => setCooldown(cooldown - 1), 1000)
      return () => clearTimeout(id)
    }
  }, [cooldown])
  async function submit(confirm: boolean) {
    if (busy) return
    setError('')
    setBusy(true)
    try {
      const address = { email, invite, binding }
      if (confirm) {
        const session = await api<{ id: string }>('portal/confirm', { ...address, code })
        // A 200 can set the cookie and consume the invite before the JSON is cut.
        // Keep the expected binding, even if another tab has changed the cookie.
        const id = invite ? invited : (binding ?? session?.id)
        if (!isBinding(id)) {
          setSent(false)
          setCode('')
          throw new Error('A resposta chegou incompleta. Peça outro código ou use o link do seu personal.')
        }
        enter(id)
      } else {
        const result = await api<{ ok: boolean; id?: string }>('portal/code', address)
        if (result?.ok !== true || (invite && !isBinding(result.id)))
          throw new Error('O pedido chegou incompleto. Solicite o código novamente.')
        setInvited(invite ? result.id : undefined)
        setSent(true)
        setCode('')
        setCooldown(60)
      }
    } catch (e) {
      setError(errorMessage(e))
    } finally {
      setBusy(false)
    }
  }
  return (
    <main className="portalLogin">
      <Brand />
      <form
        onSubmit={(e) => {
          e.preventDefault()
          submit(sent)
        }}
      >
        <span className="portalBadge">{sent ? <KeyRound size={26} /> : <Mail size={26} />}</span>
        <h1>{sent ? 'Confirme seu e-mail' : 'Portal do aluno'}</h1>
        <p>
          {sent ? (
            <>
              Se o acesso estiver disponível, o código chegará a <strong>{email}</strong>. Ele vale por 15
              minutos.
            </>
          ) : invite ? (
            'Use o e-mail cadastrado pelo seu personal para aceitar o convite.'
          ) : (
            'Entre com o e-mail que você confirmou no convite do seu personal.'
          )}
        </p>
        {sent ? (
          <label>
            Código de 8 dígitos
            <input
              key="code"
              required
              autoFocus
              inputMode="numeric"
              autoComplete="one-time-code"
              pattern="[0-9]{8}"
              maxLength={8}
              placeholder="00000000"
              value={code}
              onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))}
            />
          </label>
        ) : (
          <label>
            Seu e-mail
            <input
              key="email"
              type="email"
              required
              maxLength={254}
              autoComplete="email"
              placeholder="voce@exemplo.com.br"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </label>
        )}
        {(error || (!sent && message)) && <p role="alert">{error || message}</p>}
        <button className="primary" disabled={busy}>
          {sent ? 'Entrar no portal' : 'Receber código'}
          <ArrowRight size={18} />
        </button>
        {sent ? (
          <div className="portalResend">
            <button
              type="button"
              disabled={busy}
              onClick={() => {
                setSent(false)
                setError('')
                setCode('')
              }}
            >
              Corrigir e-mail
            </button>
            <button type="button" disabled={busy || cooldown > 0} onClick={() => submit(false)}>
              Reenviar{cooldown ? ' em ' + cooldown + 's' : ''}
            </button>
          </div>
        ) : (
          invite && <a href="/portal">Já confirmei meu e-mail</a>
        )}
        <small>
          {sent
            ? 'Confira também a pasta de spam. Se tiver mais de um personal, peça o link de acesso específico.'
            : 'No primeiro acesso, o convite é obrigatório. Se ele venceu, peça outro ao personal.'}
        </small>
      </form>
    </main>
  )
}

function Upcoming({ appointments }: { appointments: PortalPage['appointments'] }) {
  return (
    <section className="portalAppointments">
      <h2>
        <CalendarClock size={18} />
        Próximas aulas
      </h2>
      {appointments.length === 0 ? (
        <p>Nenhuma aula agendada.</p>
      ) : (
        <ul>
          {appointments.map((item, i) => (
            <li key={item.start + '-' + i}>
              <div>
                <strong>{appointmentTime(item)}</strong>
                <small>
                  {item.teacher} · {item.zone.replaceAll('_', ' ')}
                </small>
              </div>
              <span>{statuses[item.status]}</span>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
function Dashboard({ page, refresh, leave }: { page: PortalPage; refresh: () => void; leave: () => void }) {
  const [view, setView] = useState<'sheets' | 'evolution' | 'watch' | 'nutrition'>('sheets')
  const sheets = useRef<HTMLButtonElement>(null)
  useLayoutEffect(() => {
    if ((view === 'watch' && !page.watchAvailable) || (view === 'nutrition' && !page.nutrition)) {
      setView('sheets')
      if (document.activeElement === document.body) sheets.current?.focus()
    }
  }, [page.nutrition, page.watchAvailable, view])
  return (
    <div className="studentPortal">
      <header>
        <Brand />
        <button className="icon" aria-label="Atualizar portal" title="Atualizar portal" onClick={refresh}>
          <RefreshCw size={18} />
        </button>
        <button className="portalLeave" onClick={leave}>
          <LogOut size={17} /> Sair
        </button>
      </header>
      <main>
        <div className="portalIntro">
          <small>Portal do aluno</small>
          <h1>Olá, {page.student.trim().split(/\s+/)[0]}!</h1>
          <p>
            Seu personal · <b>{page.trainer}</b>
          </p>
        </div>
        <nav aria-label="Portal do aluno">
          <button ref={sheets} aria-pressed={view === 'sheets'} onClick={() => setView('sheets')}>
            <Dumbbell size={18} />
            Fichas
          </button>
          <button aria-pressed={view === 'evolution'} onClick={() => setView('evolution')}>
            <ChartNoAxesCombined size={18} />
            Evolução
          </button>
          {page.nutrition && (
            <button aria-pressed={view === 'nutrition'} onClick={() => setView('nutrition')}>
              <Apple size={18} /> Alimentação
            </button>
          )}
          {page.watchAvailable && (
            <button aria-pressed={view === 'watch'} onClick={() => setView('watch')}>
              <Watch size={18} />
              Relógio
            </button>
          )}
        </nav>
        <NotificationSettings page={page} />
        {view === 'nutrition' && page.nutrition ? (
          <Nutrition binding={page.id} />
        ) : view === 'watch' && page.watchAvailable ? (
          <Wearables page={page} expired={refresh} />
        ) : view !== 'evolution' ? (
          <>
            <Upcoming appointments={page.appointments} />
            <section className="portalSheets">
              <h2>
                Meus treinos <span>{page.links.length}</span>
              </h2>
              {page.links.length === 0 && (
                <p className="muted">
                  Ainda não há fichas publicadas. Quando seu personal publicar um treino, ele aparecerá
                  aqui.
                </p>
              )}
              {page.links.map((link) => (
                <a key={link.token} href={'/t/' + link.token}>
                  <span className="portalLetter" aria-label={link.label}>
                    {link.label.replace(/^Treino /, '')}
                  </span>
                  <div>
                    <h3>{link.title || link.label}</h3>
                    <p>
                      Semana {link.week} · {link.count} {link.count === 1 ? 'exercício' : 'exercícios'}
                    </p>
                  </div>
                  <ChevronRight size={20} />
                </a>
              ))}
            </section>
          </>
        ) : (
          <Evolution logs={page.logs} goal={page.goal} />
        )}
        <footer>
          <ShieldCheck size={18} />
          <small>
            Em um aparelho compartilhado, saia ao terminar. Os treinos salvos offline ficam separados do
            portal e podem continuar no aparelho.
          </small>
        </footer>
      </main>
    </div>
  )
}

// The portal never persists a profile or workout list. An individual /t/ link
// has its own offline scope and must continue to work after portal revocation.
export default function Portal() {
  const [page, setPage] = useState<PortalPage>()
  const [mode, setMode] = useState<'loading' | 'login' | 'home' | 'retry' | 'logout'>('loading')
  const [notice, setNotice] = useState('')
  const request = useRef<AbortController | null>(null)
  const cancel = useCallback(() => {
    request.current?.abort()
    request.current = null
  }, [])
  const leaving = useRef<string | undefined>(undefined)
  const load = useCallback(async () => {
    // Manual, background and visibility refreshes share a single query.
    // A slow response must still be able to revoke the visible session.
    if (leaving.current || request.current) return
    const { invite, binding } = context()
    if (invite !== undefined) {
      setPage(undefined)
      setMode('login')
      return
    }
    const active = new AbortController()
    request.current = active
    const timeout = window.setTimeout(() => active.abort(), 30000)
    try {
      const result = await api<PortalPage>(
        'portal/home' + (binding !== undefined ? '?binding=' + encodeURIComponent(binding) : ''),
        undefined,
        'GET',
        active.signal,
      )
      if (active !== request.current) return
      if (
        active.signal.aborted ||
        !isBinding(result?.id) ||
        (binding && result.id !== binding) ||
        !Array.isArray(result.appointments) ||
        !Array.isArray(result.links) ||
        !Array.isArray(result.logs) ||
        typeof result.student !== 'string'
      )
        throw new HttpError(502, 'A resposta do portal chegou incompleta. Tente novamente.')
      if (!binding) bind(result.id)
      setPage(result)
      setMode('home')
      setNotice('')
    } catch (e) {
      if (active !== request.current) return
      setPage(undefined)
      const login = e instanceof HttpError && [400, 401, 403, 404].includes(e.status)
      setNotice(login && !binding ? '' : errorMessage(e))
      setMode(login ? 'login' : 'retry')
    } finally {
      clearTimeout(timeout)
      if (active === request.current) request.current = null
    }
  }, [])
  useEffect(() => {
    document.title = 'Portal do aluno · Personal Max'
    const channel = typeof BroadcastChannel !== 'undefined' ? new BroadcastChannel('pm-portal') : null
    if (channel)
      channel.onmessage = () => {
        cancel()
        setPage(undefined)
        load()
      }
    const timer = setInterval(() => {
      if (!document.hidden && mode === 'home') load()
    }, 15000)
    const resume = () => {
      if (!document.hidden && mode !== 'login') load()
    }
    const hide = () => {
      cancel()
      setPage(undefined)
    }
    const show = (e: PageTransitionEvent) => {
      if (e.persisted) load()
    }
    const changed = () => location.reload()
    if (mode === 'loading') load()
    window.addEventListener('pagehide', hide)
    window.addEventListener('pageshow', show)
    window.addEventListener('hashchange', changed)
    window.addEventListener('online', resume)
    document.addEventListener('visibilitychange', resume)
    return () => {
      clearInterval(timer)
      channel?.close()
      window.removeEventListener('pagehide', hide)
      window.removeEventListener('pageshow', show)
      window.removeEventListener('hashchange', changed)
      window.removeEventListener('online', resume)
      document.removeEventListener('visibilitychange', resume)
    }
  }, [load, mode, cancel])
  async function leave() {
    const id = page?.id || leaving.current
    if (!id) return
    leaving.current = id
    cancel()
    setPage(undefined)
    setMode('loading')
    try {
      await api('portal/logout', { binding: id })
    } catch (e) {
      if (!(e instanceof HttpError && e.status === 401)) {
        setMode('logout')
        setNotice('Não foi possível encerrar a sessão no servidor. Reconecte-se e tente sair novamente.')
        return
      }
    }
    leaving.current = undefined
    setNotice('')
    setMode('login')
    signal()
  }
  if (mode === 'login')
    return (
      <Login
        message={notice}
        enter={(id) => {
          cancel()
          bind(id)
          signal()
          setMode('loading')
        }}
      />
    )
  if (mode === 'logout' || mode === 'retry')
    return (
      <main className="splash">
        <Brand />
        <p role="alert">{notice}</p>
        <button className="primary" onClick={mode === 'logout' ? leave : load}>
          {mode === 'logout' ? 'Tentar sair novamente' : 'Tentar novamente'}
        </button>
      </main>
    )
  if (!page)
    return (
      <div className="splash">
        <Brand />
        <div className="loading" role="status" aria-label="Abrindo o portal" />
      </div>
    )
  return <Dashboard key={page.id} page={page} refresh={load} leave={leave} />
}
