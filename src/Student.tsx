import { useEffect, useState, useRef } from 'react'
import {
  Moon,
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
  type RecordLog,
  type Row,
  stats,
  id,
  today,
  formatDate,
} from './model'
import { Avatar, Media, api, HttpError, Modal, Brand, Thumb } from './common'
import { themeColor } from './brand'
import { pdf } from './pdf'
import './student.css'
type Progress = {
  sheet: Sheet
  sets: SetLog[]
  started: number
  until: number
  paused: number
  loads: Record<string, string>
}
type Local = { sheet?: Sheet; logs: RecordLog[]; queue: RecordLog[]; progress?: Progress }
const blank: Local = { logs: [], queue: [] }
const mmss = (s: number) =>
  String(Math.floor(s / 60)).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0')
const numberValue = (s: string) => Number(s.replace(',', '.')) || 0
function read(key: string): Local {
  try {
    return JSON.parse(localStorage.getItem(key) || 'null') || blank
  } catch {
    return blank
  }
}
function asLog(log: Log, sheet: Sheet): RecordLog {
  return {
    ...log,
    student: '',
    label: sheet.label,
    title: sheet.block.title,
    names: Object.fromEntries(
      sheet.block.rows.map((r) => [r.id, sheet.library.find((e) => e.id === r.exercise)!.name]),
    ),
  }
}
function warm(sheet: Sheet, token: string) {
  if (!('serviceWorker' in navigator) || !navigator.onLine) return
  navigator.serviceWorker.ready.then(({ active }) =>
    active?.postMessage({
      token,
      assets: [
        sheet.trainer.photo,
        sheet.branding?.logo,
        ...sheet.library.flatMap((e) => [e.image, e.secondImage, e.video]),
      ].filter(Boolean),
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
  const storage = 'personalmax:' + token
  const [local, setLocal] = useState<Local>(() => (preview ? { ...blank, sheet: preview } : read(storage)))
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
  const saving = useRef(false)
  const cleared = useRef(false)
  const [localWarning, report] = useState('')
  function write(next: Local) {
    current.current = next
    setLocal(next)
    if (!preview) {
      try {
        localStorage.setItem(storage, JSON.stringify(next))
      } catch {
        warn('Sem espaço no aparelho. Mantenha esta tela aberta até sincronizar.')
      }
    }
  }
  function patch(fields: Partial<Progress>) {
    const p = current.current.progress
    if (p) write({ ...current.current, progress: { ...p, ...fields } })
  }
  async function sync() {
    if (!token || cleared.current) return
    if (syncing.current) {
      resync.current = true
      return
    }
    syncing.current = true
    try {
      for (const entry of current.current.queue) {
        await api('t/' + token, entry)
        write({ ...current.current, queue: current.current.queue.filter((l) => l.id !== entry.id) })
      }
      const response = await api<{ sheet: Sheet; logs: RecordLog[] }>('t/' + token)
      const pending = current.current.queue
      const logs = [...pending, ...response.logs.filter((l) => !pending.some((p) => p.id === l.id))]
      write({ ...current.current, logs, sheet: response.sheet })
      setOffline(false)
      setError('')
      warm(response.sheet, token)
    } catch (e) {
      if (e instanceof HttpError && e.status === 404) {
        write(blank)
        setError(e.message)
        setModal('')
        setDone(undefined)
        navigator.serviceWorker?.controller?.postMessage({ token, clear: true })
      } else {
        setOffline(true)
        if (!current.current.sheet)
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

    const disconnected = () => setOffline(true),
      resume = () => {
        if (!document.hidden) sync()
      }
    sync()
    addEventListener('online', sync)
    addEventListener('offline', disconnected)
    document.addEventListener('visibilitychange', resume)
    const retry = setInterval(() => {
      if (navigator.onLine && current.current.queue.length) sync()
    }, 12000)
    return () => {
      clearInterval(retry)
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
    if (!token || preview || current.current.queue.length || current.current.progress || syncing.current) {
      report('Aguarde a sincronização antes de remover esta cópia.')
      return
    }
    cleared.current = true
    try {
      localStorage.removeItem(storage)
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
  if (!sheet)
    return (
      <div className="splash">
        <Brand />
        {error ? (
          <>
            <p>{error}</p>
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
    statistics = stats(sheet.block)
  const all = rows.flatMap((r) =>
    Array.from({ length: Number(r.sets) }, (_, i) => ({
      row: r.id,
      set: i + 1,
      load: r.load,
      reps: r.reps,
    })),
  )
  const completed = progress?.sets || [],
    next = all[completed.length],
    r = rows.find((r) => r.id === next?.row) || rows[0],
    index = rows.indexOf(r)
  const exercise = (row: Row) => active.library.find((e) => e.id === row.exercise)!
  const load = progress?.loads[r?.id] ?? r?.load ?? ''
  const remaining = progress?.paused || Math.max(0, Math.ceil(((progress?.until || 0) - now) / 1000))
  const ordered = local.logs.slice().sort((a, b) => b.date.localeCompare(a.date))
  function changeLoad(value: string) {
    if (!/^\d{0,4}([,.]\d{0,2})?$/.test(value)) return
    patch({ loads: { ...progress?.loads, [r.id]: value } })
  }
  function start() {
    write({
      ...local,
      progress: { sheet: active, sets: [], started: Date.now(), until: 0, paused: 0, loads: {} },
    })
  }
  function finish(sets: SetLog[], manual = false) {
    const log = asLog(
      {
        id: id(),
        version: active.version,
        sets,
        manual,
        date: manual ? date : today(),
        duration: manual
          ? 0
          : Math.max(1, Math.round((Date.now() - (progress?.started || Date.now())) / 1000)),
      },
      active,
    )
    write({
      ...local,
      progress: undefined,
      logs: [log, ...local.logs],
      queue: preview ? [] : [log, ...local.queue],
    })
    setDone(log)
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
    const sets = [...completed, { ...next, load: load ? String(numberValue(load)).replace('.', ',') : '' }]
    if (sets.length === all.length) {
      finish(sets)
      return
    }
    const t = Date.now()
    time(t)
    patch({ sets, until: Number(r.rest) ? t + Number(r.rest) * 1000 : 0, paused: 0 })
    if (all[sets.length].row !== r.id) scroll.current?.scrollTo({ top: 0, behavior: 'smooth' })
  }
  function rewind() {
    patch({ sets: completed.slice(0, -1), until: 0, paused: 0 })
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
                    {completed.length} de {all.length} séries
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
          {done ? (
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
                  <strong>{rows.length}</strong>
                  <small>Exercícios</small>
                </div>
                <div>
                  <strong>{done.sets.length}</strong>
                  <small>Séries</small>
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
                  {statistics.sets} séries
                </span>
                <span>
                  <Clock3 size={16} />~{statistics.minutes} min
                </span>
              </div>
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
                return (
                  <div className="playerRow" key={item.id}>
                    <button
                      onClick={() => select(selected === item.id ? '' : item.id)}
                      aria-expanded={selected === item.id}
                    >
                      <Thumb e={e} />
                      <span className="twoLines">
                        <strong>{e.name}</strong>
                        <small>
                          {item.sets} × {item.reps} {item.load ? '· ' + item.load + ' kg' : ''} ·{' '}
                          {item.rest}s
                        </small>
                      </span>
                      <ChevronDown size={18} />
                    </button>
                    {selected === item.id && (
                      <div className="playerMore">
                        <Media e={e} />
                        <p>
                          {e.muscle} · {e.equipment}
                        </p>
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
                Exercício {index + 1} de {rows.length}
              </span>
              <h1>{exercise(r).name}</h1>
              <Media key={r.id} e={exercise(r)} />
              <div className="metrics">
                <div>
                  <small>Série</small>
                  <strong>
                    {next.set}
                    <i> / {r.sets}</i>
                  </strong>
                </div>
                <div>
                  <small>Repetições</small>
                  <strong>{r.reps}</strong>
                </div>
                <div>
                  <small>Descanso</small>
                  <strong>
                    {r.rest}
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
              {(r.tempo || r.note || sheet.block.note) && (
                <p className="guidance">
                  {[r.tempo ? 'Cadência ' + r.tempo : '', r.note, sheet.block.note]
                    .filter(Boolean)
                    .join('\n')}
                </p>
              )}
              <div className="setList">
                {Array.from({ length: +r.sets }, (_, i) => {
                  const recorded = completed.find((x) => x.row === r.id && x.set === i + 1)
                  return (
                    <div key={i} className={i + 1 === next.set ? 'currentSet' : ''}>
                      <span>Série {i + 1}</span>
                      <span>{r.reps} reps</span>
                      <span>{recorded?.load || (!recorded && load) || '–'} kg</span>
                      {recorded ? (
                        <Check size={18} />
                      ) : i + 1 === next.set ? (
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
                  Desfazer última série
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
                Concluir série
              </>
            ) : (
              <>
                <Play size={19} fill="currentColor" />
                Iniciar treino
              </>
            )}
          </button>
        </div>
      </div>
      {modal === 'privacy' && (
        <Modal title="Privacidade da ficha" close={close}>
          <div className="stack">
            <p>
              Quem tiver este link pode ver seu nome, a ficha e o histórico de treinos e registrar sessões.
              Compartilhe o link apenas com quem você confia.
            </p>
            <p>
              O navegador guarda a ficha, mídias, cargas e progresso para uso sem internet. Ao concluir o
              treino, as séries, a data e a duração são enviadas ao servidor quando houver conexão.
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
              Registrar todas as séries de {sheet.block.title} com as cargas da ficha na data escolhida.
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
                write({ ...local, progress: undefined })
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
                  {l.sets.length} séries {l.manual ? '· Registro retroativo' : '· ' + mmss(l.duration)}
                </p>
                {Array.from(new Set(l.sets.map((s) => s.row))).map((key) => (
                  <p key={key}>
                    {l.names[key]} ·{' '}
                    {l.sets
                      .filter((x) => x.row === key)
                      .map((x) => (x.load ? x.load + ' kg' : 'Sem carga'))
                      .join(' / ')}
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
