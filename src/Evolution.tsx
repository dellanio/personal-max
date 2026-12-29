import { describeStep } from './techniques'
import { Prescribed } from './common'
import { useMemo, useState } from 'react'
import {
  ArrowLeft,
  ArrowRight,
  Check,
  ChevronRight,
  TrendingUp,
  Trophy,
  CalendarDays,
  Dumbbell,
} from 'lucide-react'
import { type RecordLog, formatDate, today } from './model'
import {
  bestOf,
  changeLabel,
  exerciseHistory,
  kg,
  monday,
  shift,
  weeksOf,
  type Series,
  type Session,
} from './evolution'
import './evolution.css'

const short = (date: string) => formatDate(date).slice(0, 5)
const weekdays = ['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb', 'Dom']
function Week({
  logs,
  goal,
  changeGoal,
  personal,
}: {
  logs: RecordLog[]
  goal?: number
  changeGoal?: (n: number) => void
  personal: boolean
}) {
  const [offset, setOffset] = useState(0)
  const now = today()
  const first = shift(monday(now), offset * 7)
  const days = weekdays.map((name, i) => {
    const date = shift(first, i)
    return { name, date, active: date <= now && logs.some((l) => !l.interrupted && l.date === date) }
  })
  const n = days.filter((d) => d.active).length
  return (
    <section className="evoCard evoWeek">
      <div className="evoHeading">
        <h3>
          <CalendarDays /> Frequência
        </h3>
        <div className="weekMover">
          <button aria-label="Semana anterior" onClick={() => setOffset(offset - 1)}>
            <ArrowLeft />
          </button>
          <strong>
            {short(first)} – {short(days[6].date)}
          </strong>
          <button disabled={!offset} aria-label="Próxima semana" onClick={() => setOffset(offset + 1)}>
            <ArrowRight />
          </button>
        </div>
      </div>
      <div className="weekDays">
        {days.map((d) => (
          <div
            key={d.date}
            className={d.active ? 'attended' : d.date === now ? 'currentDay' : ''}
            aria-label={formatDate(d.date) + (d.active ? ' com treino' : '')}
          >
            <small>{d.name}</small>
            <b>{d.active ? <Check /> : d.date.slice(8)}</b>
          </div>
        ))}
      </div>
      <div className="evoHeading">
        <strong>
          {n} {n === 1 ? 'dia ativo' : 'dias ativos'}
          {goal && n >= goal ? ' · Meta atingida' : ''}
        </strong>
        {changeGoal ? (
          <label>
            Meta{' '}
            <select
              aria-label="Meta semanal"
              value={goal || 0}
              onChange={(e) => changeGoal(+e.target.value)}
            >
              {personal && <option value="0">Sem meta</option>}
              {weekdays.map((_, i) => (
                <option key={i} value={i + 1}>
                  {i + 1} {i ? 'dias' : 'dia'}
                </option>
              ))}
            </select>
          </label>
        ) : (
          <strong>{goal ? 'Meta de ' + goal + (goal === 1 ? ' dia' : ' dias') : 'Sem meta semanal'}</strong>
        )}
      </div>
      <small>
        {!changeGoal
          ? 'Meta geral definida pelo personal.'
          : personal
            ? 'Meta do aluno para todas as fichas.'
            : 'Meta desta ficha neste aparelho.'}{' '}
        Cada dia conta uma vez.
      </small>
    </section>
  )
}

