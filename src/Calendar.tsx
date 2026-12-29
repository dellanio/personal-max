import { useState, useEffect, useRef } from 'react'
import {
  Plus,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  RefreshCw,
  Check,
  Clock3,
  CalendarRange,
} from 'lucide-react'
import { type Student, formatDate, today } from './model'
import {
  appointmentTime,
  statuses,
  browserZone,
  dateInZone,
  type Appointment,
  type Schedule,
  type Occurrence,
} from './calendar'
import { shift, monday } from './evolution'
import { api, Modal, errorMessage, HttpError } from './common'
import './calendar.css'

type Props = {
  workspace: string
  trainer: string
  students: Student[]
  initial?: string
  flush: () => Promise<number>
  create: () => void
}
type Edit = { item?: Appointment; cancel?: boolean }
const names = ['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb', 'Dom']
const formatDay = (date: string) =>
  new Date(date + 'T12:00:00Z').toLocaleDateString('pt-BR', {
    timeZone: 'UTC',
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  })
const short = (date: string) => formatDate(date).slice(0, 5)
const zoneName = (zone: string) => zone.replaceAll('_', ' ')
const zones = Array.from(
  new Set([browserZone(), 'America/Sao_Paulo', 'UTC', ...(Intl.supportedValuesOf?.('timeZone') ?? [])]),
)

