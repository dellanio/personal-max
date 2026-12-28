import { useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import {
  ArrowDownToLine,
  ArrowUpFromLine,
  ArrowRightLeft,
  ChevronLeft,
  ChevronRight,
  CircleCheck,
  CircleHelp,
  CircleAlert,
  CircleDot,
  Clapperboard,
  ClipboardList,
  FileCheck2,
  Images,
  Info,
  ListFilter,
  MessageSquareWarning,
  Search,
  ShieldCheck,
  StepForward,
  StepBack,
  Play,
  Pause,
  Maximize,
  X,
} from 'lucide-react'
import '@fontsource-variable/inter'
import '@fontsource-variable/manrope'
import './review.css'
import type { ReviewItem } from '../../scripts/libraryReview.ts'
import {
  keyOf,
  mergeReviews,
  parseReport,
  quantity,
  reviewFormat,
  titleKey,
  today,
  validReviewer,
  type Opinion,
  type Role,
} from './decisions.ts'

const queue: ReviewItem[] = JSON.parse(document.getElementById('library')!.textContent!)
const normalize = (query: string) => query.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().trim()
const storageKey = reviewFormat + '/' + queue.map((e) => e.signature.slice(0, 8)).join('')
const pageSize = 13
const roles = { coach: 'Execução', rights: 'Direitos' } as const
const noStorage = 'O navegador não permite salvar aqui. Exporte os pareceres antes de sair.'

function restore() {
  try {
    const saved = localStorage.getItem(storageKey)
    return { opinions: saved ? parseReport(JSON.parse(saved), queue) : [], warning: '' }
  } catch {
    return { opinions: [], warning: noStorage }
  }
}
const loaded = restore()

function ReviewVideo({ item }: { item: ReviewItem }) {
  const video = useRef<HTMLVideoElement>(null)
  const [speed, setSpeed] = useState(1)
  const [playing, setPlaying] = useState(false)
  const [position, setPosition] = useState(0)
  const [count, setCount] = useState(0)
  const [fault, setFault] = useState(false)
  const frame = (time: number) => Math.floor(time * 24 + 0.001)
  const playLabel = playing ? 'Pausar' : 'Reproduzir'
  function seek(index: number) {
    const player = video.current
    if (!player || !count) return
    player.pause()
    const next = (index + count) % count
    player.currentTime = next / 24
    setPosition(next)
  }
  async function toggle() {
    const player = video.current
    if (!player) return
    try {
      if (player.paused) await player.play()
      else player.pause()
    } catch (error) {
      if (!(error instanceof DOMException && error.name === 'AbortError')) setFault(true)
    }
  }
  return (
    <div className="player">
      <video
        muted
        playsInline
        loop
        preload="metadata"
        ref={video}
        poster={item.image}
        src={item.video}
        aria-label={'Animação 3D de ' + item.name}
        aria-describedby="execution"
        onLoadedMetadata={(e) => setCount(Math.round(e.currentTarget.duration * 24))}
        onTimeUpdate={(e) => setPosition(frame(e.currentTarget.currentTime))}
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        onError={() => setFault(true)}
      />
      {fault && (
        <p className="error" role="alert">
          Vídeo indisponível. Confira a pasta de mídia e o suporte a H.264.
        </p>
      )}
      <div className="timeline">
        <input
          type="range"
          aria-label="Quadro do vídeo"
          disabled={!count}
          min={0}
          max={Math.max(0, count - 1)}
          step={1}
          value={position}
          onChange={(e) => seek(Number(e.target.value))}
        />
      </div>
      <div className="player-bar">
        <button className="primary icon" aria-label={playLabel} title={playLabel} onClick={toggle}>
          {playing ? <Pause /> : <Play />}
        </button>
        <button
          className="icon"
          disabled={!count}
          aria-label="Quadro anterior"
          title="Quadro anterior"
          onClick={() => seek(frame(video.current?.currentTime ?? 0) - 1)}
        >
          <StepBack />
        </button>
        <button
          className="icon"
          disabled={!count}
          aria-label="Próximo quadro"
          title="Próximo quadro"
          onClick={() => seek(frame(video.current?.currentTime ?? 0) + 1)}
        >
          <StepForward />
        </button>
        <span>
          <Clapperboard /> Animação 3D
        </span>
        <output aria-live="off">
          {Math.min(position + 1, count)} / {count}
        </output>
        <select
          aria-label="Velocidade"
          value={speed}
          onChange={(e) => {
            const value = Number(e.target.value)
            if (video.current) video.current.playbackRate = value
            setSpeed(value)
          }}
        >
          <option value={0.25}>0,25×</option>
          <option value={0.5}>0,5×</option>
          <option value={1}>1×</option>
        </select>
        {document.fullscreenEnabled && (
          <button
            className="icon"
            aria-label="Tela cheia"
            title="Tela cheia"
            onClick={(e) => {
              if (document.fullscreenElement) void document.exitFullscreen()
              else void e.currentTarget.closest('.player')?.requestFullscreen()
            }}
          >
            <Maximize />
          </button>
        )}
      </div>
    </div>
  )
}

function Details({ item }: { item: ReviewItem }) {
  return (
    <>
      {item.video ? (
        <ReviewVideo key={item.id} item={item} />
      ) : (
        <div className="stills">
          {[item.image, item.secondImage].map((src, i) => (
            <figure key={src}>
              <img src={src} alt={item.name + ' · posição ' + (i + 1)} aria-describedby="execution" />
              <figcaption>
                <Images />
                Posição {i + 1} · 3D
              </figcaption>
            </figure>
          ))}
        </div>
      )}
      <div className="cues">
        <h2>
          <CircleDot />
          Orientação
        </h2>
        <p id="execution">{item.execution}</p>
        <h2>
          <CircleAlert />
          Erro comum
        </h2>
        <p>{item.mistake}</p>
        {item.options.length > 0 && (
          <details>
            <summary>Alternativas em outro equipamento ({item.options.length})</summary>
            <ul>
              {item.options.map((option) => (
                <li key={option.id}>
                  {option.name} · {option.equipment} ({option.id})
                </li>
              ))}
            </ul>
          </details>
        )}
      </div>
    </>
  )
}

function Guide() {
  const dialog = useRef<HTMLDialogElement>(null)
  return (
    <>
      <button
        className="icon"
        aria-label="Como revisar"
        title="Como revisar"
        onClick={() => dialog.current?.showModal()}
      >
        <CircleHelp />
      </button>
      <dialog aria-labelledby="help" ref={dialog}>
        <div className="row">
          <h2 id="help">Como revisar</h2>
          <button className="icon" aria-label="Fechar ajuda" onClick={() => dialog.current?.close()}>
            <X />
          </button>
        </div>
        <ol>
          <li>
            Selecione o piloto, um lote ou um grupo. Cada grupo reúne 13 exercícios. O número da linha
            remete à aba Fila da planilha.
          </li>
          <li>
            Em <b>Execução</b>, o profissional de educação física confere o movimento completo, o
            enquadramento, os apoios, a orientação, o erro e as alternativas. Observe também a aterrissagem
            nos saltos e a entrada nas posições estáticas.
          </li>
          <li>
            Em <b>Direitos</b>, o responsável confere a origem, a autoria e a permissão de uso comercial. A
            pasta contém os créditos, o código de produção e o registro de origem.
          </li>
          <li>
            Informe um código autorizado para o projeto e registre sua decisão. Descreva o que corrigir se
            pedir ajuste. Evite dados pessoais e documentos privados.
          </li>
          <li>
            Exporte o JSON antes de sair e guarde uma cópia. Importe o arquivo para retomar em outro
            dispositivo. Os pareceres ficam neste navegador e só os arquivos exportados podem ser entregues
            à equipe.
          </li>
        </ol>
      </dialog>
    </>
  )
}

function App() {
  const [opinions, setOpinions] = useState(loaded.opinions)
  const [warning, setWarning] = useState(loaded.warning)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [role, setRole] = useState<Role>('coach')
  const [codes, setCodes] = useState({ coach: '', rights: '' })
  const [drafts, setDrafts] = useState<Record<string, string>>({})
  const [search, setSearch] = useState('')
  const [scope, setScope] = useState('all')
  const [index, setIndex] = useState(0)
  const [opened, setOpened] = useState(false)
  const listButton = useRef<HTMLButtonElement>(null)
  const picker = useRef<HTMLInputElement>(null)
  const heading = useRef<HTMLHeadingElement>(null)
  const label = roles[role]
  const results = queue.filter((e) => {
    const match =
      scope === 'all' ||
      (scope === 'pilot' ? e.pilot : scope === String(e.batch) || scope === e.batch + '-' + e.group)
    return (
      match &&
      normalize([e.name, e.id, e.kind, e.equipment, e.aliases].join(' ')).includes(normalize(search))
    )
  })
  const item = results[index]
  const start = Math.floor(index / pageSize) * pageSize
  const saved = new Map(opinions.map((op) => [keyOf(op), op]))
  const key = item ? titleKey(item.id, role) : ''
  const prior = saved.get(key)
  const returned = prior?.decision === 'changes' ? prior : item?.returned?.[role]
  const blocked = !!returned && returned.signature === item.signature
  const note = drafts[key] ?? prior?.note ?? ''
  const current = opinions.filter((op) => op.role === role)
  const progress = current.filter((op) => op.decision === 'approved').length
  const range = results.slice(start, start + pageSize)
  function clear() {
    setMessage('')
    setError('')
  }
  function select(next: number, focus = false) {
    setIndex(next)
    clear()
    setOpened(false)
    if (focus)
      requestAnimationFrame(() => {
        heading.current?.focus({ preventScroll: true })
        heading.current?.scrollIntoView({ block: 'nearest' })
      })
  }
  function persist(next: Opinion[]) {
    setOpinions(next)
    try {
      localStorage.setItem(storageKey, JSON.stringify({ format: reviewFormat, opinions: next }))
    } catch {
      setWarning(noStorage)
    }
  }
  function decide(decision: Opinion['decision']) {
    clear()
    if (blocked && decision === 'approved') {
      setError('Aguarde a versão corrigida para aprovar.')
      return
    }
    const by = codes[role].trim()
    if (!validReviewer(by)) {
      setError(
        'Informe um código de 2 a 64 caracteres. Use letras, números, espaço, ponto, barra, hífen ou sublinhado.',
      )
      return
    }
    if (decision === 'changes' && !note.trim()) {
      setError('Descreva o ajuste na observação antes de continuar.')
      return
    }
    const recorded = prior ?? item[role] ?? item.returned?.[role]
    if (recorded?.signature === item.signature && recorded.by !== by) {
      setError('Há um parecer de outro responsável. Exporte os registros e confira com a equipe.')
      return
    }
    const opinion = {
      id: item.id,
      signature: item.signature,
      date: today(),
      by,
      role,
      note: note.trim(),
      decision,
    }
    saved.set(key, opinion)
    persist([...saved.values()])
    setDrafts((old) => {
      const copy = { ...old }
      delete copy[key]
      return copy
    })
  }
  function download() {
    const blob = new Blob([JSON.stringify({ format: reviewFormat, opinions }, null, 2)], {
      type: 'application/json',
    })
    const link = document.createElement('a')
    link.href = URL.createObjectURL(blob)
    link.download = 'personalmax-pareceres-' + today() + '.json'
    link.click()
    setTimeout(() => URL.revokeObjectURL(link.href), 1000)
    setMessage(
      'Arquivo preparado com ' +
        quantity(opinions.length, 'parecer registrado', 'pareceres registrados') +
        '.',
    )
  }
  async function load(file?: File) {
    if (!file) return
    clear()
    try {
      if (file.size > 6 * 1024 * 1024) throw Error('Selecione um JSON de até 6 MB.')
      const incoming = parseReport(JSON.parse(await file.text()), queue)
      persist(mergeReviews(opinions, incoming))
      setMessage(quantity(incoming.length, 'parecer carregado', 'pareceres carregados') + '.')
    } catch (reason) {
      setMessage(
        reason instanceof Error && !(reason instanceof SyntaxError)
          ? reason.message
          : 'Confira o arquivo JSON de pareceres.',
      )
    }
  }
  return (
    <>
      <header>
        <div className="brand">
          <img src="mark.svg" alt="" />
          Personal<span>Max</span>
        </div>
        <strong>Revisão da biblioteca</strong>
        <div className="actions">
          <Guide />
          <input
            ref={picker}
            type="file"
            accept=".json,application/json"
            hidden
            onChange={(e) => {
              void load(e.target.files?.[0])
              e.target.value = ''
            }}
          />
          <button
            aria-label="Importar pareceres"
            title="Importar pareceres"
            onClick={() => picker.current?.click()}
          >
            <ArrowUpFromLine />
            <span>Importar</span>
          </button>
          <button
            className="primary"
            aria-label="Exportar pareceres"
            title="Exportar pareceres"
            disabled={!opinions.length}
            onClick={download}
          >
            <ArrowDownToLine />
            <span>Exportar pareceres</span>
          </button>
        </div>
      </header>
      {warning && (
        <div className="banner" role="alert">
          {warning}
        </div>
      )}
      {message && (
        <div className="banner" role="status">
          {message}
          <button aria-label="Fechar aviso" className="icon" onClick={() => setMessage('')}>
            <X />
          </button>
        </div>
      )}
      <div className="layout">
        <button
          ref={listButton}
          className="toggle"
          aria-label={opened ? 'Fechar fila' : 'Abrir fila'}
          aria-controls="queue"
          aria-expanded={opened}
          onClick={() => setOpened(!opened)}
        >
          <ListFilter />
          {opened ? 'Fechar fila' : 'Abrir fila'} <span>{quantity(results.length, 'item', 'itens')}</span>
        </button>
        <aside
          id="queue"
          className={opened ? 'open' : ''}
          aria-label="Fila de revisão"
          onKeyDown={(e) => {
            if (e.key === 'Escape') {
              setOpened(false)
              listButton.current?.focus()
            }
          }}
        >
          <div className="filters">
            <div className="row">
              <h2>Fila de revisão</h2>
              <span>{results.length}</span>
            </div>
            <label className="search">
              <Search />
              <input
                type="search"
                placeholder="Buscar nome, ID ou material"
                aria-label="Buscar exercícios"
                value={search}
                onChange={(e) => {
                  setIndex(0)
                  clear()
                  setSearch(e.target.value)
                }}
              />
            </label>
            <select
              name="scope"
              aria-label="Filtrar fila"
              value={scope}
              onChange={(e) => {
                setIndex(0)
                clear()
                setScope(e.target.value)
              }}
            >
              <option value="all">Todos os lotes</option>
              <option value="pilot">Piloto · 12 vídeos</option>
              {[1, 2, 3].map((batch) => (
                <optgroup key={batch} label={'Lote ' + batch}>
                  <option value={batch}>Lote {batch} · completo</option>
                  {Array.from({ length: 10 }, (_, i) => (
                    <option key={i} value={batch + '-' + (i + 1)}>
                      Lote {batch} · Grupo {i + 1}
                    </option>
                  ))}
                </optgroup>
              ))}
            </select>
          </div>
          <div className="entries">
            {range.map((entry, i) => {
              const state = saved.get(titleKey(entry.id, role))?.decision
              return (
                <button
                  key={entry.id}
                  data-exercise={entry.id}
                  aria-current={entry.id === item?.id ? 'true' : undefined}
                  onClick={() => select(start + i, true)}
                >
                  <img src={entry.image} loading="lazy" alt="" />
                  <span>
                    {entry.name}
                    <small>
                      {entry.id} · {entry.video ? 'Vídeo' : 'Duas posições'}
                    </small>
                  </span>
                  {state === 'approved' ? (
                    <CircleCheck className="yes" aria-label="Aprovado" />
                  ) : state === 'changes' ? (
                    <MessageSquareWarning className="adjust" aria-label="Ajuste pedido" />
                  ) : null}
                </button>
              )
            })}
          </div>
          {results.length > pageSize && (
            <div className="pages">
              <button
                className="icon"
                aria-label="Página anterior"
                disabled={!start}
                onClick={() => {
                  setIndex(start - pageSize)
                  clear()
                }}
              >
                <ChevronLeft />
              </button>
              {start + 1}–{start + range.length} de {results.length}
              <button
                className="icon"
                aria-label="Próxima página"
                disabled={start + pageSize >= results.length}
                onClick={() => {
                  setIndex(start + pageSize)
                  clear()
                }}
              >
                <ChevronRight />
              </button>
            </div>
          )}
        </aside>
        {item ? (
          <main>
            <div className="workspace">
              <div className="nav">
                <span>
                  Lote {item.batch} · Grupo {item.group} <b>/</b> {item.id}
                </span>
                <div className="buttons">
                  <button
                    className="icon"
                    aria-label="Exercício anterior"
                    title="Exercício anterior"
                    disabled={index === 0}
                    onClick={() => select(index - 1)}
                  >
                    <ChevronLeft />
                  </button>
                  <button
                    className="icon"
                    aria-label="Próximo exercício"
                    title="Próximo exercício"
                    disabled={index === results.length - 1}
                    onClick={() => select(index + 1)}
                  >
                    <ChevronRight />
                  </button>
                </div>
              </div>
              <h1 ref={heading} tabIndex={-1}>
                {item.name}
              </h1>
              <p className="meta">
                {item.kind} <b>·</b> {item.muscle} <b>·</b> {item.equipment}
              </p>
              <Details item={item} />
            </div>
            <section className="review" aria-label="Parecer">
              <div className="row">
                <h2>Seu parecer</h2>
                <span>Linha {item.line}</span>
              </div>
              <div className="tabs">
                {(['coach', 'rights'] as const).map((r) => (
                  <button
                    key={r}
                    aria-pressed={role === r}
                    onClick={() => {
                      clear()
                      setRole(r)
                    }}
                  >
                    {r === 'coach' ? <ClipboardList /> : <ShieldCheck />}
                    {roles[r]}
                  </button>
                ))}
              </div>
              {role === 'coach' ? (
                <p className="hint">
                  Confira a trajetória, a postura, os apoios, o enquadramento e as instruções de cada
                  exercício.
                </p>
              ) : (
                <div className="source">
                  <p>{item.credit}</p>
                  <dl>
                    <dt>Origem</dt>
                    <dd>{item.origin}</dd>
                    <dt>Formato</dt>
                    <dd>{item.adaptation}</dd>
                    <dt>Termos</dt>
                    <dd>
                      <a href="origem.txt" target="_blank" rel="noreferrer">
                        {item.license}
                      </a>
                    </dd>
                  </dl>
                </div>
              )}
              <div className="ref">
                <ArrowRightLeft />
                {item.existing ? 'Novo vídeo em ID existente' : 'Novo exercício'}
                {item.pilot ? ' · Piloto' : ''}
              </div>
              {blocked && (
                <p className="adjust">
                  Ajuste solicitado por {returned?.by}. Aguarde a versão corrigida para aprovar.
                </p>
              )}
              {item[role]?.signature === item.signature && (
                <p className="hint">
                  Registro existente no inventário · {item[role]?.by} em {item[role]?.date}
                </p>
              )}
              <label>
                Código do responsável
                <input
                  type="text"
                  autoComplete="off"
                  value={codes[role]}
                  maxLength={64}
                  onChange={(e) => {
                    clear()
                    setCodes({ ...codes, [role]: e.target.value })
                  }}
                  placeholder="Ex. Equipe-01"
                />
              </label>
              <label>
                Observação
                <textarea
                  rows={4}
                  value={note}
                  maxLength={1000}
                  onChange={(e) => {
                    clear()
                    setDrafts({ ...drafts, [key]: e.target.value })
                  }}
                  placeholder="Obrigatória para pedir ajuste"
                />
              </label>
              {error && (
                <p className="error" role="alert">
                  {error}
                </p>
              )}
              <div className="decide">
                <button onClick={() => decide('changes')}>
                  <MessageSquareWarning />
                  Pedir ajuste
                </button>
                <button className="primary" disabled={blocked} onClick={() => decide('approved')}>
                  <CircleCheck />
                  Aprovar
                </button>
              </div>
              <div role="status">
                {prior && (
                  <p className={'status ' + (prior.decision === 'approved' ? 'yes' : 'adjust')}>
                    <FileCheck2 />
                    {prior.decision === 'approved' ? 'Aprovado' : 'Ajuste pedido'} por {prior.by} ·{' '}
                    {prior.date}
                  </p>
                )}
                {note !== (prior?.note ?? '') && (
                  <p className="hint">
                    Observação em rascunho. Registre uma decisão para incluí-la no arquivo.
                  </p>
                )}
              </div>
              <div className="progress">
                <div className="row">
                  <h3>{label}</h3>
                  <span>
                    {current.length} de {queue.length}
                  </span>
                </div>
                <progress value={current.length} max={queue.length} aria-label={'Pareceres de ' + label} />
                <p>
                  {quantity(progress, 'aprovação', 'aprovações')} ·{' '}
                  {quantity(current.length - progress, 'pedido de ajuste', 'pedidos de ajuste')}
                </p>
              </div>
              <p className="notice">
                <Info />
                Exporte o JSON antes de sair. As decisões ficam neste navegador até a entrega à equipe.
              </p>
            </section>
          </main>
        ) : (
          <main className="empty">
            <Search />
            <h1>Nenhum exercício encontrado</h1>
            <button
              onClick={() => {
                setSearch('')
                setScope('all')
                select(0)
              }}
            >
              Limpar filtros
            </button>
          </main>
        )}
      </div>
    </>
  )
}
createRoot(document.getElementById('root')!).render(<App />)