type Metric = 'load' | 'volume' | 'days'
const labels = { load: 'Carga', volume: 'Volume', days: 'Frequência' }
function Trend({ series, logs }: { series?: Series; logs: RecordLog[] }) {
  const [metric, pick] = useState<Metric>('load')
  const key = series ? metric : 'days'
  const values =
    key === 'days'
      ? weeksOf(logs).map((w) => ({ date: w.date, n: w.days.size }))
      : (series?.points || [])
          .filter((p) => !p.interrupted)
          .slice(0, 8)
          .reverse()
          .map((p) => ({ date: p.date, n: key === 'load' ? p.load || null : p.volume }))
  const unit = key === 'load' ? 'kg' : key === 'volume' ? 'kg·rep' : 'dias'
  const max = Math.max(1, ...values.map((v) => v.n || 0))
  const last = values.at(-1)?.n
  const prev = values.at(-2)?.n
  const x = (i: number) => (values.length === 1 ? 150 : 17 + (266 * i) / (values.length - 1))
  const y = (n: number) => 94 - (72 * n) / max
  return (
    <section className="evoCard evoTrend">
      <div className="evoTabs" role="group" aria-label="Indicador">
        {(['load', 'volume', 'days'] as const).map((m) => (
          <button
            key={m}
            disabled={!series && m !== 'days'}
            aria-pressed={m === key}
            onClick={() => pick(m)}
          >
            {labels[m]}
          </button>
        ))}
      </div>
      <div className="evoHeading">
        <strong className="evoValue">
          {last == null ? '—' : kg(last)} <small>{unit}</small>
        </strong>
        <small>{last == null ? 'Sem registro' : changeLabel(last, prev ?? undefined, unit)}</small>
      </div>
      {values.some((v) => v.n !== null) ? (
        <svg
          className="evoPlot"
          viewBox="0 0 300 119"
          role="img"
          aria-label={
            labels[key] + ' · ' + values.map((v) => short(v.date) + ' ' + (v.n ?? 'sem dados')).join(', ')
          }
        >
          {[22, 58, 94].map((t) => (
            <line
              key={t}
              x1="4"
              x2="296"
              y1={t}
              y2={t}
              stroke="var(--stroke)"
              strokeDasharray={t === 94 ? '' : '3 3'}
            />
          ))}
          {values.map(({ date, n }, i) => {
            const previous = values[i - 1]?.n
            return (
              <g key={i}>
                {n !== null &&
                  (key === 'days' ? (
                    <rect x={x(i) - 9} y={y(n)} width="18" height={94 - y(n)} rx="3" fill="var(--accent)" />
                  ) : (
                    <>
                      {previous != null && (
                        <line
                          x1={x(i - 1)}
                          x2={x(i)}
                          y1={y(previous)}
                          y2={y(n)}
                          stroke="var(--accent)"
                          strokeWidth="2.4"
                        />
                      )}
                      <circle
                        cx={x(i)}
                        cy={y(n)}
                        r="3.6"
                        fill="var(--white)"
                        stroke="var(--accent)"
                        strokeWidth="2"
                      />
                    </>
                  ))}
                <text y={n === null ? 82 : y(n) - 9} x={x(i)}>
                  {n === null ? '—' : kg(n)}
                </text>
                <text y={110} x={x(i)} className="evoDate">
                  {short(date)}
                </text>
              </g>
            )
          })}
        </svg>
      ) : (
        <p className="evoBlank">
          Registre {key === 'load' ? 'a carga' : 'carga e repetições feitas'} nas séries para ver a curva.
        </p>
      )}
      <small>
        {key === 'days'
          ? 'Dias ativos por semana, incluindo registros retroativos. Última semana em curso.'
          : key === 'volume'
            ? 'Soma de kg × repetições feitas. Séries sem esses dois valores ficam fora.'
            : 'Maior carga por sessão. Comparação com o treino anterior deste exercício.'}
      </small>
    </section>
  )
}
function SessionRow({ point: p, trainer }: { point: Session; trainer: boolean }) {
  return (
    <details className="evoSession">
      <summary>
        <span>
          <b>{formatDate(p.date)}</b>
          <small>
            {p.title} ·{' '}
            {p.partial
              ? 'Registro parcial · ficha suspensa'
              : p.interrupted
                ? 'Sessão interrompida'
                : p.advanced
                  ? p.sets.length + (p.sets.length === 1 ? ' etapa' : ' etapas')
                  : p.sets.length + (p.sets.length === 1 ? ' série' : ' séries')}
          </small>
        </span>
        <span>
          <b>{p.interrupted ? 'Interrompido' : p.load ? kg(p.load) + ' kg' : 'Sem carga'}</b>
          <small>{p.volume !== null ? kg(p.volume) + ' kg·rep' : 'Sem volume'}</small>
        </span>
        <ChevronRight size={16} />
      </summary>
      {p.sets.map((s, i) => (
        <div key={i} className="evoSet">
          <b>{describeStep(s)}</b> ·{' '}
          {s.actualReps === undefined ? 'Meta ' + s.reps : s.actualReps + ' rep.'} ·{' '}
          {s.load ? s.load + ' kg' : 'Sem carga'}
          {s.set === 1 && <Prescribed log={p} row={s.row} />}
          {trainer && s.feedback && (
            <div>
              {[
                s.feedback.rpe ? 'RPE ' + s.feedback.rpe : '',
                s.feedback.difficulty,
                s.feedback.discomfort ? 'Desconforto' : '',
              ]
                .filter(Boolean)
                .join(' · ')}
            </div>
          )}
        </div>
      ))}
    </details>
  )
}
type Props = {
  logs: RecordLog[]
  goal?: number
  changeGoal?: (n: number) => void
  initial?: string
  personal?: boolean
  insights?: (s: Series) => React.ReactNode
}
export function Evolution({ logs, goal, changeGoal, personal = false, initial, insights }: Props) {
  const series = useMemo(() => exerciseHistory(logs), [logs])
  const [exercise, select] = useState(initial || '')
  const chosen = series.find((s) => s.id === exercise) || series[0]
  const points = chosen?.points || []
  const best = bestOf(points)
  const previous = bestOf(points.filter((p) => !p.interrupted).slice(1))
  return (
    <div className="evolution">
      <Week logs={logs} goal={goal} changeGoal={changeGoal} personal={personal} />
      {chosen && (
        <label className="evoPick">
          Exercício
          <select
            aria-label="Exercício da evolução"
            value={chosen.id}
            onChange={(e) => select(e.target.value)}
          >
            {series.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>
        </label>
      )}
      <div className="evoStats">
        <div>
          <Trophy />
          <span>Recorde de carga</span>
          <strong>{best.load ? kg(best.load) + ' kg' : '—'}</strong>
        </div>
        <div>
          <TrendingUp />
          <span>Maior volume</span>
          <strong>{best.volume ? kg(best.volume) + ' kg·rep' : '—'}</strong>
        </div>
      </div>
      {points.filter((p) => !p.interrupted).length > 1 &&
        (best.load > previous.load || best.volume > previous.volume) && (
          <p className="recordWin">
            <Trophy size={16} /> Novo recorde de {best.load > previous.load ? 'carga' : 'volume'} no último
            treino
          </p>
        )}
      <Trend series={chosen} logs={logs} />
      {chosen && insights?.(chosen)}
      <section className="evoCard evoSessions">
        <h3>
          <Dumbbell /> Histórico por exercício
        </h3>
        {points.map((p) => (
          <SessionRow key={p.id + '-' + p.date} point={p} trainer={personal} />
        ))}
        {!chosen && (
          <p className="evoBlank">
            Após o primeiro treino concluído série a série, você poderá comparar as cargas aqui.
          </p>
        )}
        <small>Treinos retroativos contam apenas na frequência.</small>
      </section>
    </div>
  )
}
