import { useState, useEffect, useLayoutEffect, useRef, type ReactNode } from 'react'
import { ChevronDown, Check, Search, X, Dumbbell, Play } from 'lucide-react'
import type { Person, Exercise, RecordLog } from './model'
import { Interactive } from './motion/Interactive'
export class HttpError extends Error {
  status: number
  constructor(status: number, message: string) {
    super(message)
    this.status = status
  }
}
export async function api<T = any>(
  path: string,
  body?: unknown,
  method = body ? 'POST' : 'GET',
  signal?: AbortSignal,
): Promise<T> {
  const file = body instanceof FormData
  let response: Response
  try {
    response = await fetch('/api/' + path, {
      method,
      signal,
      headers: { 'X-Personal-Max': '1', ...(!file && body ? { 'Content-Type': 'application/json' } : {}) },
      body: file ? body : JSON.stringify(body),
    })
  } catch {
    throw new HttpError(0, 'Sem conexão com o servidor. Tente novamente.')
  }
  const result = await response.json().catch(() => ({}))
  if (!response.ok) throw new HttpError(response.status, result.message || 'Erro ao enviar os dados.')
  return result
}
export const clean = (s: string) =>
  s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
export const errorMessage = (e: unknown) => (e instanceof Error ? e.message : 'Não foi possível continuar.')
export function Prescribed({ log, row }: { log: Pick<RecordLog, 'prescribed'>; row: string }) {
  const original = log.prescribed && Object.hasOwn(log.prescribed, row) && log.prescribed[row]
  if (!original) return null
  return (
    <small className="prescribed">
      No lugar de {original.name} · {original.reps} · {original.load ? original.load + ' kg' : 'Sem carga'}
    </small>
  )
}
export function Avatar({ person, size = 38 }: { person: Person; size?: number }) {
  const style = { height: size, width: size, fontSize: size * 0.34 }
  return person.photo ? (
    <img className="avatar" alt="" src={person.photo} style={style} />
  ) : (
    <span style={style} className={'avatar initial tone' + (person.name.charCodeAt(0) % 4)}>
      {person.name
        .split(' ')
        .filter(Boolean)
        .slice(0, 2)
        .map((x) => x[0])
        .join('')
        .toUpperCase()}
    </span>
  )
}
export function Thumb({ e }: { e: Exercise }) {
  const [failed, setFailed] = useState('')
  const src = e.secondImage && failed !== e.secondImage && failed !== e.image ? e.secondImage : e.image
  return (
    <span className="thumb">
      {src && failed !== src ? (
        <img src={src} loading="lazy" alt="" onError={() => setFailed(src)} />
      ) : (
        <Dumbbell />
      )}
      {e.motion && <i className="cube">3D</i>}
      {e.video && (
        <i>
          <Play size={9} fill="currentColor" />
        </i>
      )}
    </span>
  )
}
export function Media({ e }: { e: Exercise }) {
  const demo = <Demo key={e.id + '/' + e.image} e={e} />
  if (!import.meta.env.PM_RELEASE && e.motion && !e.suspended)
    return (
      <Interactive key={e.id} exercise={e}>
        {demo}
      </Interactive>
    )
  return demo
}
function Demo({ e }: { e: Exercise }) {
  const [broken, setBroken] = useState(false)
  const [second, setSecond] = useState(false)
  const [missing, setMissing] = useState('')
  const pair = e.secondImage && !missing
  const photo = second ? e.secondImage : e.image
  const frame = e.illustrated ? 'Posição' : 'Foto'
  if (e.suspended && !e.image)
    return <small>Demonstração suspensa. Confira o exercício com seu personal.</small>
  if (missing && missing === photo) return <small>Imagem indisponível.</small>
  return e.video && !broken ? (
    <video
      className="media"
      key={e.video}
      src={e.video}
      poster={e.image}
      aria-label={e.name + (e.illustrated ? ' · Animação 3D' : ' · Vídeo')}
      muted
      playsInline
      loop
      autoPlay={!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches}
      preload="metadata"
      controls
      onError={() => setBroken(true)}
    />
  ) : e.image ? (
    <>
      <img
        className="media"
        src={photo}
        alt={
          e.name +
          (e.illustrated ? ' · Ilustração 3D' : '') +
          (pair ? ' · ' + frame + (second ? ' 2 de 2' : ' 1 de 2') : '')
        }
        onError={() => {
          setMissing(photo || '')
          if (pair) setSecond(!second)
        }}
      />
      {pair && (
        <div
          className="photoSteps"
          role="group"
          aria-label={e.illustrated ? 'Posições do exercício em 3D' : 'Fotos do exercício'}
        >
          <button type="button" aria-pressed={!second} onClick={() => setSecond(false)}>
            {frame} 1
          </button>
          <button type="button" aria-pressed={second} onClick={() => setSecond(true)}>
            {frame} 2
          </button>
        </div>
      )}
      {missing && (
        <small>
          {e.illustrated
            ? second
              ? 'Primeira posição indisponível. Exibindo a segunda.'
              : 'Segunda posição indisponível. Exibindo a primeira.'
            : second
              ? 'Primeira foto indisponível. Exibindo a segunda.'
              : 'Segunda foto indisponível. Exibindo a primeira.'}
        </small>
      )}
      {broken && (
        <small>
          {e.illustrated
            ? 'Vídeo indisponível. Exibindo a ilustração 3D.'
            : 'Vídeo indisponível. Exibindo a foto.'}
        </small>
      )}
    </>
  ) : null
}
export function Modal({
  title,
  close,
  children,
  wide = false,
  cls = '',
}: {
  title: string
  close: () => void
  children: ReactNode
  wide?: boolean
  cls?: string
}) {
  const ref = useRef<HTMLDialogElement>(null)
  // Close before detaching the dialog so the browser can restore the opener's focus.
  useLayoutEffect(() => {
    const d = ref.current!
    d.showModal()
    return () => d.close()
  }, [])
  return (
    <dialog
      aria-label={title}
      ref={ref}
      className={'modal ' + (wide ? 'wide ' : '') + cls}
      onCancel={(e) => {
        e.preventDefault()
        close()
      }}
      onClick={(e) => {
        if (e.target === ref.current) close()
      }}
    >
      <div>
        <div className="modalHeader">
          <h2>{title}</h2>
          <button aria-label="Fechar" className="icon" onClick={close}>
            <X />
          </button>
        </div>
        {children}
      </div>
    </dialog>
  )
}
export function SearchBox({
  placeholder,
  value,
  onChange,
  shortcut,
  id,
}: {
  placeholder: string
  value: string
  onChange: (s: string) => void
  shortcut?: string
  id?: string
}) {
  return (
    <div className="search">
      <Search size={17} />
      <input
        type="search"
        id={id}
        autoComplete="off"
        placeholder={placeholder}
        aria-label={placeholder}
        value={value}
        onChange={(e) => onChange(e.target.value)}
      />
      {value ? (
        <button className="icon" onClick={() => onChange('')} aria-label="Limpar busca">
          <X size={15} />
        </button>
      ) : (
        shortcut && <kbd>{shortcut}</kbd>
      )}
    </div>
  )
}
type Item = {
  label: string
  icon?: ReactNode
  action: () => void
  danger?: boolean
  active?: boolean
  disabled?: boolean
  line?: boolean
}
export function Menu({
  children,
  items,
  title,
  cls = 'icon',
  align = 'right',
}: {
  children: ReactNode
  items: Item[]
  title: string
  cls?: string
  align?: string
}) {
  const [pos, set] = useState<React.CSSProperties | null>(null)
  const wrap = useRef<HTMLDivElement>(null),
    anchor = useRef(0)
  useEffect(() => {
    if (!pos) return
    const hide = (e: Event) => {
      if (wrap.current?.contains(e.target as Node)) return
      const button = wrap.current?.querySelector('button')
      if (
        e.type === 'scroll' &&
        button &&
        Math.abs(button.getBoundingClientRect().top - anchor.current) < 1
      )
        return
      set(null)
    }
    const esc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') set(null)
    }
    const close = () => set(null)
    document.addEventListener('pointerdown', hide)
    document.addEventListener('keydown', esc)
    document.addEventListener('scroll', hide, true)
    window.addEventListener('resize', close)
    return () => {
      document.removeEventListener('pointerdown', hide)
      document.removeEventListener('keydown', esc)
      document.removeEventListener('scroll', hide, true)
      window.removeEventListener('resize', close)
    }
  }, [pos])
  return (
    <div ref={wrap} className="menuWrap">
      <button
        type="button"
        title={title}
        aria-label={title}
        aria-expanded={!!pos}
        className={cls}
        onClick={(e) => {
          const r = e.currentTarget.getBoundingClientRect(),
            up = r.bottom + items.length * 41 + 28 > innerHeight && r.top > innerHeight / 2
          anchor.current = r.top
          set(
            pos
              ? null
              : {
                  left: Math.max(10, Math.min(innerWidth - 246, align === 'left' ? r.left : r.right - 236)),
                  ...(up
                    ? { bottom: innerHeight - r.top + 6, maxHeight: r.top - 18 }
                    : { top: r.bottom + 6, maxHeight: innerHeight - r.bottom - 18 }),
                },
          )
        }}
      >
        {children}
      </button>
      {pos && (
        <div className="dropdown" style={pos}>
          {items.map((item, i) => (
            <button
              key={i}
              type="button"
              disabled={item.disabled}
              className={[
                item.danger ? 'danger' : '',
                item.active ? 'selected' : '',
                item.line ? 'line' : '',
              ].join(' ')}
              onClick={() => {
                // Return focus to the persistent trigger before an action opens a dialog.
                wrap.current?.querySelector('button')?.focus({ preventScroll: true })
                set(null)
                item.action()
              }}
            >
              {item.icon}
              {item.label}
              {item.active && <Check size={16} />}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
export function Select({
  value,
  options,
  onChange,
  title,
}: {
  value: string
  options: string[]
  onChange: (x: string) => void
  title: string
}) {
  return (
    <div className={'select' + (value ? ' picked' : '')}>
      <span>{value || title}</span>
      <ChevronDown size={15} />
      <select aria-label={title} value={value} onChange={(e) => onChange(e.target.value)}>
        <option value="">{title}</option>
        {options.map((x) => (
          <option key={x}>{x}</option>
        ))}
      </select>
    </div>
  )
}
export function Brand() {
  return (
    <div className="brand">
      <img src="/mark.svg" alt="" />
      Personal<span>Max</span>
    </div>
  )
}
export async function upload(file?: File) {
  if (!file) return
  const form = new FormData()
  form.append('file', file)
  return api<{ image: string; video: string }>('upload', form)
}
