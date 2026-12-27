import { useState, useEffect, useRef, type FormEvent } from 'react'
import {
  Pencil,
  Trash2,
  Plus,
  FileDown,
  LockKeyhole,
  ClipboardList,
  Camera,
  Check,
  ArrowLeft,
  TrendingUp,
} from 'lucide-react'
import { Avatar, api, Modal, errorMessage } from './common'
import { type Sheet, formatDate, today } from './model'
import ProgressPhotos from './ProgressPhotos'
import { FoldFields, initialFolds, protocolOf, FoldSummary } from './Folds'
import { estimate } from './skinfolds'
import { assessmentPdf } from './pdf'
import {
  measures,
  metrics,
  measureKeys,
  metricKeys,
  historyFields,
  calculate,
  comparison,
  display,
  type Measure,
  type Metric,
  type Values,
  type Assessment,
} from './assessment'

type Props = {
  sheet: Sheet
  studentId: string
  workspace: string
  flush: () => Promise<number>
  close: () => void
  demo: boolean
}
type Input = Omit<Assessment, 'id' | 'revision' | 'photos'>
const notes = Object.keys(historyFields) as (keyof typeof historyFields)[]

function MeasureForm({
  initial,
  save,
  cancel,
  busy,
  error,
}: {
  initial?: Assessment
  save: (data: Input) => void
  cancel: () => void
  busy: boolean
  error: string
}) {
  const [folds, setFolds] = useState(() => initialFolds(initial?.protocol))
  const protocol = protocolOf(folds)
  const result = protocol && estimate(protocol)
  const [fields, setFields] = useState<Partial<Record<Measure, string>>>(() =>
    Object.fromEntries(
      Object.entries(initial?.protocol ? { ...initial.values, fat: undefined } : initial?.values || {}).map(
        ([key, v]) => [key, v === undefined ? '' : String(v).replace('.', ',')],
      ),
    ),
  )
  const values: Values = {},
    invalid: Measure[] = []
  for (const key of measureKeys) {
    if (key === 'fat' && folds.count) {
      if (result) values.fat = result.fat
      continue
    }
    const str = fields[key]?.trim()
    if (!str) continue
    const n = Number(str.replace(',', '.'))
    if (!/^\d{1,3}([.,]\d)?$/.test(str) || n < measures[key][2] || n > measures[key][3]) invalid.push(key)
    else values[key] = n
  }
  const calculated = calculate(values)
  const canSave = (!folds.count || !!result) && !invalid.length && Object.keys(values).length > 0
  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const data = new FormData(e.currentTarget),
      get = (key: string) => String(data.get(key) || '').trim()
    if (canSave)
      save({
        values,
        date: get('date'),
        protocol,
        method: result?.method || (values.fat ? get('method') : ''),
        routine: get('routine'),
        limits: get('limits'),
        notes: get('notes'),
      })
  }
  const field = (key: Measure) => {
    const [title, unit, min, max] = measures[key]
    return (
      <label className="formLabel" key={key}>
        {title} ({unit})
        <input
          value={fields[key] || ''}
          name={key}
          aria-invalid={invalid.includes(key)}
          placeholder="—"
          inputMode="decimal"
          maxLength={6}
          onChange={(e) => setFields({ ...fields, [key]: e.target.value })}
        />
        {invalid.includes(key) && (
          <small className="danger">
            De {min} a {max}, até 1 decimal
          </small>
        )}
      </label>
    )
  }
  return (
    <form onSubmit={submit} className="stack" autoComplete="off">
      <div className="between wrapTools">
        <h3>{initial ? 'Editar avaliação' : 'Nova avaliação'}</h3>
        <input
          type="date"
          name="date"
          aria-label="Data da avaliação"
          defaultValue={initial?.date || today()}
          required
          min="1900-01-01"
          max={today()}
        />
      </div>
      <FoldFields form={folds} set={setFolds} field={field} />
      <label className="formLabel" style={{ display: fields.fat && !folds.count ? '' : 'none' }}>
        Método da medida de gordura
        <input
          name="method"
          defaultValue={initial?.protocol ? '' : initial?.method}
          maxLength={80}
          placeholder="Ex. Bioimpedância"
        />
      </label>
      <div className="metricStrip">
        {(['bmi', 'fatKg', 'lean', 'ratio'] as const).map((k) => (
          <div key={k}>
            <small>{metrics[k][0]}</small>
            <strong>{display(calculated[k], k)}</strong>
          </div>
        ))}
      </div>
      <h3>Circunferências</h3>
      <div className="measureGrid">{measureKeys.slice(3).map(field)}</div>
      <div className="between wrapTools">
        <h3>Anamnese</h3>
        <small className="inline">
          <LockKeyhole size={13} />
          Fora do PDF e do link do aluno
        </small>
      </div>
      {notes.map((key) => (
        <label key={key} className="formLabel">
          {historyFields[key]}
          <textarea defaultValue={initial?.[key]} rows={2} name={key} maxLength={1200} />
        </label>
      ))}
      <div className="reviewFooter">
        {error && (
          <p className="danger" role="alert">
            {error}
          </p>
        )}
        {!canSave && (
          <small>
            {folds.count && !result
              ? 'Confira o protocolo e preencha todas as dobras.'
              : invalid.length
                ? 'Corrija os campos destacados.'
                : 'Preencha pelo menos uma medida.'}
          </small>
        )}
        <div className="actions">
          <button type="button" className="btn" onClick={cancel} disabled={busy}>
            Cancelar
          </button>
          <button className="primary" disabled={!canSave || busy}>
            <Check />
            Salvar avaliação
          </button>
        </div>
      </div>
    </form>
  )
}

