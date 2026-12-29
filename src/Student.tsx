import { motionFiles } from './motion/files'
import { summaryFor, executor, compileSteps, describeStep, techniqueFor } from './techniques'
import { TechniqueGuide } from './TechniqueGuide'
import { AlternativeChooser } from './AlternativeChooser'
import { useEffect, useState, useRef, useMemo } from 'react'
import {
  Moon,
  ArrowLeftRight,
  TrendingUp,
  Sun,
  Download,
  History,
  Dumbbell,
  Check,
  Plus,
  Minus,
  CalendarPlus,
  ChevronDown,
  ChevronRight,
  Clock3,
  X,
  SkipForward,
  WifiOff,
  Trophy,
  Pause,
  Play,
  RotateCcw,
  ArrowLeft,
  CloudOff,
} from 'lucide-react'
import {
  type Sheet,
  type Log,
  type SetLog,
  type Feedback,
  type RecordLog,
  type Row,
  repTarget,
  movements,
  stats,
  id,
  today,
  formatDate,
} from './model'
import { Avatar, Media, api, HttpError, Modal, Brand, Thumb, Prescribed } from './common'
import { themeColor } from './brand'
import { applyMediaChanges, type MediaChange } from './libraryChanges'
import { pdf } from './pdf'
import { Evolution } from './Evolution'
import './student.css'
type Progress = {
  stepId?: string // Changes on a substitution, completed set or undo, including a return to the same set.
  id?: string // Older offline sessions acquire an ID on their next write.
  sheet: Sheet
  sets: SetLog[]
  started: number
  until: number
  paused: number
  loads: Record<string, string>
  choices?: Record<string, string>
  actual?: string
  feedback?: Feedback
}
type Local = {
  goal?: number
  sheet?: Sheet
  logs: RecordLog[]
  queue: RecordLog[]
  progress?: Progress
  suspended?: boolean
  barrier?: string // Invalidates reads started before a suspension or revocation in any tab.
  revoked?: boolean
  held?: RecordLog[]
  partialSent?: boolean
  manualBlocked?: boolean
}
const localVersion = (state: Local) => state.progress?.sheet.version ?? state.sheet?.version
const locked = (state: Local) =>
  !!(state.suspended || state.held?.length || state.queue.some((entry) => entry.partial))
function sameStep(p: Progress, expected: Progress) {
  return (
    (!p.id || !expected.id || p.id === expected.id) &&
    p.sheet.version === expected.sheet.version &&
    p.started === expected.started &&
    p.stepId === expected.stepId &&
    p.sets.length === expected.sets.length
  )
}
type Inputs = Pick<Progress, 'actual' | 'feedback' | 'loads'>
const inputKey = (p: Progress, barrier?: string) =>
  JSON.stringify([p.id, p.started, p.sheet.version, p.stepId, p.sets.length, barrier])
function draftInputs({ actual, feedback, loads }: Inputs): Inputs {
  return { actual, feedback, loads }
}
// Session storage is per tab. Keep only the current fields while their Web Lock
// is pending, so an immediate reload cannot discard a report of discomfort.
function restoreInputs(key: string, state: Local): Inputs | undefined {
  try {
    const raw = sessionStorage.getItem(key)
    if (!raw) return
    const edit = JSON.parse(raw)
    const p = state.progress
    if (
      p &&
      !state.revoked &&
      !locked(state) &&
      edit?.step === inputKey(p, state.barrier) &&
      edit.fields?.loads
    ) {
      return draftInputs(edit.fields)
    }
    sessionStorage.removeItem(key)
  } catch {
    // The shared copy is still available when session storage is disabled.
  }
}
const blank: Local = { logs: [], queue: [] }
const mmss = (s: number) =>
  String(Math.floor(s / 60)).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0')
