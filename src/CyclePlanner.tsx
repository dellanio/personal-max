import { useEffect, useMemo, useState } from 'react'
import { ArrowRight, CalendarDays, Check, ListChecks } from 'lucide-react'
import { Modal, Avatar, errorMessage } from './common'
import { label, type Student, type RecordLog, type Exercise, type Week, type CycleStamp } from './model'
import { conflicts } from './restrictions'
import { kg, loadOf } from './evolution'
import { createWeeks, cycleRows, planCycle, increments, recoveries } from './periodization'
import './cycle.css'

const percent = (n: number) => (n > 0 ? '+' : '') + kg(n / 100) + '%'
const weight = (value: string) => (value ? kg(loadOf(value)) + ' kg' : '—')

export function CycleStampLabel({ cycle }: { cycle: CycleStamp }) {
  return (
    <div className="cycleStamp">
      <CalendarDays size={16} />
      <strong>{cycle.name}</strong>
      <span>
        {cycle.position} de {cycle.total} · {cycle.changeBps < 0 ? 'Recuperação' : 'Planejado'}{' '}
        {percent(cycle.changeBps)}
      </span>
    </div>
  )
}

type Props = {
  student: Student
  base: Week
  blocked: ReadonlySet<string>
  library: Exercise[]
  logs: RecordLog[]
  close: () => void
  refresh: () => Promise<void>
  apply: (weeks: Week[]) => string | undefined
}

export function CyclePlanner(props: Props) {
  const [message, setMessage] = useState('Conferindo os relatos do aluno…')
  // Reports can arrive while the editor is open. Always recheck before offering increases.
  useEffect(() => {
    props.refresh().then(
      () => setMessage(''),
      (e) => setMessage('Não foi possível atualizar os relatos. ' + errorMessage(e)),
    )
  }, [])
  if (message)
    return (
      <Modal title="Planejar ciclo" close={props.close}>
        <p role="status">{message}</p>
      </Modal>
    )
  if (props.base.blocks.some((b) => conflicts(b, props.blocked).length))
    return (
      <Modal title="Planejar ciclo" close={props.close}>
        <p role="alert" className="notice danger">
          Revise os exercícios e as alternativas incompatíveis na semana de origem antes de planejar um
          ciclo.
        </p>
      </Modal>
    )
  return <CycleForm {...props} />
}