function Trend({ list }: { list: Assessment[] }) {
  const [choice, select] = useState<Metric>('weight')
  const data = list.map((a) => ({ date: formatDate(a.date), values: calculate(a.values) })).reverse()
  const keys = metricKeys.filter((k) => data.filter((v) => v.values[k] !== undefined).length >= 2)
  if (!keys.length) return null
  const key = keys.includes(choice) ? choice : keys[0]
  const points = data
    .filter((v) => v.values[key] !== undefined)
    .map((x) => ({ date: x.date, n: x.values[key]! }))
    .slice(-10)
  const max = Math.max(...points.map((x) => x.n)),
    min = Math.min(...points.map((x) => x.n))
  const series = points.map((p, i) => ({
    ...p,
    x: 58 + (i * 454) / (points.length - 1),
    y: max === min ? 58 : 85 - (51 * (p.n - min)) / (max - min),
  }))
  return (
    <section className="trend">
      <div className="between">
        <h3 className="inline">
          <TrendingUp size={18} />
          Evolução
        </h3>
        <select
          aria-label="Indicador de evolução"
          value={key}
          onChange={(e) => select(e.target.value as Metric)}
        >
          {keys.map((k) => (
            <option key={k} value={k}>
              {metrics[k][0]}
            </option>
          ))}
        </select>
      </div>
      <svg viewBox="0 0 570 117" role="img" aria-label={metrics[key][0] + ' por avaliação'}>
        <defs>
          <linearGradient id="trendFill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#ff6428" stopOpacity=".2" />
            <stop offset="100%" stopColor="#ff6428" stopOpacity=".01" />
          </linearGradient>
        </defs>
        {[34, 60, 86].map((y) => (
          <line
            x1="58"
            x2="512"
            y1={y}
            y2={y}
            key={y}
            stroke="#e1e4e9"
            strokeWidth="1"
            strokeDasharray="3 4"
          />
        ))}
        <polygon
          points={'58,94 ' + series.map((p) => p.x + ',' + p.y).join(' ') + ' 512,94'}
          fill="url(#trendFill)"
        />
        <polyline
          points={series.map((p) => p.x + ',' + p.y).join(' ')}
          stroke="var(--accent)"
          strokeWidth="2.5"
          strokeLinejoin="round"
          fill="none"
        />
        {series.map((p, i) => (
          <g key={i}>
            <circle cx={p.x} cy={p.y} r="4" strokeWidth="2" stroke="var(--accent)" fill="white">
              <title>
                {p.date} · {display(p.n, key)}
              </title>
            </circle>
            {(i === 0 || i === series.length - 1 || series.length <= 5) && (
              <>
                <text x={p.x} y="111" fontSize={11} textAnchor="middle" fill="var(--sub)">
                  {p.date}
                </text>
                <text x={p.x} y={p.y - 12} fontWeight={650} fontSize={12} textAnchor="middle">
                  {display(p.n, key)}
                </text>
              </>
            )}
          </g>
        ))}
      </svg>
    </section>
  )
}