const numberValue = (s: string) => Number(s.replace(',', '.')) || 0
const loadKey = (s: SetLog) => (s.technique === 'Drop-set' ? s.row + ':' + s.stage : s.row)
function read(key: string): { local: Local; raw: string | null } {
  try {
    const raw = localStorage.getItem(key)
    if (raw) return { local: JSON.parse(raw), raw }
  } catch {
    // Storage can be unavailable or contain a damaged copy.
  }
  return { local: blank, raw: null }
}
function restore(storage: string, legacy: string) {
  const latest = read(storage)
  const prior = read(legacy)
  if (!prior.raw || latest.local.revoked) return { ...latest, migrated: null }
  if (!latest.raw) return { local: prior.local, raw: null, migrated: prior.raw }
  // A tab running 1.0 can finish offline after a newer tab has saved a copy.
  const current = latest.local,
    old = prior.local
  const queue = [...new Map([...old.queue, ...current.queue].map((l) => [l.id, l])).values()]
  const history = new Map([...current.logs, ...old.logs].map((l) => [l.id, l]))
  const local: Local = {
    ...current,
    sheet: current.sheet ?? old.sheet,
    progress: current.progress ?? old.progress,
    queue,
    logs: [...history.values()],
  }
  // If both tabs started different sessions, keep the second draft for the next load.
  const competing = current.progress && old.progress && current.progress.started !== old.progress.started
  return { local, raw: latest.raw, migrated: competing ? null : prior.raw }
}
function publicHistory(log: RecordLog): RecordLog {
  return { ...log, sets: log.sets.map(({ feedback, ...set }) => set) }
}
function asLog(log: Log, sheet: Sheet): RecordLog {
  return {
    ...log,
    student: '',
    label: sheet.label,
    title: sheet.block.title,
    ...movements(sheet, log.sets),
  }
}
function warm(sheet: Sheet, token: string, ongoing?: Sheet) {
  if (!('serviceWorker' in navigator) || !navigator.onLine) return
  navigator.serviceWorker.ready.then(({ active }) =>
    active?.postMessage({
      token,
      assets: [sheet, ...(ongoing && sheet.version !== ongoing.version ? [ongoing] : [])]
        .flatMap((s) => [
          s.trainer.photo,
          s.branding?.logo,
          ...s.library.flatMap((e) => [
            e.image,
            e.secondImage,
            e.video,
            ...(import.meta.env.PM_RELEASE ? [] : motionFiles(e)),
          ]),
        ])
        .filter(Boolean),
    }),
  )
}
export default function Student({
  token,
  preview,
  onFirstSet,
}: {
  token?: string
  preview?: Sheet
  onFirstSet?: () => void
}) {
  const legacy = 'personalmax:' + token
  const storage = 'personalmax:v' + executor + ':' + token
  const path = 't/' + token + '?executor=' + executor
  const migration = useRef<string | null>(null)
  const stored = useRef<string | null>(null)
  const editKey = storage + ':inputs'
  const resumed = useRef<Inputs | undefined>(undefined)
  const [local, setLocal] = useState<Local>(() => {
    if (preview) return { ...blank, sheet: preview }
    const { local, raw, migrated } = restore(storage, legacy)
    stored.current = raw
    migration.current = migrated
    resumed.current = restoreInputs(editKey, local)
    if (resumed.current && local.progress)
      return { ...local, progress: { ...local.progress, ...resumed.current } }
    return local
  })
  const current = useRef(local),
    syncing = useRef(false),
    resync = useRef(false)
  const [error, setError] = useState(''),
    [warning, warn] = useState(''),
    [offline, setOffline] = useState(!navigator.onLine)
  const [theme, setTheme] = useState(() => {
    try {
      return preview ? 'dark' : localStorage.getItem('pm-theme') || 'dark'
    } catch {
      return 'dark'
    }
  })
  const [modal, setModal] = useState(''),
    [date, setDate] = useState(today()),
    [selected, select] = useState(''),
    [now, time] = useState(Date.now())
  const [done, setDone] = useState<RecordLog>()
  const progress = local.progress,
    sheet = progress?.sheet || local.sheet
  const scroll = useRef<HTMLDivElement>(null)
  const suspension = useRef<HTMLHeadingElement>(null)
  const sendingPartial = local.queue.some((l) => l.partial)
  const stopped = locked(local)
  const verifying = local.suspended && !!sheet && !local.held?.length && !sendingPartial
  useEffect(() => {
    if (stopped) {
      setModal('')
      setDone(undefined)
      suspension.current?.focus()
    }
  }, [stopped])
  const saving = useRef(false)
  const cleared = useRef(false)
  const [localWarning, report] = useState('')
  function adoptLatest() {
    if (preview || cleared.current) return
    try {
      const raw = localStorage.getItem(storage)
      if (raw === stored.current) return
      const state: Local = raw ? JSON.parse(raw) : blank
      stored.current = raw
      current.current = state
      setLocal(state)
      if (!raw) {
        cleared.current = true
        setError('A cópia da ficha foi removida deste aparelho. Você pode fechar a página.')
      }
    } catch {
      // Preserve the in-memory copy when storage is inaccessible.
    }
  }
  function write(change: (state: Local) => Local | undefined) {
    // Serialize only the read/modify/write, never the network request. A background tab
    // can receive an old response before its storage event has been delivered.
    const commit = () => {
      adoptLatest()
      if (cleared.current) return
      const next = change(current.current)
      if (!next) {
        setLocal(current.current)
        return
      }
      if (next.progress && !next.progress.id) next.progress = { ...next.progress, id: id() }
      current.current = next
      setLocal(next)
      if (!preview) {
        try {
          const raw = JSON.stringify(next)
          localStorage.setItem(storage, raw)
          stored.current = raw
          // Only remove the exact copy we imported. Another tab may have written since load.
          if (migration.current && localStorage.getItem(legacy) === migration.current)
            localStorage.removeItem(legacy)
          migration.current = null
        } catch {
          warn('Sem espaço no aparelho. Mantenha esta tela aberta até sincronizar.')
        }
      }
      return next
    }
    return !preview && navigator.locks
      ? navigator.locks.request(storage, commit)
      : Promise.resolve(commit())
  }
  function patch(fields: Partial<Progress>) {
    if (!progress) return
    // Revalidate under the lock. A stale tab may still display the original exercise,
    // or a set another tab has undone and repeated with a different load.
    const revision = fields.choices || fields.sets ? { stepId: id() } : {}
    const apply = (state: Local) => {
      const p = state.progress
      if (p && sameStep(p, progress) && !locked(state))
        return { ...state, progress: { ...p, ...fields, ...revision } }
    }
    // Reflect input, completion and undo immediately. The locked write reconciles
    // this optimistic view against any changes from another tab.
    setLocal((state) => apply(state) ?? state)
    let backup: string | undefined
    if (
      !preview &&
      !fields.sets &&
      !fields.choices &&
      (fields.feedback || fields.loads || fields.actual !== undefined)
    ) {
      try {
        backup = JSON.stringify({
          step: inputKey(progress, local.barrier),
          fields: draftInputs({ ...progress, ...fields }),
        })
        sessionStorage.setItem(editKey, backup)
      } catch {
        // Continue with the normal shared write when this optional fallback is disabled.
      }
    }
    void write(apply).then((next) => {
      if (!backup) return
      try {
        // A later keystroke owns its own copy. Discard obsolete edits on conflict.
        if (
          (!next || stored.current === JSON.stringify(next)) &&
          sessionStorage.getItem(editKey) === backup
        )
          sessionStorage.removeItem(editKey)
      } catch {
        // Browsers can revoke storage access while waiting for the lock.
      }
    })
  }
  function decidePartial(send: boolean) {
    const shown = new Set(local.held?.map((entry) => entry.id))
    void write((state) => {
      const selected = state.held?.filter((entry) => shown.has(entry.id))
      if (!selected?.length) return
      return {
        ...state,
        held: state.held?.filter((entry) => !shown.has(entry.id)),
        queue: send ? [...selected, ...state.queue] : state.queue,
      }
    })
  }
  async function stopSession(requested: number | undefined, rejected?: RecordLog) {
    const next = await write((state) => {
      if (state.revoked) return
      state = { ...state, barrier: id() }
      const held = [...(state.held ?? [])]
      if (rejected) {
        // Another tab may have converted this same offline submission and already
        // received consent or a discard. A delayed 423 must not recreate it.
        if (!state.queue.some((entry) => entry.id === rejected.id && !entry.partial)) return
        if (!rejected.manual) held.push({ ...rejected, interrupted: undefined, partial: true })
        state = {
          ...state,
          held,
          manualBlocked: rejected.manual || state.manualBlocked,
          queue: state.queue.filter((entry) => entry.id !== rejected.id),
          logs: state.logs.filter((entry) => entry.id !== rejected.id),
        }
      }
      // Another version must stay locked with its progress intact until checked.
      const displayed = localVersion(state)
      if (displayed !== undefined && displayed !== requested) return { ...state, suspended: true }
      const p = state.progress
      if (p?.sets.length) {
        held.push(
          asLog(
            {
              partial: true,
              id: p.id ?? id(),
              version: p.sheet.version,
              sets: p.sets,
              manual: false,
              date: today(),
              duration: Math.max(1, Math.round((Date.now() - p.started) / 1000)),
            },
            p.sheet,
          ),
        )
      }
      // Keep the exact completed sets for confirmation without a runnable copy of the sheet.
      return { ...state, held, suspended: true, sheet: undefined, progress: undefined, logs: [] }
    })
    if (!next) return true
    if (localVersion(next) !== undefined) return false
    setOffline(false)
    navigator.serviceWorker?.controller?.postMessage({ token, clear: true })
    return true
  }
  async function submit(entry: RecordLog) {
    const pending = (l: RecordLog) => l.id === entry.id && l.partial === entry.partial
    const send = async () => {
      adoptLatest()
      if (cleared.current || !current.current.queue.some(pending)) return
      try {
        await api(path, entry)
        await write((state) => {
          if (!state.queue.some(pending)) return
          return {
            ...state,
            queue: state.queue.filter((l) => l.id !== entry.id),
            partialSent: entry.partial || state.partialSent,
          }
        })
      } catch (e) {
        if (!(e instanceof HttpError) || e.status !== 423 || entry.partial) throw e
        // Lock immediately even if the following GET never arrives.
        await stopSession(entry.version, entry)
      }
    }
    // A separate lock keeps just this POST in one tab. Other tabs can still check
    // for suspension, change progress or retry after a lost acknowledgement.
    if (!navigator.locks) return send()
    return navigator.locks.request(storage + ':send:' + entry.id, { ifAvailable: true }, async (lock) => {
      if (!lock) return 'busy' as const
      await send()
    })
  }
  async function sync() {
    if (!token || cleared.current) return
    if (syncing.current) {
      resync.current = true
      return
    }
    syncing.current = true
    let requested: number | undefined
    try {
      for (const entry of current.current.queue) {
        // A peer is writing the acknowledgement. A concurrent GET could persist
        // an old copy of this queue before the storage event reaches this tab.
        // The sending tab also refreshes the sheet. The normal retry handles a closed tab.
        if ((await submit(entry)) === 'busy' && !current.current.progress) return
      }
      const before = current.current
      const active = before.progress?.sheet.version
      requested = localVersion(before)
      const response = await api<{ sheet: Sheet; logs: RecordLog[]; mediaUpdates?: MediaChange[] }>(
        path + (active ? '&active=' + active : ''),
      )
      const updated = await write((state) => {
        // Another tab may have learned of a suspension or revocation while this GET was in flight.
        if (state.barrier !== before.barrier || (state.suspended && !before.suspended)) return
        if (!state.sheet && before.sheet && !state.suspended) return
        if (state.sheet && state.sheet.version > response.sheet.version) return
        const progress = state.progress
        if (progress && progress.sheet.version !== active) {
          resync.current = true
          return
        }
        const pending = state.queue
        const logs = [
          ...pending.filter((l) => !l.interrupted && !l.partial).map(publicHistory),
          ...response.logs.filter((l) => !pending.some((p) => p.id === l.id)),
        ]
        // Keep the original prescription, set progress and unsent logs. Only
        // replace media whose use has been withdrawn, even during an older session.
        const nextProgress =
          progress && response.mediaUpdates?.length
            ? {
                ...progress,
                sheet: {
                  ...progress.sheet,
                  library: applyMediaChanges(progress.sheet.library, response.mediaUpdates),
                },
              }
            : progress
        return {
          ...state,
          logs,
          sheet: response.sheet,
          progress: nextProgress,
          suspended: false,
          revoked: undefined,
          partialSent: false,
          manualBlocked: false,
        }
      })
      if (!updated) return
      setOffline(false)
      setError('')
      warm(response.sheet, token, current.current.progress?.sheet)
    } catch (e) {
      if (e instanceof HttpError && e.status === 423) {
        if (!(await stopSession(requested))) resync.current = true
      } else if (e instanceof HttpError && e.status === 404) {
        await write(() => ({ ...blank, barrier: id(), revoked: true }))
        try {
          localStorage.removeItem(legacy)
        } catch {
          /* Storage may be unavailable. */
        }
        setError(e.message)
        setModal('')
        setDone(undefined)
        navigator.serviceWorker?.controller?.postMessage({ token, clear: true })
      } else {
        setOffline(true)
        if (current.current.suspended || current.current.queue.some((l) => l.partial)) {
          if (e instanceof HttpError && e.status > 0) warn(e.message)
        } else if (!current.current.sheet)
          setError('Conecte-se à internet para abrir esta ficha pela primeira vez.')
        else if (e instanceof HttpError && e.status > 0) warn(e.message)
      }
    } finally {
      syncing.current = false
      if (resync.current) {
        resync.current = false
        void sync()
      }
    }
  }
  useEffect(() => {
    if (preview) return
    if (resumed.current) {
      patch(resumed.current)
      resumed.current = undefined
    }

    const changed = (event: StorageEvent) => {
      if (event.key === storage || !event.key) adoptLatest()
    }
    const disconnected = () => setOffline(true),
      resume = () => {
        if (!document.hidden) sync()
      }
    // During an upgrade the previous worker can receive and ignore the first 3D asset list.
    const refreshOfflineCopy = () => {
      const { sheet, progress } = current.current
      if (token && sheet && !cleared.current) warm(sheet, token, progress?.sheet)
    }
    navigator.serviceWorker?.addEventListener('controllerchange', refreshOfflineCopy)
    addEventListener('storage', changed)
    adoptLatest()
    sync()
    addEventListener('online', sync)
    addEventListener('offline', disconnected)
    document.addEventListener('visibilitychange', resume)
    const retry = setInterval(() => {
      if (
        navigator.onLine &&
        (current.current.queue.length || (!document.hidden && current.current.progress))
      )
        sync()
    }, 12000)
    return () => {
      clearInterval(retry)
      navigator.serviceWorker?.removeEventListener('controllerchange', refreshOfflineCopy)
      removeEventListener('storage', changed)
      removeEventListener('online', sync)
      removeEventListener('offline', disconnected)
      document.removeEventListener('visibilitychange', resume)
    }
  }, [])
  useEffect(() => {
    if (local.queue.length && navigator.onLine) sync()
  }, [local.queue.length])
  useEffect(() => {
    if (!progress?.until) return
    const tick = () => {
      const t = Date.now()
      time(t)
      if (progress.until <= t && current.current.progress?.until === progress.until) {
        patch({ until: 0, paused: 0 })
        if (navigator.vibrate && !preview) navigator.vibrate([180, 90, 180])
      }
    }
    tick()
    const interval = setInterval(tick, 250)
    return () => clearInterval(interval)
  }, [progress?.until])
  useEffect(() => {
    scroll.current?.scrollTo({ top: 0 })
  }, [progress?.started, done])
  const brand = sheet?.branding
  useEffect(() => {
    if (preview) return
    document.title = 'Meu treino · ' + (brand?.name || 'PersonalMax')
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', brand?.color || '#141619')
    document.querySelector('link[rel="icon"]')?.setAttribute('href', brand?.logo || '/mark.svg')
  }, [brand, preview])
  const paint = brand ? themeColor(brand.color, theme === 'dark') : null
  const style = paint
    ? ({
        '--accent': paint.text,
        '--action': paint.color,
        '--primaryText': paint.ink,
      } as React.CSSProperties)
    : undefined
  function close() {
    setModal('')
  }
  function toggle() {
    const t = theme === 'dark' ? 'light' : 'dark'
    setTheme(t)
    if (!preview)
      try {
        localStorage.setItem('pm-theme', t)
      } catch {
        warn('Não foi possível salvar o tema.')
      }
  }
  async function forgetDevice() {
    if (!token || preview) return
    const remove = () => {
      adoptLatest()
      const old = read(legacy).local
      if (old.queue.length || old.progress) {
        report('Há uma sessão anterior neste aparelho. Reabra a ficha para concluir a sincronização.')
        return
      }
      const state = current.current
      if (state.queue.length || state.progress || locked(state) || syncing.current) {
        report('Aguarde a sincronização antes de remover esta cópia.')
        return
      }
      localStorage.removeItem(storage)
      try {
        sessionStorage.removeItem(editKey)
      } catch {
        /* Optional per-tab storage. */
      }
      stored.current = null
      localStorage.removeItem(legacy)
      cleared.current = true
      return true
    }
    try {
      const removed = navigator.locks ? await navigator.locks.request(storage, remove) : remove()
      if (!removed) return
      if ('caches' in window) await caches.delete('pm-sheet-' + token)
      current.current = blank
      setLocal(blank)
      setModal('')
      setError('A cópia da ficha foi removida deste aparelho. Você pode fechar a página.')
    } catch {
      cleared.current = false
      report('Não foi possível limpar toda a cópia. Verifique os dados do site neste navegador.')
    }
  }
  const all = useMemo(
    () => (sheet ? compileSteps(sheet.block, new Map(Object.entries(progress?.choices ?? {}))) : []),
    [sheet?.block, progress?.choices],
  )
  const statistics = useMemo(() => (sheet ? stats(sheet.block) : undefined), [sheet?.block])
  if (stopped)
    return (
      <main className="splash suspension">
        <Brand />
        <h1 tabIndex={-1} ref={suspension}>
          {verifying ? 'Verifique a ficha' : 'Ficha suspensa'}
        </h1>
        <p>
          {verifying
            ? 'Outra versão foi suspensa. Fale com seu personal e verifique a ficha atual antes de continuar.'
            : 'Interrompa o treino e fale com seu personal antes de continuar.'}
        </p>
        {local.manualBlocked && <p>Um registro manual não pôde ser enviado.</p>}
        {!!local.held?.length ? (
          <div className="stack">
            <p>
              Você pode enviar as séries já registradas ao personal. Elas ficam fora dos treinos concluídos.
            </p>
            <button className="primary" onClick={() => decidePartial(true)}>
              Enviar registro parcial
            </button>
            <details>
              <summary>Não enviar este registro</summary>
              <p>Ao descartar, as séries pendentes desta ficha serão apagadas deste aparelho.</p>
              <button className="btn danger" onClick={() => decidePartial(false)}>
                Descartar registro parcial
              </button>
            </details>
          </div>
        ) : (
          <div className="stack">
            {sendingPartial ? (
              <p role="status">Registro parcial aguardando sincronização.</p>
            ) : (
              local.partialSent && <p role="status">Registro parcial enviado ao personal.</p>
            )}
            <button className="primary" onClick={sync}>
              {sendingPartial ? 'Tentar novamente' : 'Verificar ficha'}
            </button>
          </div>
        )}
        {offline && <p role="status">Conecte-se à internet para sincronizar.</p>}
        {warning && (
          <p className="danger" role="alert">
            {warning}
          </p>
        )}
      </main>
    )
  if (!sheet || !statistics)
    return (
      <div className="splash">
        <Brand />
        {error || local.revoked ? (
          <>
            <p>
              {local.revoked
                ? 'Este link foi desativado ou não existe. Peça uma nova ficha ao seu personal.'
                : error}
            </p>
            <button
              className="primary"
              onClick={() => {
                cleared.current = false
                sync()
              }}
            >
              {cleared.current ? 'Abrir ficha novamente' : 'Tentar novamente'}
            </button>
          </>
        ) : (
          <div className="loading" />
        )}
      </div>
    )
  const active = sheet,
    rows = sheet.block.rows,
    advanced = !!sheet.block.techniques?.length
  const completed = progress?.sets || [],
    next = all[completed.length],
    r = rows.find((r) => r.id === next?.row) || rows[0],
    index = rows.indexOf(r)
  const exercise = (row: Row, choice?: string) =>
    active.library.find((e) => e.id === (choice ?? row.exercise))!
  const movement = r && exercise(r, next?.alternative)
  const movementKey = JSON.stringify([r?.id, movement?.id])
  const plannedLoad = (s: SetLog) => {
    const key = loadKey(s)
    return progress && Object.hasOwn(progress.loads, key) ? progress.loads[key] : s.load
  }
  const load = next ? plannedLoad(next) : ''
  const countable = !!repTarget(next?.reps || '')
  const actual = progress?.actual ?? (/^\d{1,3}$/.test(next?.reps.trim()) ? next.reps.trim() : '')
  const following = all[completed.length + 1]
  const group = next?.technique ? techniqueFor(sheet.block, next.row) : undefined
  const transition = group && next.stage! < group.rows.length + (group.drops?.length ?? 0)
  const completeLabel = next?.technique === 'Drop-set' ? 'Concluir etapa' : 'Concluir série'
  const feedback = progress?.feedback || {}
  const canChange =
    !!progress && !!r.alternatives?.length && next.set === 1 && !group && !feedback.discomfort
  function choose(exercise?: string) {
    if (!canChange) return
    const choices = exercise ? { ...progress?.choices, [r.id]: exercise } : { ...progress?.choices },
      loads = { ...progress?.loads }
    if (!exercise) delete choices[r.id]
    delete loads[r.id]
    patch({ choices, loads, actual: undefined, feedback: undefined })
    close()
    scroll.current?.scrollTo({ top: 0 })
  }
  function reportSet(data: Feedback) {
    patch({ feedback: { ...feedback, ...data } })
  }
  const remaining = progress?.paused || Math.max(0, Math.ceil(((progress?.until || 0) - now) / 1000))
  const ordered = local.logs.slice().sort((a, b) => b.date.localeCompare(a.date))
  function changeLoad(value: string) {
    if (!/^\d{0,4}([,.]\d{0,2})?$/.test(value)) return
    patch({ loads: { ...progress?.loads, [loadKey(next)]: value } })
  }
  async function start() {
    const started = await write((state) => {
      if (locked(state) || state.progress || state.sheet?.version !== active.version) return
      return {
        ...state,
        progress: {
          id: id(),
          sheet: active,
          sets: [],
          started: Date.now(),
          until: 0,
          paused: 0,
          loads: {},
        },
      }
    })
    if (started && navigator.onLine) void sync()
  }
  async function finish(sets: SetLog[], manual = false, interrupted?: true) {
    const log = asLog(
      {
        id: progress?.id ?? id(),
        version: active.version,
        sets,
        manual,
        interrupted,
        date: manual ? date : today(),
        duration: manual
          ? 0
          : Math.max(1, Math.round((Date.now() - (progress?.started || Date.now())) / 1000)),
      },
      active,
    )
    const saved = await write((state) => {
      if (locked(state) || localVersion(state) !== active.version) return
      if (manual ? state.progress : !progress || !state.progress || !sameStep(state.progress, progress))
        return
      return {
        ...state,
        progress: undefined,
        logs: interrupted ? state.logs : [publicHistory(log), ...state.logs],
        queue: preview ? [] : [log, ...state.queue],
      }
    })
    if (saved) setDone(log)
    close()
  }
  function complete() {
    if (saving.current || !progress || !next) return
    if (preview && onFirstSet && !completed.length) {
      onFirstSet()
      return
    }
    saving.current = true
    setTimeout(() => (saving.current = false), 350)
    const sets = [
      ...completed,
      {
        ...next,
        actualReps: countable && actual !== '' ? Number(actual) : undefined,
        feedback: Object.values(feedback).some(Boolean) ? feedback : undefined,
        load: load ? String(numberValue(load)).replace('.', ',') : '',
      },
    ]
    if (sets.length === all.length) {
      finish(sets)
      return
    }
    const t = Date.now()
    time(t)
    patch({
      sets,
      feedback: undefined,
      actual: undefined,
      until: next.rest ? t + next.rest * 1000 : 0,
      paused: 0,
    })
    if (next.technique || all[sets.length].row !== r.id)
      scroll.current?.scrollTo({ top: 0, behavior: 'smooth' })
  }
  function rewind() {
    scroll.current?.scrollTo({ top: 0 })
    const last = completed.at(-1)!
    patch({
      sets: completed.slice(0, -1),
      until: 0,
      paused: 0,
      actual: last.actualReps?.toString() ?? '',
      feedback: last.feedback,
      loads: { ...progress?.loads, [loadKey(last)]: last.load },
    })
  }
  function download() {
    pdf(active).catch(() => warn('Conecte-se à internet para baixar o PDF.'))
  }
  function moreTime() {
    time(Date.now())
    patch(progress?.paused ? { paused: remaining + 15 } : { until: Date.now() + (remaining + 15) * 1000 })
  }
  function pause() {
    time(Date.now())
    patch(
      progress?.paused
        ? { until: Date.now() + remaining * 1000, paused: 0 }
        : { paused: remaining, until: 0 },
    )
  }
  return (
    <div style={style} className={'player ' + theme + (preview ? ' embedded' : '')}>
      <div className="phone">
        {progress && remaining > 0 ? (
          <div className="restBar">
            <div>
              <small>Descanso</small>
              <b>{mmss(remaining)}</b>
            </div>
            <button onClick={pause} aria-label={progress.paused ? 'Retomar' : 'Pausar'}>
              {progress.paused ? <Play /> : <Pause />}
            </button>
            <button onClick={moreTime}>+15 s</button>
            <button onClick={() => patch({ until: 0, paused: 0 })}>
              Pular
              <SkipForward size={17} />
            </button>
          </div>
        ) : (
          <div className="athleteHeader">
            {progress ? (
              <>
                <button className="playerIcon" onClick={() => setModal('exit')} aria-label="Sair do treino">
                  <X />
                </button>
                <div className="author">
                  <strong>{sheet.label}</strong>
                  <small>
                    {completed.length} de {all.length} {advanced ? 'etapas' : 'séries'}
                  </small>
                </div>
              </>
            ) : (
              <>
                {brand?.logo ? (
                  <img src={brand.logo} alt="" className="trainerLogo" />
                ) : (
                  <Avatar person={sheet.trainer} size={40} />
                )}
                <div className="author">
                  <strong>{brand?.name || sheet.trainer.name}</strong>
                  <small>{brand?.name ? sheet.trainer.name : 'Personal trainer'}</small>
                </div>
              </>
            )}
            <button className="playerIcon" onClick={() => setModal('history')} aria-label="Histórico">
              <History size={21} />
            </button>
            <button className="playerIcon" onClick={toggle} aria-label="Alternar tema">
              {theme === 'dark' ? <Sun size={21} /> : <Moon size={21} />}
            </button>
          </div>
        )}
        <div className="phoneScroll" ref={scroll}>
          {offline && (
            <button className="offline" onClick={sync}>
              <WifiOff size={16} />
              Modo offline · Reconectar
            </button>
          )}
          {warning && <p className="notice">{warning}</p>}
          {done?.interrupted ? (
            <div className="congrats">
              <h1>Treino interrompido</h1>
              <p>
                {preview
                  ? 'Simulação encerrada.'
                  : local.queue.length
                    ? 'Relato salvo neste aparelho. Reconecte-se com o link aberto para enviar.'
                    : 'Seu relato foi enviado ao personal.'}
              </p>
              <p>Esta sessão não conta como treino concluído.</p>
            </div>
          ) : done ? (
            <div className="congrats">
              <div className="trophy">
                <Trophy size={40} />
              </div>
              <h1>Treino concluído!</h1>
              <p>
                {done.title} · {formatDate(done.date)}
              </p>
              <div className="metrics">
                <div>
                  <strong>{new Set(done.sets.map((s) => s.row)).size}</strong>
                  <small>Exercícios</small>
                </div>
                <div>
                  <strong>{done.sets.length}</strong>
                  <small>{done.sets.some((s) => s.technique) ? 'Etapas' : 'Séries'}</small>
                </div>
                {!done.manual && (
                  <div>
                    <strong>{mmss(done.duration)}</strong>
                    <small>Tempo</small>
                  </div>
                )}
              </div>
              <p>
                {preview
                  ? 'Prévia concluída. Nenhum dado foi enviado.'
                  : local.queue.length
                    ? 'Salvo neste aparelho. A sincronização será feita com o link aberto e conexão ativa.'
                    : 'Seu treino foi registrado.'}
              </p>
              <button className="aux" onClick={() => setModal('history')}>
                <History />
                Ver histórico
              </button>
            </div>
          ) : !progress ? (
            <div className="overview">
              <div className="eyebrow">
                {sheet.label} · Semana {sheet.week}
              </div>
              <h1>{sheet.block.title}</h1>
              <p>{sheet.student.name}</p>
              <div className="summary">
                <span>
                  <Dumbbell size={16} />
                  {rows.length} exercícios
                </span>
                <span>
                  <Check size={17} />
                  {statistics.sets} {advanced ? 'etapas' : 'séries'}
                </span>
                <span>
                  <Clock3 size={16} />~{statistics.minutes} min
                </span>
              </div>
              <button className="openEvolution" onClick={() => setModal('evolution')}>
                <TrendingUp size={20} /> Minha evolução <ChevronRight size={17} />
              </button>
              {sheet.block.note && <p className="guidance">{sheet.block.note}</p>}
              <div className="between workoutSection">
                <h3>Exercícios</h3>
                <button className="aux" onClick={download}>
                  <Download size={17} />
                  PDF
                </button>
              </div>
              {rows.map((item) => {
                const e = exercise(item)
                const technique = summaryFor(sheet.block, item.id)
                return (
                  <div className="playerRow" key={item.id}>
                    {technique && <div className="playerTechnique">{technique}</div>}
                    <button
                      onClick={() => select(selected === item.id ? '' : item.id)}
                      aria-expanded={selected === item.id}
                    >
                      <Thumb e={e} />
                      <span className="twoLines">
                        <strong>{e.name}</strong>
                        <small>
                          {item.sets} × {item.reps} {item.load ? '· ' + item.load + ' kg' : ''}{' '}
                          {!technique && ' · ' + item.rest + 's'}
                        </small>
                      </span>
                      <ChevronDown size={18} />
                    </button>
                    {selected === item.id && (
                      <div className="playerMore">
                        <Media e={e} />
                        <TechniqueGuide e={e} />
                        <p>
                          {e.muscle} · {e.equipment}
                        </p>
                        {!!item.alternatives?.length && (
                          <div className="approvedList">
                            <b>Alternativas autorizadas</b>
                            {item.alternatives.map((option) => {
                              const alternative = exercise(item, option.exercise)
                              return (
                                <small key={option.exercise}>
                                  {alternative.name} · {alternative.equipment} · {option.reps} ·{' '}
                                  {option.load ? option.load + ' kg' : 'Sem carga'}
                                </small>
                              )
                            })}
                          </div>
                        )}
                        {item.tempo && <p>Cadência {item.tempo}</p>}
                        {item.note && <p>{item.note}</p>}
                      </div>
                    )}
                  </div>
                )
              })}
              <button
                className="aux retro"
                onClick={() => {
                  setDate(today())
                  setModal('retro')
                }}
              >
                <CalendarPlus size={18} />
                Registrar treino anterior
              </button>
              <footer>
                {!brand?.hideCredit && (
                  <>
                    Feito com <b>PersonalMax</b>
                  </>
                )}
                <div className="playerLinks">
                  <button
                    onClick={() => {
                      report('')
                      setModal('privacy')
                    }}
                  >
                    Privacidade
                  </button>
                  <a href="/creditos.txt" rel="noreferrer" target="_blank">
                    Créditos
                  </a>
                </div>
              </footer>
            </div>
          ) : (
            <div className="session">
              <div className="progress">
                <div style={{ width: (completed.length / all.length) * 100 + '%' }} />
              </div>
              <span className="eyebrow">
                {group ? describeStep(next) : 'Exercício ' + (index + 1) + ' de ' + rows.length}
              </span>
              <h1 aria-live="polite">{movement.name}</h1>
              {!!r.alternatives?.length ? (
                <div className="sessionChoice">
                  <small>
                    {movement.equipment}
                    {next.alternative && ' · No lugar de ' + exercise(r).name}
                  </small>
                  {canChange && (
                    <button className="aux" onClick={() => setModal('substitute')}>
                      <ArrowLeftRight size={17} /> Trocar exercício
                    </button>
                  )}
                </div>
              ) : (
                <small className="noChoice">Se precisar trocar, fale com o personal.</small>
              )}
              {group && following && (
                <p className="techNext">
                  A seguir ·{' '}
                  {following.row === next.row
                    ? describeStep(following).split(' · ').slice(1).join(' · ')
                    : exercise(rows.find((x) => x.id === following.row)!).name}
                  {plannedLoad(following) && ' · ' + plannedLoad(following) + ' kg'}
                </p>
              )}
              <Media key={'media:' + movementKey} e={movement} />
              <div className="metrics">
                <div>
                  <small>{group && !group.drops ? 'Volta' : 'Série'}</small>
                  <strong>
                    {next.set}
                    <i> / {r.sets}</i>
                  </strong>
                </div>
                <div>
                  <small>Repetições</small>
                  <strong>{next.reps}</strong>
                </div>
                <div>
                  <small>{transition ? 'Transição' : 'Descanso'}</small>
                  <strong>
                    {next.rest}
                    <i> s</i>
                  </strong>
                </div>
              </div>
              <div className="weight">
                <label htmlFor="load">Carga (kg)</label>
                <div>
                  <button
                    aria-label="Diminuir carga"
                    onClick={() => changeLoad(String(Math.max(0, numberValue(load) - 1)))}
                  >
                    <Minus />
                  </button>
                  <input
                    id="load"
                    inputMode="decimal"
                    value={load}
                    placeholder="0"
                    onChange={(e) => changeLoad(e.target.value)}
                    onFocus={(e) => e.target.select()}
                  />
                  <button
                    aria-label="Aumentar carga"
                    onClick={() => changeLoad(String(numberValue(load) + 1))}
                  >
                    <Plus />
                  </button>
                </div>
              </div>
              <div className="effortForm">
                <div className="effortFields">
                  {countable && (
                    <label>
                      Reps feitas
                      <input
                        aria-label="Repetições feitas"
                        inputMode="numeric"
                        value={actual}
                        placeholder="—"
                        onFocus={(e) => e.target.select()}
                        onChange={(e) => {
                          if (/^\d{0,3}$/.test(e.target.value)) patch({ actual: e.target.value })
                        }}
                      />
                    </label>
                  )}
                  <label>
                    Esforço (RPE)
                    <select
                      aria-label="Esforço (RPE)"
                      value={feedback.rpe || ''}
                      onChange={(e) => reportSet({ rpe: +e.target.value || undefined })}
                    >
                      <option value="">Opcional</option>
                      {Array.from({ length: 10 }, (_, i) => (
                        <option key={i} value={i + 1}>
                          {i + 1}
                          {i === 0 ? ' · Leve' : i === 9 ? ' · Máximo' : ''}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label>
                    Dificuldade
                    <select
                      aria-label="Dificuldade"
                      value={feedback.difficulty || ''}
                      onChange={(e) =>
                        reportSet({ difficulty: (e.target.value as Feedback['difficulty']) || undefined })
                      }
                    >
                      <option value="">Opcional</option>
                      <option>Fácil</option>
                      <option>Adequada</option>
                      <option>Difícil</option>
                    </select>
                  </label>
                </div>
                <label className="painCheck">
                  <input
                    type="checkbox"
                    checked={!!feedback.discomfort}
                    onChange={(e) => reportSet({ discomfort: e.target.checked || undefined })}
                  />
                  Senti desconforto
                </label>
                {feedback.discomfort && (
                  <div className="effortWarning" role="status">
                    Interrompa o movimento se houver dor. Fale com o personal antes de continuar.
                    <button className="aux" onClick={complete}>
                      {completeLabel}
                    </button>
                  </div>
                )}
                <small>
                  RPE de 1 (leve) a 10 (máximo). Ao finalizar o treino, o personal recebe os relatos
                  opcionais.
                </small>
              </div>
              {(r.tempo || r.note || sheet.block.note) && (
                <p className="guidance">
                  {[r.tempo ? 'Cadência ' + r.tempo : '', r.note, sheet.block.note]
                    .filter(Boolean)
                    .join('\n')}
                </p>
              )}
              <TechniqueGuide key={'guide:' + movementKey} e={movement} />
              <div className="setList">
                {all.map((step, i) => {
                  if (step.row !== r.id) return null
                  const recorded = completed[i]
                  return (
                    <div key={i} className={i === completed.length ? 'currentSet' : ''}>
                      <span>
                        {step.technique === 'Drop-set'
                          ? 'S' + step.set + ' · Etapa ' + step.stage
                          : 'Série ' + step.set}
                      </span>
                      <span>
                        {recorded?.actualReps ?? step.reps}
                        {countable ? ' reps' : ''}
                      </span>
                      <span>{(recorded?.load ?? plannedLoad(step)) || '–'} kg</span>
                      {recorded ? (
                        <Check size={18} />
                      ) : i === completed.length ? (
                        <ChevronRight size={18} />
                      ) : (
                        <span />
                      )}
                    </div>
                  )
                })}
              </div>
              {completed.length > 0 && (
                <button className="aux" onClick={rewind}>
                  <RotateCcw size={17} />
                  {completed.at(-1)?.technique === 'Drop-set'
                    ? 'Desfazer última etapa'
                    : 'Desfazer última série'}
                </button>
              )}
            </div>
          )}
        </div>
        <div className="bottomAction">
          {local.queue.length > 0 && !preview && (
            <small>
              <CloudOff size={14} /> Aguardando sincronização
            </small>
          )}
          {progress && feedback.discomfort ? (
            <button className="go" onClick={() => setModal('stop')}>
              Interromper e registrar relato
            </button>
          ) : (
            <button
              disabled={!rows.length}
              className="go"
              onClick={done ? () => setDone(undefined) : progress ? complete : start}
            >
              {done ? (
                <>
                  <ArrowLeft />
                  Voltar ao treino
                </>
              ) : progress ? (
                <>
                  <Check />
                  {completeLabel}
                </>
              ) : (
                <>
                  <Play size={19} fill="currentColor" />
                  Iniciar treino
                </>
              )}
            </button>
          )}
        </div>
      </div>
      {modal === 'substitute' && canChange && (
        <AlternativeChooser
          row={r}
          library={active.library}
          current={next.alternative}
          choose={choose}
          close={close}
        />
      )}
      {modal === 'evolution' && (
        <Modal title="Minha evolução" cls="evoDialog" close={close}>
          <p className="muted">{sheet.label} · Apenas registros deste link</p>
          <Evolution
            logs={local.logs}
            goal={local.goal || 1}
            changeGoal={(goal) => void write((state) => ({ ...state, goal }))}
          />
        </Modal>
      )}
      {modal === 'privacy' && (
        <Modal title="Privacidade da ficha" close={close}>
          <div className="stack">
            <p>
              Quem tiver este link pode ver seu nome, a ficha e o histórico de treinos e registrar sessões.
              Compartilhe o link apenas com quem você confia.
            </p>
            <p>
              O navegador guarda a ficha, mídias, substituições, cargas e progresso para uso sem internet.
              Ao concluir o treino ou registrar uma interrupção, as séries, as trocas, a data, a duração e
              os relatos opcionais de esforço, dificuldade e desconforto são enviados ao servidor quando
              houver conexão. Os relatos ficam neste aparelho até a sincronização e são visíveis para o
              personal. O link não permite consultar esses relatos no servidor.
            </p>
            <p>
              Para pedir uma cópia, corrigir ou excluir seus dados ou trocar o link, fale com{' '}
              <strong>{sheet.trainer.name}</strong>, responsável pela ficha.
            </p>
            {!preview && (
              <>
                <p className="notice">
                  Remover a cópia local preserva o histórico no servidor. O link continua válido. Feche
                  outras abas desta ficha antes de continuar.
                </p>
                {local.queue.length > 0 ? (
                  <p>Há registros pendentes. Conecte-se para sincronizar primeiro.</p>
                ) : (
                  <button className="btn" onClick={forgetDevice}>
                    Remover cópia deste aparelho
                  </button>
                )}
                {localWarning && <p role="alert">{localWarning}</p>}
              </>
            )}
          </div>
        </Modal>
      )}
      {modal === 'retro' && (
        <Modal title="Registrar treino anterior" close={close}>
          <div className="stack">
            <p>
              Registrar todas as {advanced ? 'etapas' : 'séries'} de {sheet.block.title} com as cargas da
              ficha na data escolhida.
            </p>
            <label className="formLabel">
              Data do treino
              <input type="date" value={date} max={today()} onChange={(e) => setDate(e.target.value)} />
            </label>
            <button className="go" disabled={!date || date > today()} onClick={() => finish(all, true)}>
              Registrar treino
            </button>
          </div>
        </Modal>
      )}
      {modal === 'stop' && progress && next && feedback.discomfort && (
        <Modal title="Interromper e registrar relato?" close={close}>
          <div className="stack">
            <p>
              O personal receberá as séries já realizadas e o relato de {movement.name}. O treino não
              contará na meta semanal.
            </p>
            <button
              className="go"
              onClick={() =>
                finish(
                  [
                    ...completed,
                    { ...next, load: load ? String(numberValue(load)).replace('.', ',') : '', feedback },
                  ],
                  false,
                  true,
                )
              }
            >
              Confirmar interrupção
            </button>
            <button className="aux" onClick={close}>
              Voltar
            </button>
          </div>
        </Modal>
      )}
      {modal === 'exit' && (
        <Modal title="Interromper treino?" close={close}>
          <div className="stack">
            <p>
              Se fechar esta página, seu progresso ficará salvo neste dispositivo. Descartar apaga as séries
              desta sessão.
            </p>
            <button className="go" onClick={close}>
              Continuar treino
            </button>
            <button
              className="aux danger"
              onClick={() => {
                void write((state) => {
                  if (progress && state.progress && sameStep(state.progress, progress) && !locked(state))
                    return { ...state, progress: undefined }
                })
                close()
              }}
            >
              Descartar sessão
            </button>
          </div>
        </Modal>
      )}
      {modal === 'history' && (
        <Modal title="Histórico de treinos" close={close}>
          <div className="stack">
            {!ordered.length && <p>Nenhum treino concluído com este link ainda.</p>}
            {ordered.map((l) => (
              <details key={l.id}>
                <summary>
                  {formatDate(l.date)} · {l.title}
                </summary>
                <p>
                  {l.sets.length} {l.sets.some((x) => x.technique) ? 'etapas' : 'séries'}{' '}
                  {l.manual ? '· Registro retroativo' : '· ' + mmss(l.duration)}
                </p>
                {l.sets.some((x) => x.technique)
                  ? l.sets.map((x, i) => (
                      <p key={i}>
                        <b>{l.names[x.row]}</b> · {describeStep(x)} · {x.actualReps ?? x.reps} ×{' '}
                        {x.load || '0'} kg
                        {x.set === 1 && <Prescribed log={l} row={x.row} />}
                      </p>
                    ))
                  : Array.from(new Set(l.sets.map((s) => s.row))).map((key) => (
                      <p key={key}>
                        {l.names[key]} ·{' '}
                        {l.sets
                          .filter((x) => x.row === key)
                          .map(
                            (x) =>
                              (x.actualReps !== undefined ? x.actualReps + ' × ' : '') +
                              (x.load ? x.load + ' kg' : 'Sem carga'),
                          )
                          .join(' / ')}
                        <Prescribed log={l} row={key} />
                      </p>
                    ))}
              </details>
            ))}
          </div>
        </Modal>
      )}
    </div>
  )
}