function CycleForm({ student, base, library, logs, close, apply }: Props) {
  const [name, rename] = useState('Ciclo de treino')
  const [total, setTotal] = useState(4)
  const [stepBps, setStep] = useState(0)
  const [recoveryBps, setRecovery] = useState(0)
  const [blockIndex, showBlock] = useState(0)
  const [focus, showWeek] = useState(0)
  const [issue, report] = useState('')
  const rows = useMemo(() => cycleRows(base, logs), [base, logs])
  const [selected, select] = useState(() => new Set(rows.filter((x) => !x.reason).map((x) => x.key)))
  const names = useMemo(() => new Map(library.map((e) => [e.id, e.name])), [library])
  const plan = planCycle(base, rows, { name, total, stepBps, recoveryBps }, selected)
  const error = 'error' in plan ? plan.error : issue
  const preview = 'weeks' in plan ? plan.weeks : undefined
  const shown = rows.filter((x) => x.blockIndex === blockIndex)
  const available = shown.filter((x) => !x.reason)
  const all = available.every((x) => selected.has(x.key))
  const first = student.weeks.length + 1
  function toggle(keys: string[], on: boolean) {
    const next = new Set(selected)
    for (const key of keys)
      if (on) next.add(key)
      else next.delete(key)
    select(next)
  }
  return (
    <Modal title="Planejar ciclo" close={close} cls="cycleDialog">
      <div className="cycleOrigin">
        <Avatar person={student} size={36} />
        <div>
          <strong>{student.name}</strong>
          <small>
            <span>Base na semana {student.weeks.indexOf(base) + 1}</span> · {base.blocks.length}{' '}
            {base.blocks.length === 1 ? 'treino' : 'treinos'} · {rows.length}{' '}
            {rows.length === 1 ? 'exercício' : 'exercícios'}
          </small>
        </div>
      </div>
      <div className="cycleFields" onChange={() => report('')}>
        <label className="formLabel">
          Nome do ciclo
          <input maxLength={48} value={name} onChange={(e) => rename(e.target.value)} />
        </label>
        <label className="formLabel">
          Novas semanas
          <select
            value={total}
            onChange={(e) => {
              setTotal(+e.target.value)
              showWeek(0)
            }}
          >
            {[2, 3, 4, 5, 6, 7, 8].map((n) => (
              <option key={n}>{n}</option>
            ))}
          </select>
        </label>
        <label className="formLabel">
          Incremento semanal
          <select value={stepBps} onChange={(e) => setStep(+e.target.value)}>
            {increments.map((n) => (
              <option key={n} value={n}>
                {percent(n)}
              </option>
            ))}
          </select>
        </label>
        <label className="formLabel">
          Recuperação final
          <select value={recoveryBps} onChange={(e) => setRecovery(+e.target.value)}>
            {recoveries.map((n) => (
              <option key={n} value={n}>
                {n ? percent(-n) : 'Sem redução'}
              </option>
            ))}
          </select>
        </label>
      </div>
      <div className="cyclePreview">
        <h3>Prévia das cargas</h3>
        <p>
          Os percentuais usam a carga da semana de origem.{' '}
          {recoveryBps > 0
            ? 'A última semana usa a redução escolhida.'
            : 'Ajuste o incremento para planejar uma progressão.'}
        </p>
        {preview && (
          <div className="cycleGrid" role="group" aria-label="Semana da prévia">
            {preview.map(({ changeBps }, i) => {
              const summary = changeBps < 0 ? 'Recuperação' : percent(changeBps)
              return (
                <button
                  key={i}
                  aria-pressed={focus === i}
                  aria-label={'Semana ' + (first + i) + ' · ' + summary}
                  onClick={() => showWeek(i)}
                >
                  <span>Semana {first + i}</span>
                  <strong>{percent(changeBps)}</strong>
                  {changeBps < 0 && <small>Recuperação</small>}
                </button>
              )
            })}
          </div>
        )}
      </div>
      <div className="cycleFilter">
        <select
          aria-label="Treino da prévia"
          value={blockIndex}
          onChange={(e) => showBlock(+e.target.value)}
        >
          {base.blocks.map((b, i) => (
            <option key={b.id} value={i}>
              {label(i)} · {b.title}
            </option>
          ))}
        </select>
        {available.length > 0 && (
          <button
            onClick={() =>
              toggle(
                available.map((x) => x.key),
                !all,
              )
            }
          >
            {all ? 'Desmarcar treino' : 'Selecionar treino'}
          </button>
        )}
      </div>
      {!!shown.length && (
        <div className="cycleTable">
          <div className="cycleRowHead">
            <span>Ajustar exercício</span>
            <span>Origem</span>
            <span>Semana {first + focus}</span>
          </div>
          {shown.map(({ row, key, reason }) => {
            const title = names.get(row.exercise) || 'Exercício'
            const next = preview?.[focus].loads.get(key)
            return (
              <label className="cycleRow" key={key}>
                <span>
                  <input
                    type="checkbox"
                    aria-label={title}
                    disabled={!!reason}
                    checked={selected.has(key) && !reason}
                    onChange={(e) => toggle([key], e.target.checked)}
                  />
                  <span>
                    {title}
                    {reason && <small>{reason} · Mantido</small>}
                  </span>
                </span>
                <span>{weight(row.load)}</span>
                <strong
                  className={'cycleNext' + (next && loadOf(next) !== loadOf(row.load) ? ' changed' : '')}
                >
                  {preview ? weight(next ?? row.load) : '—'}
                </strong>
              </label>
            )
          })}
        </div>
      )}
      <div className="cycleInfo">
        <ListChecks size={17} />
        <span>
          <strong>
            {rows.filter((x) => !x.reason && selected.has(x.key)).length} de {rows.length} exercícios
            selecionados em toda a semana.
          </strong>{' '}
          Revise técnica, relatos de esforço e pesos disponíveis. Só exercícios de força com equipamento e
          sem alertas recentes de desconforto ou dificuldade recebem ajustes.
        </span>
      </div>
      <div className="cycleFooter">
        {error && (
          <p role="alert" className="notice danger">
            {error}
          </p>
        )}
        <div className="cycleActions">
          <small>
            <Check size={16} /> Somente rascunhos. Os links atuais continuam iguais.
          </small>
          <button className="btn" onClick={close}>
            Cancelar
          </button>
          <button
            className="primary"
            disabled={'error' in plan}
            onClick={() => {
              if ('error' in plan) return
              const message = apply(createWeeks(base, plan))
              if (message) report(message)
            }}
          >
            Criar {total} semanas <ArrowRight size={16} />
          </button>
        </div>
      </div>
    </Modal>
  )
}