export default function Assessments({ sheet, workspace, studentId, close, flush, demo }: Props) {
  const [records, setRecords] = useState<Assessment[]>(),
    [selected, select] = useState('')
  const [view, show] = useState<'read' | 'add' | 'edit' | 'remove' | 'photos'>('read'),
    [busy, setBusy] = useState(false),
    [error, fail] = useState('')
  const root = useRef<HTMLDivElement>(null)
  const path = 'assessments/' + workspace + '/' + studentId
  const list = records || [],
    index = Math.max(
      0,
      list.findIndex((r) => r.id === selected),
    ),
    current = list[index],
    previous = list[index + 1]
  function go(next: typeof view) {
    show(next)
    fail('')
    root.current?.closest('dialog')?.scrollTo(0, 0)
  }
  useEffect(() => {
    let active = true
    flush()
      .then(() => api<Assessment[]>(path))
      .then((data) => {
        if (active) setRecords(data)
      })
      .catch((e) => {
        if (active) fail(errorMessage(e))
      })
    return () => {
      active = false
    }
  }, [path])
  async function task(action: () => Promise<void>) {
    setBusy(true)
    fail('')
    try {
      await action()
    } catch (e) {
      fail(errorMessage(e))
    } finally {
      setBusy(false)
    }
  }
  function save(data: Input) {
    task(async () => {
      const entry =
        view === 'edit'
          ? await api<Assessment>(path + '/' + current.id, { ...data, revision: current.revision }, 'PUT')
          : await api<Assessment>(path, data)
      if (view === 'edit') entry.photos = current.photos
      const all = view === 'edit' ? list.map((r) => (r.id === entry.id ? entry : r)) : [entry, ...list]
      setRecords(all.sort((a, b) => b.date.localeCompare(a.date)))
      select(entry.id)
      go('read')
    })
  }
  function remove() {
    task(async () => {
      await api(path + '/' + current.id, { revision: current.revision }, 'DELETE')
      setRecords(list.filter((r) => r.id !== current.id))
      select('')
      go('read')
    })
  }
  const exit = () => {
    if (!busy) close()
  }
  return (
    <Modal title="Avaliação física" cls="toolsDialog assessment" close={exit}>
      <div className="stack" ref={root}>
        <div className="between wrapTools">
          <div className="inline">
            <Avatar person={sheet.student} />
            <div>
              <b>{sheet.student.name}</b>
              <small className="privateLabel">
                <LockKeyhole size={12} />
                Privado do personal
              </small>
            </div>
          </div>
          {view === 'read' && current && (
            <button className="primary" disabled={busy} onClick={() => go('add')}>
              <Plus />
              Nova avaliação
            </button>
          )}
        </div>
        {view === 'edit' || view === 'add' ? (
          <>
            <p className="notice">
              {demo ? 'Demonstração · Use dados fictícios. ' : ''}Registre somente dados autorizados. As
              avaliações ficam fora da ficha pública e do assistente de IA.
            </p>
            <MeasureForm
              initial={view === 'edit' ? current : undefined}
              busy={busy}
              save={save}
              cancel={() => go('read')}
              error={error}
            />
          </>
        ) : (
          <>
            {error && (
              <p className="notice danger" role="alert">
                {error}
              </p>
            )}
            {!records ? (
              !error && <p>Carregando avaliações…</p>
            ) : !current ? (
              <div className="noMeasures">
                <ClipboardList size={39} />
                <h3>Primeira avaliação</h3>
                <p>
                  Registre a anamnese e as medidas de {sheet.student.name}. Depois de salvar, adicione fotos
                  de evolução. A partir da segunda avaliação, compare os resultados ao longo do tempo.
                </p>
                <button className="primary" onClick={() => go('add')}>
                  <Plus />
                  Nova avaliação
                </button>
              </div>
            ) : view === 'photos' ? (
              <ProgressPhotos
                list={list}
                index={index}
                path={path}
                busy={busy}
                back={() => go('read')}
                task={task}
                change={(photos) =>
                  setRecords(list.map((a) => (a.id === current.id ? { ...a, photos } : a)))
                }
              />
            ) : view === 'remove' ? (
              <>
                <p>
                  Excluir a avaliação de {formatDate(current.date)} com a anamnese e as fotos desta data? A
                  exclusão é permanente.
                </p>
                <div className="actions">
                  <button className="btn" onClick={() => go('read')} disabled={busy}>
                    <ArrowLeft />
                    Voltar
                  </button>
                  <button className="primary destructive" disabled={busy} onClick={remove}>
                    Excluir avaliação
                  </button>
                </div>
              </>
            ) : (
              <>
                <div className="between wrapTools assessmentActions">
                  <select
                    value={current.id}
                    aria-label="Histórico de avaliações"
                    onChange={(e) => select(e.target.value)}
                  >
                    {list.map((a, i) => (
                      <option key={a.id} value={a.id}>
                        {formatDate(a.date)} · Nº {list.length - i}
                      </option>
                    ))}
                  </select>
                  <div className="inline">
                    <button
                      className="btn"
                      disabled={busy}
                      onClick={() => task(() => assessmentPdf(sheet, current, previous))}
                    >
                      <FileDown />
                      Baixar PDF
                    </button>
                    <button className="btn" disabled={busy} onClick={() => go('edit')}>
                      <Pencil />
                      Editar
                    </button>
                    <button
                      className="icon danger"
                      aria-label="Excluir avaliação"
                      onClick={() => go('remove')}
                      disabled={busy}
                    >
                      <Trash2 />
                    </button>
                  </div>
                </div>
                <button className="photosEntry" onClick={() => go('photos')} disabled={busy}>
                  <Camera size={18} />
                  Fotos de evolução
                  <small>{Object.keys(current.photos || {}).length}/3</small>
                  <span>Ver e comparar</span>
                </button>
                <Trend list={list.slice(index)} />
                {current.values.fat && previous?.values.fat && current.method !== previous.method && (
                  <small className="notice">
                    Os métodos de avaliação da gordura corporal diferem entre as datas. Compare com cautela.
                  </small>
                )}
                <table className="measureCompare">
                  <thead>
                    <tr>
                      <th>Medida</th>
                      <th>{formatDate(current.date)}</th>
                      {previous && (
                        <>
                          <th>{formatDate(previous.date)}</th>
                          <th>Variação</th>
                        </>
                      )}
                    </tr>
                  </thead>
                  <tbody>
                    {comparison(current, previous).map((r) => (
                      <tr key={r.key}>
                        <td>{r.label}</td>
                        <td>{r.current}</td>
                        {previous && (
                          <>
                            <td>{r.previous}</td>
                            <td>{r.delta}</td>
                          </>
                        )}
                      </tr>
                    ))}
                  </tbody>
                </table>
                {current.protocol && <FoldSummary protocol={current.protocol} />}
                {current.method && (
                  <small>Método de avaliação da gordura corporal · {current.method}</small>
                )}
                <small>
                  O PDF contém as medidas e os indicadores calculados. Os valores não determinam um
                  diagnóstico.
                </small>
                {notes.some((k) => current[k]) && (
                  <div className="notice privateNotes">
                    <b className="inline">
                      <LockKeyhole size={14} />
                      Anamnese privada · Fora do PDF
                    </b>
                    {notes.map(
                      (k) =>
                        current[k] && (
                          <p key={k}>
                            <b>{historyFields[k]}</b>
                            <br />
                            {current[k]}
                          </p>
                        ),
                    )}
                  </div>
                )}
              </>
            )}
          </>
        )}
      </div>
    </Modal>
  )
}
