import { Calendar } from './Calendar'
import { CoachEvolution } from './CoachEvolution'
import { useState } from 'react'
import {
  BellRing,
  TrendingUp,
  ChevronRight,
  CalendarClock,
  Ellipsis,
  MessageCircle,
  ListFilter,
  Wallet,
  AlarmClock,
  TimerReset,
  Users,
  Palette,
  Check,
  Dumbbell,
  ArrowRight,
} from 'lucide-react'
import { SearchBox, Menu, Modal, clean } from './common'
import { Form } from './Forms'
import { followUps, collectBills, type Section } from './management'
import { today, formatDate, type Student, type Home } from './model'
import { Team } from './Team'
import { Finance } from './Finance'
import { BrandForm } from './BrandForm'
import './management.css'

import { Contact, Metric, StudentLabel, type ManageProps } from './ManageShared'
type Props = ManageProps & {
  home: Home
  open: (name: string) => void
  flush: () => Promise<number>
  refresh: () => Promise<void>
  initialStudent?: string
  section: Section
  switchTo: (page: Section) => void
  choose: (s: Student) => void
  create: () => void
  saveError: string
  busy: boolean
}
export function Management({
  data,
  home,
  section,
  initialStudent,
  open,
  flush,
  refresh,
  switchTo,
  choose,
  create,
  save,
  saveError,
  busy,
}: Props) {
  const props = { data, save }
  return (
    <main className="manage scroll">
      <div className="managementBounds">
        <div className="managementHead">
          <h1>Gestão</h1>
          <nav aria-label="Seções de gestão">
            {(
              [
                ['acompanhamento', 'Acompanhamento', <BellRing />],
                ['agenda', 'Agenda', <CalendarClock />],
                ['evolucao', 'Evolução', <TrendingUp />],
                ['financeiro', 'Financeiro', <Wallet />],
                ['marca', 'Minha marca', <Palette />],
                ['equipe', 'Equipe', <Users />],
              ] as const
            ).map(([key, title, icon]) => (
              <button key={key} aria-pressed={section === key} onClick={() => switchTo(key)}>
                {icon}
                {title}
              </button>
            ))}
          </nav>
        </div>
        {saveError && (
          <p className="danger notice" role="alert">
            {saveError}
          </p>
        )}
        {busy && <div className="savingBar" />}
        {section === 'acompanhamento' && (
          <Retention
            {...props}
            home={home}
            choose={choose}
            create={create}
            goFinance={() => switchTo('financeiro')}
          />
        )}
        {section === 'agenda' && (
          <Calendar
            workspace={home.workspaceId}
            students={data.students}
            initial={initialStudent}
            trainer={data.trainer.name}
            flush={flush}
            create={create}
          />
        )}
        {section === 'evolucao' && (
          <CoachEvolution
            incompatible={home.incompatible}
            {...props}
            logs={[...(home.interruptions || []), ...home.logs]}
            initial={initialStudent}
            choose={choose}
            busy={busy}
          />
        )}
        {section === 'equipe' && (
          <Team home={home} data={data} open={open} flush={flush} refresh={refresh} create={create} />
        )}
        {section === 'financeiro' && (
          <Finance
            {...props}
            create={create}
            uid={home.email ? home.workspaceId : ''}
            flush={flush}
            refresh={refresh}
          />
        )}
        {section === 'marca' && <BrandForm {...props} workspace={home.workspaceId} />}
      </div>
    </main>
  )
}
function Retention({
  data,
  home,
  choose,
  create,
  save,
  goFinance,
}: ManageProps & Pick<Props, 'home' | 'choose' | 'create'> & { goFinance: () => void }) {
  const [q, search] = useState(''),
    [filter, setFilter] = useState('Atenção'),
    [editing, edit] = useState(false)
  const [person, contact] = useState<Student>()
  const items = followUps(data, home)
  const overdue = collectBills(data).filter((b) => b.status === 'Em atraso').length
  const deferred = items.filter((x) => x.deferred)
  const filters: Record<string, typeof items> = {
    Atenção: items.filter((x) => !x.deferred && (x.expiring || x.absent)),
    'Sem registro': items.filter((x) => !x.deferred && x.absent),
    Vencimentos: items.filter((x) => !x.deferred && x.expiring),
    Adiados: deferred,
    Todos: items,
  }
  const threshold = data.inactiveDays ?? 7
  const visible = filters[filter].filter(({ student }) => clean(student.name).includes(clean(q)))
  function delay(student: Student, days: number) {
    const d = new Date()
    d.setDate(d.getDate() + days)
    const snooze = days ? today(d) : ''
    save(
      { ...data, students: data.students.map((s) => (s.id === student.id ? { ...s, snooze } : s)) },
      days ? 'Alerta adiado até ' + formatDate(snooze) : 'Alerta reativado',
    ).catch(() => {})
  }
  return (
    <div className="manageBody">
      <div className="between intro">
        <div>
          <h2>Acompanhamento</h2>
          <p>Veja quem precisa de contato ou de uma nova ficha.</p>
        </div>
        <button className="btn" onClick={() => edit(true)}>
          <ListFilter />
          Configurar alertas
        </button>
      </div>
      <div className="metricGrid">
        <Metric
          name="Precisam de atenção"
          icon={<Users />}
          value={filters['Atenção'].length}
          active={filter === 'Atenção'}
          onClick={() => setFilter('Atenção')}
          description="Alunos com alertas ativos"
        />
        <Metric
          name="Sem registro"
          icon={<AlarmClock />}
          value={filters['Sem registro'].length}
          active={filter === 'Sem registro'}
          onClick={() => setFilter('Sem registro')}
          description={'Há ' + threshold + (threshold === 1 ? ' dia' : ' dias') + ' ou mais'}
        />
        <Metric
          name="Vencimentos"
          icon={<CalendarClock />}
          value={filters.Vencimentos.length}
          active={filter === 'Vencimentos'}
          onClick={() => setFilter('Vencimentos')}
          description="Vencidos ou em até 7 dias"
        />
      </div>
      {overdue > 0 && (
        <button className="overdueNotice" onClick={goFinance}>
          <Wallet size={19} />
          {overdue} {overdue === 1 ? 'cobrança em atraso' : 'cobranças em atraso'}
          <span>Financeiro</span>
          <ArrowRight size={16} />
        </button>
      )}
      <section className="card manageTable">
        <div className="tableToolbar">
          <div className="between">
            <h3>
              {filter === 'Atenção' ? 'Atenção hoje' : filter === 'Todos' ? 'Todos os alunos' : filter}
            </h3>
            <select
              aria-label="Filtrar acompanhamento"
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
            >
              {Object.keys(filters).map((k) => (
                <option key={k} value={k}>
                  {k} ({filters[k].length})
                </option>
              ))}
            </select>
          </div>
          <SearchBox value={q} onChange={search} placeholder="Buscar aluno..." />
        </div>
        <div className="retentionGrid tableLabels">
          <span>Aluno</span>
          <span>Último treino</span>
          <span>Vencimento da ficha</span>
          <span>Ações</span>
        </div>
        {visible.map(({ student: s, last, gap, absent, due, expiring, deferred, hasPlan }) => (
          <div className="retentionGrid managementRow" key={s.id}>
            <button className="nameButton" onClick={() => choose(s)} title="Abrir ficha">
              <StudentLabel s={s} subtitle={deferred ? 'Adiado até ' + formatDate(s.snooze!) : s.goal} />
            </button>
            <div className={'doubleInfo ' + (absent ? 'late' : '')}>
              <small>Último treino</small>
              <b>
                {last ? (gap <= 0 ? 'Hoje' : gap === 1 ? 'Ontem' : 'Há ' + gap + ' dias') : 'Sem registro'}
              </b>
              <span>
                {last
                  ? formatDate(last)
                  : absent
                    ? 'Há ' + gap + ' dias'
                    : hasPlan
                      ? 'Aguardando início'
                      : 'Sem ficha'}
              </span>
            </div>
            <div className="doubleInfo">
              <small>Vencimento</small>
              {s.expires && hasPlan ? (
                <>
                  <b className={expiring ? (due < 0 ? 'late' : 'soon') : ''}>
                    {due < 0
                      ? 'Ficha vencida'
                      : due === 0
                        ? 'Vence hoje'
                        : due === 1
                          ? 'Vence amanhã'
                          : due <= 7
                            ? 'Vence em ' + due + ' dias'
                            : 'Em dia'}
                  </b>
                  <span>{formatDate(s.expires)}</span>
                </>
              ) : (
                <b>Sem data</b>
              )}
            </div>
            <div className="recordButtons">
              <button className="btn" onClick={() => contact(s)}>
                <MessageCircle />
                Contato
              </button>
              <Menu
                title={'Gerenciar ' + s.name}
                items={[
                  { icon: <Dumbbell />, label: 'Abrir treino', action: () => choose(s) },
                  ...(deferred
                    ? [{ icon: <TimerReset />, label: 'Reativar alerta', action: () => delay(s, 0) }]
                    : [1, 3, 7].map((n) => ({
                        icon: <CalendarClock />,
                        label: 'Adiar por ' + n + (n === 1 ? ' dia' : ' dias'),
                        action: () => delay(s, n),
                      }))),
                ]}
              >
                <Ellipsis />
              </Menu>
            </div>
          </div>
        ))}
        {!visible.length && (
          <div className="empty">
            <Check />
            <strong>
              {q
                ? 'Nenhum aluno encontrado'
                : !items.length
                  ? 'Cadastre um aluno para acompanhar os treinos'
                  : 'Nenhum aluno neste filtro'}
            </strong>
            <button
              className="textBtn"
              onClick={() => {
                if (!items.length) create()
                else {
                  setFilter('Todos')
                  search('')
                }
              }}
            >
              {items.length ? 'Ver todos os alunos' : 'Cadastrar aluno'}
              <ChevronRight size={16} />
            </button>
          </div>
        )}
      </section>
      {editing && (
        <Modal title="Configurar alertas" close={() => edit(false)}>
          <Form
            close={() => edit(false)}
            save="Salvar alertas"
            submit={async (f) => {
              await save({ ...data, inactiveDays: Number(f.get('days')) }, 'Alertas atualizados')
            }}
          >
            <label className="formLabel">
              Dias sem registro de treino
              <input name="days" type="number" min="1" max="90" defaultValue={threshold} required />
            </label>
            <p className="notice">
              O prazo começa no último treino registrado ou na primeira publicação, se ainda não houver
              registros. Os avisos de vencimento começam sete dias antes da data da ficha. Você pode adiar
              alertas por aluno.
            </p>
          </Form>
        </Modal>
      )}
      {person && <Contact s={person} data={data} close={() => contact(undefined)} />}
    </div>
  )
}
