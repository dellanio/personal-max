import { useMemo, useState } from 'react'
import { AlertCircle, ArrowRight, Sparkles, Users, CalendarCheck, Activity } from 'lucide-react'
import { Evolution } from './Evolution'
import { exerciseHistory, kg, missedGoal, signals, activeDays, shift } from './evolution'
import { catalog } from './catalog'
import { progression } from './progression'
import { Avatar } from './common'
import { type RecordLog, type Student, type Home, today } from './model'
import type { ManageProps } from './ManageShared'

function analyze(student: Student, logs: RecordLog[]) {
  const alerts: { name: string; id?: string }[] = []
  if (missedGoal(logs, student.weeklyGoal)) alerts.push({ name: 'Abaixo da meta na semana passada' })
  for (const series of exerciseHistory(logs)) {
    const status = signals(series.points)
    if (status.discomfort) alerts.push({ id: series.id, name: 'Desconforto · ' + series.name })
    if (status.difficult) alerts.push({ id: series.id, name: 'Dificuldade recorrente · ' + series.name })
    if (status.plateau)
      alerts.push({ id: series.id, name: 'Carga e volume estáveis há 4 sessões · ' + series.name })
  }
  return { student, logs, alerts }
}
type Props = ManageProps & {
  incompatible: Home['incompatible']
  logs: RecordLog[]
  initial?: string
  choose: (s: Student) => void
  busy: boolean
}
export function CoachEvolution({ data, logs, save, initial, choose, busy, incompatible }: Props) {
  const [id, pick] = useState(initial || '')
  const [focus, setFocus] = useState('')
  const [revision, reset] = useState(0)
  const [attention, filter] = useState(false)
  const summaries = useMemo(() => {
    const grouped = new Map<string, RecordLog[]>()
    for (const log of logs) {
      if (!grouped.has(log.student)) grouped.set(log.student, [])
      grouped.get(log.student)!.push(log)
    }
    return data.students.map((s) => analyze(s, grouped.get(s.id) || []))
  }, [data.students, logs])
  const alerts = summaries.filter((s) => s.alerts.length)
  const list = attention && alerts.length ? alerts : summaries
  const active = list.find((item) => item.student.id === id) || list[0]
  if (!active) return <p className="card empty">Cadastre um aluno para acompanhar a evolução.</p>
  const student = active.student
  const day = today()
  const activeCount = summaries.filter((s) => activeDays(s.logs, shift(day, -6), day).size).length
  const prompt = (sid: string) => {
    pick(sid)
    setFocus('')
  }
  return (
    <div className="coachEvo">
      <div className="between intro">
        <div>
          <h2>Evolução dos alunos</h2>
          <p>Cargas, frequência e relatos das séries concluídas.</p>
        </div>
        <button className="btn" onClick={() => choose(student)}>
          Abrir ficha <ArrowRight size={16} />
        </button>
      </div>
      <div className="evoOverview">
        <button aria-pressed={!attention} onClick={() => filter(false)}>
          <Users />
          <strong>{summaries.length}</strong>Alunos
        </button>
        <div>
          <CalendarCheck />
          <strong>{activeCount}</strong>Ativos em 7 dias
        </div>
        <button
          aria-pressed={attention}
          disabled={!alerts.length}
          onClick={() => {
            filter(!attention)
            setFocus('')
          }}
        >
          <AlertCircle />
          <strong>{alerts.length}</strong>Para revisar
        </button>
      </div>
      <div className="evoStudent">
        <Avatar person={student} size={44} />
        <label>
          {attention && alerts.length ? 'Alunos para revisar' : 'Aluno'}
          <select
            aria-label="Aluno da evolução"
            value={student.id}
            onChange={(e) => prompt(e.target.value)}
          >
            {list.map(({ student: s, alerts: a }) => (
              <option key={s.id} value={s.id}>
                {s.name}
                {a.length ? ' · ' + a.length + (a.length === 1 ? ' alerta' : ' alertas') : ''}
              </option>
            ))}
          </select>
        </label>
        <span>
          {student.goal} · {student.level}
        </span>
      </div>
      {active.alerts.length > 0 && (
        <div className="reviewFlags">
          {active.alerts.map((a) =>
            a.id ? (
              <button
                key={a.name}
                onClick={() => {
                  setFocus(a.id!)
                  reset((n) => n + 1)
                }}
              >
                <AlertCircle />
                {a.name}
                <ArrowRight />
              </button>
            ) : (
              <span key={a.name}>
                <AlertCircle />
                {a.name}
              </span>
            ),
          )}
        </div>
      )}
      <Evolution
        key={student.id + ':' + focus + ':' + revision}
        initial={focus}
        personal
        logs={active.logs}
        goal={student.weeklyGoal}
        changeGoal={(weeklyGoal) => {
          if (!busy)
            void save(
              {
                ...data,
                students: data.students.map((s) =>
                  s.id === student.id ? { ...s, weeklyGoal: weeklyGoal || undefined } : s,
                ),
              },
              'Meta atualizada',
            ).catch(() => {})
        }}
        insights={(series) => {
          const exercise = catalog.find((e) => e.id === series.id)
          const blocked = incompatible?.some((x) => x.student === student.id && x.ids.includes(series.id))
          const suggestion = blocked
            ? { reason: 'Exercício incompatível. Revise a ficha com o aluno.' }
            : exercise?.kind === 'Força' && exercise.equipment !== 'Peso corporal'
              ? progression(series.points)
              : {
                  reason:
                    'A estimativa de carga está disponível para exercícios de força com equipamento da biblioteca.',
                }
          const p = series.points[0]
          return (
            <div className="evoCard evoAdvice">
              <h3>
                <Sparkles /> Progressão com IA
              </h3>
              {suggestion.load !== undefined ? (
                <>
                  <strong className="evoValue">
                    {kg(p.load)} → {kg(suggestion.load)} kg
                  </strong>
                  <p>
                    RPE estimado de {kg(suggestion.estimate)} em 10, com base nas quatro sessões mais
                    próximas.
                  </p>
                </>
              ) : (
                <b>Revisar antes de aumentar</b>
              )}
              <p>{suggestion.reason}</p>
              <small>
                Estimativa local para revisão do personal. Nenhuma carga é alterada automaticamente.
              </small>
              <details>
                <summary>Como funciona</summary>
                <p>
                  O modelo compara carga, número de séries e repetições dos últimos 56 dias. Considera o
                  maior RPE informado em cada sessão. O aumento sugerido é limitado a 2,5% e depende de
                  registros completos. Uma estimativa não garante segurança.
                </p>
              </details>
            </div>
          )
        }}
      />
      <p className="evoNote">
        <Activity size={16} /> Para revisar considera a meta da última semana completa, desconforto nas três
        sessões recentes, esforço alto ou dificuldade em duas delas e carga e volume constantes em quatro
        dias. Confira o contexto de cada treino.
      </p>
    </div>
  )
}