function LessonForm({
  edit,
  selected,
  students,
  trainer,
  initial,
  schedule,
  submit,
  close,
  busy,
  error,
}: {
  edit: Edit
  selected: string
  students: Pick<Student, 'id' | 'name'>[]
  schedule: Schedule
  submit: (body: object) => void
  busy: boolean
  error: string
  close: () => void
} & Pick<Props, 'trainer' | 'initial'>) {
  const item = edit.item
  const options = item && !zones.includes(item.zone) ? [item.zone, ...zones] : zones
  const [student, pick] = useState(
    item?.student ?? students.find((s) => s.id === initial)?.id ?? students[0]?.id,
  )
  const [member, assign] = useState(item?.member ?? '')
  const [date, setDate] = useState(item?.local.slice(0, 10) ?? selected)
  const [repeat, weekly] = useState(false)
  const [future, series] = useState(false)
  const [affected] = useState(() =>
    item
      ? schedule.events
          .filter((e) => e.series === item.series && e.start >= item.start && active(e))
          .map(({ id, revision }) => ({ id, revision }))
      : [],
  )
  const recurring = affected.length > 1
  const teachers = schedule.teachers.filter((t) => t.students.includes(student))
  const label = edit.cancel ? 'Cancelar aula' : item ? 'Remarcar aula' : 'Nova aula'
  return (
    <Modal
      title={label}
      close={() => {
        if (!busy) close()
      }}
      cls="lessonModal"
    >
      <form
        className="lessonForm"
        onSubmit={(e) => {
          e.preventDefault()
          const f = new FormData(e.currentTarget)
          const scope = future ? { scope: 'future', expected: affected } : { scope: 'one' }
          if (edit.cancel) {
            submit({ action: 'cancel', ...scope, revision: item?.revision })
            return
          }
          submit({
            student,
            member: member || null,
            local: date + 'T' + f.get('time'),
            minutes: Number(f.get('minutes')),
            zone: f.get('zone'),
            ...(repeat ? { until: f.get('until') } : {}),
            ...(item ? { action: 'move', revision: item.revision, ...scope } : {}),
          })
        }}
      >
        {edit.cancel && item ? (
          <p>
            Cancelar a aula de <b>{students.find((s) => s.id === student)?.name}</b> em {formatDate(date)},
            às {item.local.slice(11)}? O horário será liberado e a aula sairá do portal do aluno.
          </p>
        ) : (
          <>
            <label>
              Aluno
              <select
                required
                value={student}
                disabled={!!item}
                onChange={(e) => {
                  pick(e.target.value)
                  assign('')
                }}
              >
                {students.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Professor
              <select value={member} onChange={(e) => assign(e.target.value)}>
                <option value="">{trainer} (titular)</option>
                {teachers.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Data da aula
              <input required type="date" value={date} onChange={(e) => setDate(e.target.value)} />
            </label>
            <div className="lessonPair">
              <label>
                Hora de início
                <input name="time" required type="time" defaultValue={item?.local.slice(11) ?? '09:00'} />
              </label>
              <label>
                Duração (min)
                <input
                  name="minutes"
                  required
                  inputMode="numeric"
                  type="number"
                  min={1}
                  max={1440}
                  defaultValue={item?.minutes ?? 60}
                />
              </label>
            </div>
            <label>
              Fuso da aula
              <select name="zone" defaultValue={item?.zone ?? browserZone()}>
                {options.map((zone) => (
                  <option key={zone} value={zone}>
                    {zoneName(zone)}
                  </option>
                ))}
              </select>
            </label>
            {!item && (
              <label className="lessonOption">
                <input type="checkbox" checked={repeat} onChange={(e) => weekly(e.target.checked)} />
                Repetir semanalmente
              </label>
            )}
            {repeat && (
              <label>
                Última data
                <input name="until" type="date" required min={date} />
                <small>Inclui a última aula que couber até esta data. Até 104 aulas na série.</small>
              </label>
            )}
          </>
        )}
        {recurring && (
          <label className="lessonOption">
            <input type="checkbox" checked={future} onChange={(e) => series(e.target.checked)} />
            Esta aula e as próximas
          </label>
        )}
        {future && <small>A alteração inclui {affected.length} aulas a partir desta data.</small>}
        {item && !edit.cancel && (
          <small>
            Ao remarcar, confirme o novo horário com o aluno. As aulas canceladas não voltam à agenda.
          </small>
        )}
        {error && <p role="alert">{error}</p>}
        <div className="lessonButtons">
          <button className="btn" type="button" disabled={busy} onClick={close}>
            Voltar
          </button>
          <button className="primary" disabled={busy}>
            {edit.cancel ? 'Confirmar cancelamento' : item ? 'Salvar alterações' : 'Agendar aula'}
          </button>
        </div>
      </form>
    </Modal>
  )
}
function active(e: Occurrence) {
  return e.status !== 'cancelled' && e.status !== 'absent' && e.status !== 'attended'
}
export function Calendar({ workspace, students: roster, initial, trainer, flush, create }: Props) {
  const path = 'calendar/' + workspace
  const [schedule, set] = useState<Schedule>()
  const [editing, open] = useState<Edit>()
  const [selected, choose] = useState(today)
  const [busy, block] = useState(false)
  const [error, fail] = useState('')
  const [notice, inform] = useState('')
  const [filter, filterBy] = useState('')
  const [now, update] = useState(Date.now)
  const sync = useRef(flush)
  sync.current = flush
  const query = useRef(0)
  const locked = useRef(false)
  async function load() {
    const own = ++query.current
    try {
      await sync.current()
      const value = await api<Schedule>(path)
      if (
        !Array.isArray(value?.events) ||
        !Array.isArray(value?.teachers) ||
        !Array.isArray(value?.assigned)
      )
        throw Error('A agenda chegou incompleta. Tente novamente.')
      if (own === query.current) {
        set(value)
        update(Date.now())
      }
    } catch (e) {
      if (own === query.current) {
        // Retain the form on network failures, but drop the schedule on access errors.
        const transient = e instanceof HttpError && (e.status === 0 || e.status >= 500)
        if (!transient) {
          set(undefined)
          open(undefined)
        }
        fail(errorMessage(e))
      }
    }
  }
  useEffect(() => {
    load()
    const resume = () => {
      if (!document.hidden && !locked.current) load()
    }
    const timer = setInterval(resume, 60000)
    document.addEventListener('visibilitychange', resume)
    return () => {
      ++query.current
      clearInterval(timer)
      document.removeEventListener('visibilitychange', resume)
    }
  }, [path])
  function close() {
    open(undefined)
    fail('')
  }
  function show(edit: Edit) {
    open(edit)
    fail('')
    inform('')
  }
  async function save(body: object, item?: Appointment) {
    if (locked.current) return
    locked.current = true
    block(true)
    fail('')
    inform('')
    try {
      await sync.current()
      const result = await api<{ events: Appointment[] }>(
        item ? path + '/' + item.id : path,
        body,
        item ? 'PATCH' : 'POST',
      )
      if (!result?.events?.length) throw Error('Confirme o resultado na agenda antes de tentar de novo.')
      const first = result.events[0]
      if (first.status !== 'cancelled') {
        choose(first.local.slice(0, 10))
        if (filter && filter !== first.student) filterBy('')
      }
      close()
      inform(
        result.events.length > 1
          ? result.events.length + ' aulas salvas.'
          : first.status === 'cancelled'
            ? 'Aula cancelada.'
            : 'Aula salva.',
      )
      await load()
    } catch (e) {
      if (e instanceof HttpError && [401, 403, 404, 409].includes(e.status)) {
        await load()
      }
      fail(errorMessage(e))
    } finally {
      locked.current = false
      block(false)
    }
  }
  if (!schedule)
    return (
      <div className="calendarBoard">
        {error ? (
          <>
            <p role="alert">{error}</p>
            <button
              className="btn"
              onClick={() => {
                fail('')
                load()
              }}
            >
              Atualizar agenda
            </button>
          </>
        ) : (
          <p role="status">Carregando agenda…</p>
        )}
      </div>
    )
  const first = monday(selected)
  const week = names.map((name, i) => ({ name, date: shift(first, i) }))
  const students = roster.map(({ id, name }, i) => ({ id, name: name + ' · aluno ' + (i + 1) }))
  const lookup = new Map(students.map((s) => [s.id, s.name]))
  const own = schedule.events.filter((e) => !filter || filter === e.student)
  const rows = [
    ...own.map((item) => ({
      item,
      name: lookup.get(item.student) ?? 'Aluno removido',
      date: item.local.slice(0, 10),
      event: item as Occurrence,
      studio: '',
    })),
    ...(filter
      ? []
      : schedule.assigned.map((event) => ({
          item: undefined,
          name: event.name,
          date: dateInZone(event.start, event.zone),
          event,
          studio: event.studio,
        }))),
  ].sort((a, b) => a.event.start - b.event.start)
  const daily = rows.filter((e) => e.date === selected)
  const upcoming = rows.filter(({ event: e }) => e.start > now && active(e)).slice(0, 5)

  return (
    <div className="calendarBoard">
      <div className="between intro">
        <div>
          <h2>Agenda</h2>
          <p>Confira suas aulas e os horários da equipe.</p>
        </div>
        <div className="calendarActions">
          <button
            aria-label="Atualizar agenda"
            className="btn"
            disabled={busy}
            onClick={() => {
              fail('')
              inform('')
              load()
            }}
          >
            <RefreshCw size={17} />
          </button>
          {students.length ? (
            <button className="primary" onClick={() => show({})}>
              <Plus size={18} />
              Nova aula
            </button>
          ) : (
            <button className="primary" onClick={create}>
              Adicionar aluno
            </button>
          )}
        </div>
      </div>
      {notice && (
        <p role="status" className="calendarNotice">
          {notice}
        </p>
      )}
      {error && !editing && <p role="alert">{error}</p>}
      <div className="calendarFrame">
        <div className="calendarMain">
          <div className="calendarBar">
            <div>
              <button aria-label="Semana anterior" onClick={() => choose(shift(selected, -7))}>
                <ChevronLeft size={18} />
              </button>
              <strong>
                {short(first)} – {short(shift(first, 6))}
              </strong>
              <button aria-label="Próxima semana" onClick={() => choose(shift(selected, 7))}>
                <ChevronRight size={18} />
              </button>
            </div>
            <div>
              <button className="calendarToday" onClick={() => choose(today())}>
                Hoje
              </button>
              <input
                type="date"
                aria-label="Ir para a data"
                value={selected}
                onChange={(e) => {
                  if (e.target.value) choose(e.target.value)
                }}
              />
            </div>
          </div>
          <div className="calendarWeek">
            {week.map(({ name, date }) => {
              const count = rows.filter((r) => r.date === date && active(r.event)).length
              return (
                <button
                  key={date}
                  aria-label={formatDay(date) + ', ' + count + (count === 1 ? ' aula' : ' aulas')}
                  aria-current={date === today() ? 'date' : undefined}
                  aria-pressed={date === selected}
                  onClick={() => choose(date)}
                >
                  <span>{name}</span>
                  <b>{date.slice(-2)}</b>
                  <i className={count ? 'hasLesson' : ''} />
                </button>
              )
            })}
          </div>
          <div className="dayBar">
            <h3>{formatDay(selected)}</h3>
            <select
              aria-label="Filtrar por aluno"
              value={filter}
              onChange={(e) => filterBy(e.target.value)}
            >
              <option value="">Todos os alunos</option>
              {students.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          </div>
          <section className="dayLessons" aria-label="Aulas do dia">
            {!daily.length && (
              <div className="calendarEmpty">
                <CalendarDays size={28} />
                <h3>Dia livre</h3>
                <p>{filter ? 'Nenhuma aula deste aluno nesta data.' : 'Nenhuma aula para esta data.'}</p>
              </div>
            )}
            {daily.map(({ event, item, name, studio }, i) => {
              const apply = (action: string) =>
                item && save({ action, scope: 'one', revision: item.revision }, item)
              return (
                <article className={'lesson ' + event.status} key={item?.id || 'team-' + i}>
                  <div className="lessonHead">
                    <strong>
                      <Clock3 size={15} />
                      {appointmentTime(event, false)}
                    </strong>
                    <span>{statuses[event.status]}</span>
                  </div>
                  <h4>{name}</h4>
                  <p>
                    {studio ? 'Equipe de ' + studio : event.teacher} · {zoneName(event.zone)}
                  </p>
                  {item && event.status !== 'cancelled' && (
                    <div className="calendarActions">
                      {event.start > now ? (
                        <>
                          {event.status !== 'confirmed' && (
                            <button
                              disabled={busy}
                              className="lessonConfirm"
                              onClick={() => apply('confirm')}
                            >
                              <Check size={16} />
                              Confirmar aula
                            </button>
                          )}
                          <button disabled={busy} onClick={() => show({ item })}>
                            Remarcar
                          </button>
                          <button disabled={busy} onClick={() => show({ item, cancel: true })}>
                            Cancelar aula
                          </button>
                        </>
                      ) : (
                        <>
                          {event.status !== 'attended' && (
                            <button
                              disabled={busy}
                              className="lessonConfirm"
                              onClick={() => apply('attend')}
                            >
                              Marcar presença
                            </button>
                          )}
                          {event.finish <= now && event.status !== 'absent' && (
                            <button disabled={busy} onClick={() => apply('absent')}>
                              Marcar falta
                            </button>
                          )}
                        </>
                      )}
                    </div>
                  )}
                </article>
              )
            })}
          </section>
        </div>
        <aside className="calendarNext">
          <h3>
            <CalendarRange size={18} />
            Próximas aulas
          </h3>
          {!upcoming.length && <p>Os novos horários vão aparecer aqui.</p>}
          {upcoming.map(({ event, name, date }, i) => (
            <button key={i} onClick={() => choose(date)}>
              <div>
                <small>{appointmentTime(event)}</small>
                <strong>{name}</strong>
                <small>
                  {event.teacher} · {zoneName(event.zone)}
                </small>
              </div>
              <ChevronRight size={16} />
            </button>
          ))}
          <small>
            As horas seguem o fuso de cada aula. A presença fica na agenda e não conta como treino
            concluído.
          </small>
        </aside>
      </div>
      {editing && (
        <LessonForm
          edit={editing}
          selected={selected}
          students={students}
          trainer={trainer}
          initial={filter || initial}
          schedule={schedule}
          submit={(data) => save(data, editing.item)}
          close={close}
          busy={busy}
          error={error}
        />
      )}
    </div>
  )
}
