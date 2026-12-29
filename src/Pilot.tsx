import { useState, useEffect, type ReactNode } from 'react'
import {
  ArrowLeft,
  ChartNoAxesCombined,
  Check,
  Download,
  Layers,
  LockKeyhole,
  RefreshCw,
  ShieldCheck,
  Users,
  Dumbbell,
  Send,
  Activity,
} from 'lucide-react'
import { Billing, useBilling } from './Billing'
import { FieldTest, FieldCard, FieldStats } from './FieldTest'
import Papa from 'papaparse'
import { api, errorMessage, HttpError, Modal } from './common'
import { Field, Form } from './Forms'
import { formatDate, type Home } from './model'
import {
  plans,
  planName,
  options,
  answers,
  signals,
  signalNames,
  pilotDate,
  type PilotAction,
  type Plan,
  type Dashboard,
  type Report,
} from './pilotModel'

type Props = { home: Home; flush: () => Promise<number>; open: (name: string) => void; back: () => void }
type Tab = 'overview' | 'plans' | 'admin'
type Confirmation = { title: string; text: string; save: string; run: () => Promise<void> }
type Ask = (c: Confirmation) => void
const names = { overview: 'Visão geral', plans: 'Planos', admin: 'Administração' }
const tabs = { overview: ChartNoAxesCombined, plans: Layers, admin: ShieldCheck }
export function Pilot({ home, flush, open, back }: Props) {
  const [testing, test] = useState(false)
  const [tab, select] = useState<Tab>('overview'),
    [days, period] = useState('30')
  const [report, set] = useState<Report>(),
    [dashboard, admin] = useState<Dashboard>(),
    [locked, lock] = useState(false)
  const [error, fail] = useState(''),
    [tick, trigger] = useState(0),
    [confirmation, ask] = useState<Confirmation>()
  const reload = () => trigger((i) => i + 1)
  const base = 'pilot/' + home.workspaceId
  const query = '?days=' + days
  const close = () => ask(undefined)
  useEffect(() => {
    let disposed = false
    set(undefined)
    admin(undefined)
    lock(false)
    fail('')
    async function read() {
      try {
        await flush()
        if (disposed) return
        const result = await api<Report>(base + query)
        if (disposed) return
        set(result)
        if (tab === 'admin') {
          if (!result.admin) {
            select('overview')
            return
          }
          const data = await api<Dashboard>(base + '/admin' + query)
          if (!disposed) admin(data)
        }
      } catch (e) {
        if (disposed) return
        if (tab === 'admin' && e instanceof HttpError && e.status === 401) lock(true)
        else fail(errorMessage(e))
      }
    }
    read()
    return () => {
      disposed = true
    }
  }, [tab, base, query, tick])
  useEffect(() => {
    if (!dashboard) return
    const t = setTimeout(reload, 600000)
    return () => clearTimeout(t)
  }, [dashboard])
  const confirm = (action: PilotAction, title: string, text: string, save: string) => {
    ask({
      title,
      text,
      save,
      run: async () => {
        const next = await api<Report>(base + query, { ...action, version: report?.subscription?.version })
        set(next)
      },
    })
  }
  return (
    <main className="manage scroll pilot">
      <div className="managementBounds">
        <div className="managementHead">
          <h1 className="inline">
            <button className="icon" aria-label="Voltar aos treinos" onClick={back}>
              <ArrowLeft />
            </button>
            Planos e uso
          </h1>
          <nav aria-label="Seções do piloto">
            {(Object.keys(tabs) as Tab[]).map((k) => {
              if (k === 'admin' && !report?.admin && tab !== k) return null
              const Icon = tabs[k]
              return (
                <button key={k} aria-pressed={tab === k} onClick={() => select(k)}>
                  <Icon />
                  {names[k]}
                </button>
              )
            })}
          </nav>
        </div>
        <div className="manageBody">
          <div className="between pilotTop">
            <div className="intro">
              <h2>
                {tab === 'admin'
                  ? 'Painel do piloto'
                  : tab === 'plans'
                    ? 'Escolha seu plano'
                    : 'Atividade dos alunos'}
              </h2>
              <p>
                {tab === 'plans'
                  ? 'Teste os relatórios por 30 dias, sem cartão nem renovação automática.'
                  : tab === 'admin'
                    ? 'Contas cadastradas, sem incluir demonstrações.'
                    : report
                      ? formatDate(report.start) + ' a ' + formatDate(report.end) + ' · Horário de Brasília'
                      : 'Consultando atividade…'}
              </p>
            </div>
            <div className="inline">
              {tab !== 'plans' && (
                <select aria-label="Período" value={days} onChange={(e) => period(e.target.value)}>
                  {[7, 30, 90].map((d) => (
                    <option key={d} value={d}>
                      Últimos {d} dias
                    </option>
                  ))}
                </select>
              )}
              <button className="icon" aria-label="Atualizar painel" title="Atualizar" onClick={reload}>
                <RefreshCw size={17} />
              </button>
            </div>
          </div>
          {error ? (
            <p role="alert" className="notice danger">
              {error}
            </p>
          ) : !report ? (
            <p role="status">Carregando…</p>
          ) : tab === 'overview' ? (
            <>
              <Overview report={report} seePlans={() => select('plans')} />
              <FieldCard
                shared={report.fieldResult}
                start={() => test(true)}
                remove={() =>
                  confirm(
                    { action: 'removeTest' },
                    'Apagar resultado compartilhado?',
                    'O resultado sairá do painel do piloto e será removido desta conta.',
                    'Apagar resultado',
                  )
                }
              />
              {testing && (
                <FieldTest
                  previous={!!report.fieldResult}
                  close={() => test(false)}
                  share={
                    report.subscription
                      ? async (result) => {
                          const next = await api<Report>(base + query, {
                            action: 'shareTest',
                            consent: true,
                            result,
                            version: report.subscription!.version,
                          })
                          set(next)
                        }
                      : undefined
                  }
                />
              )}
            </>
          ) : tab === 'plans' ? (
            <Plans
              report={report}
              reload={reload}
              refreshPlan={async (signal) => {
                const next = await api<Report>(base + query, undefined, 'GET', signal)
                if (!signal.aborted) set(next)
              }}
              uid={home.workspaceId}
              register={() => open('register')}
              confirm={confirm}
            />
          ) : locked ? (
            <section className="card pilotCard pilotLock">
              <h3 className="inline">
                <LockKeyhole size={18} />
                Acesso restrito
              </h3>
              <p>Confirme a senha desta conta para administrar o piloto por 10 minutos.</p>
              <Form
                save="Acessar painel"
                close={() => select('overview')}
                keepOpen
                submit={async (f) => {
                  await api(base + '/admin/unlock', { current: f.get('current') })
                  reload()
                }}
              >
                <Field label="Senha atual" name="current" max={128} type="password" />
              </Form>
            </section>
          ) : dashboard ? (
            <Admin
              data={dashboard}
              ask={ask}
              review={async (ticket, version, approve) => {
                await api(base + '/admin/review', { ticket, version, approve })
                reload()
              }}
            />
          ) : (
            <p role="status">Carregando…</p>
          )}
        </div>
        {confirmation && (
          <Modal title={confirmation.title} close={close}>
            <Form
              save={confirmation.save}
              close={close}
              submit={async () => {
                try {
                  await confirmation.run()
                } catch (e) {
                  if (e instanceof HttpError && [401, 403, 409].includes(e.status)) reload()
                  throw e
                }
              }}
            >
              <p>{confirmation.text}</p>
            </Form>
          </Modal>
        )}
      </div>
    </main>
  )
}
function Stats({ values }: { values: [ReactNode, string, number, string][] }) {
  return (
    <div className="pilotStats">
      {values.map(([icon, title, n, hint]) => (
        <div className="card" key={title}>
          <div className="inline">
            {icon}
            {title}
          </div>
          <strong>{n}</strong>
          <small>{hint}</small>
        </div>
      ))}
    </div>
  )
}
function Trend({ report: r }: { report: Report }) {
  const [date, focus] = useState('')
  const max = Math.max(1, ...r.trend.map((d) => d.sessions + d.publications))
  const selected = r.trend.find((d) => d.date === date) ?? r.trend.at(-1)!
  const desc = (d: typeof selected) =>
    formatDate(d.date) + ' · Treinos ' + d.sessions + ' · Publicações ' + d.publications
  return (
    <section className="card pilotCard">
      <div className="between">
        <h3>Atividade diária</h3>
        <div className="inline pilotKey">
          <span />
          Treinos
          <span />
          Publicações
        </div>
      </div>
      {r.sessions + r.publications ? (
        <>
          <div className="pilotBars" onMouseLeave={() => focus('')}>
            {r.trend.map((d) => (
              <button
                key={d.date}
                aria-label={desc(d)}
                aria-pressed={d.date === selected.date}
                onFocus={() => focus(d.date)}
                onMouseEnter={() => focus(d.date)}
                onClick={() => focus(d.date)}
              >
                <i style={{ height: (100 * d.publications) / max + '%' }} />
                <i style={{ height: (100 * d.sessions) / max + '%' }} />
              </button>
            ))}
          </div>
          <div className="between pilotRange">
            <small>{formatDate(r.start).slice(0, 5)}</small>
            <strong>{desc(selected)}</strong>
            <small>{formatDate(r.end).slice(0, 5)}</small>
          </div>
        </>
      ) : (
        <p className="pilotEmpty">Ainda não há treinos registrados nem publicações neste período.</p>
      )}
    </section>
  )
}
function download(report: Report) {
  const data = report.people!.map((p) => [p.name, p.sessions, p.publications, p.last])
  const csv = Papa.unparse([['Aluno', 'Treinos', 'Publicações', 'Último treino'], ...data], {
    delimiter: ';',
    escapeFormulae: /^[\s]*[=+@\-\t\r]/,
  })
  const a = document.createElement('a')
  a.download = 'atividade-' + report.start + '-a-' + report.end + '.csv'
  a.href = URL.createObjectURL(new Blob(['\uFEFF', csv], { type: 'text/csv;charset=utf-8' }))
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 1000)
}
function Overview({ report: r, seePlans }: { report: Report; seePlans: () => void }) {
  return (
    <>
      <Stats
        values={[
          [<Users />, 'Alunos ativos', r.participants, 'de ' + r.students + ' cadastrados'],
          [<Dumbbell />, 'Treinos', r.sessions, 'registros no período'],
          [<Send />, 'Publicações', r.publications, 'fichas publicadas no período'],
          [<Activity />, 'Links ativos', r.links, 'disponíveis agora'],
        ]}
      />
      <Trend report={r} />
      <div className="card pilotCard">
        <div className="between">
          <h3>Atividade por aluno</h3>
          {r.people?.length ? (
            <button className="btn" onClick={() => download(r)}>
              <Download />
              Baixar CSV
            </button>
          ) : null}
        </div>
        {r.people ? (
          r.people.length ? (
            <div className="pilotTable">
              <table>
                <thead>
                  <tr>
                    <th>Aluno</th>
                    <th>Treinos</th>
                    <th>Publicações</th>
                    <th>Último treino</th>
                  </tr>
                </thead>
                <tbody>
                  {r.people.map((p, i) => (
                    <tr key={i}>
                      <td>{p.name}</td>
                      <td>{p.sessions}</td>
                      <td>{p.publications}</td>
                      <td>{formatDate(p.last) || '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="muted">Cadastre um aluno para começar.</p>
          )
        ) : (
          <div className="between">
            <p className="muted">
              Consulte registros individuais e exporte a atividade com o Profissional ou Estúdio.
            </p>
            <button className="btn" onClick={seePlans}>
              Ver planos
            </button>
          </div>
        )}
      </div>
      {r.teachers && (
        <div className="card pilotCard">
          <h3>Professores convidados</h3>
          {r.teachers.length ? (
            r.teachers.map((t, i) => (
              <div key={i} className="between">
                <strong>{t.name}</strong>
                <span>
                  {t.edits} edições · {t.publications} publicações
                </span>
              </div>
            ))
          ) : (
            <p className="muted">Sem atividade da equipe neste período.</p>
          )}
        </div>
      )}
    </>
  )
}

const benefits = {
  free: ['Editor, importação e IA', 'Avaliações e gestão', 'Resumo de atividade'],
  pro: ['Tudo do Essencial', 'Atividade por aluno', 'Exportação em CSV'],
  studio: ['Tudo do Profissional', 'Edições por professor', 'Publicações por professor'],
}
type Confirm = (action: PilotAction, title: string, text: string, save: string) => void
function Plans({
  report: r,
  reload,
  refreshPlan,
  uid,
  register,
  confirm,
}: {
  report: Report
  reload: () => void
  refreshPlan: (signal: AbortSignal) => Promise<void>
  uid: string
  register: () => void
  confirm: Confirm
}) {
  const s = r.subscription
  const billing = useBilling(s ? uid : '')
  const subscription = billing.config?.enabled && billing.config.subscription
  const reserved =
    s?.billing || billing.busy || (subscription && !['cancelled', 'expired'].includes(subscription.status))
  const expired = !!s?.ends && s.ends <= Date.now()
  const active = s?.active ?? 'free'
  const end = s?.ends ? pilotDate(s.ends) : ''
  const request = (plan: 'pro' | 'studio') =>
    confirm(
      { action: 'request', plan },
      'Renovar o ' + planName[plan] + '?',
      'A administração receberá um pedido de mais 30 dias sem custo. Você pode retirar o pedido até a análise.',
      'Solicitar renovação',
    )
  function choose(plan: Plan) {
    if (reserved && plan !== active) return null
    if (!s)
      return plan === 'free' ? null : (
        <button className="btn" onClick={register}>
          Criar conta gratuita
        </button>
      )
    if (plan === active)
      return (
        <span className="pilotCurrent">
          <Check size={16} />
          Plano atual
        </span>
      )
    if (plan !== 'free' && expired)
      return r.renewals && !s.requested ? (
        <button className="btn" onClick={() => request(plan)}>
          Solicitar {planName[plan]}
        </button>
      ) : null
    const title = plan === 'free' ? 'Voltar ao Essencial' : 'Ativar ' + planName[plan]
    const text =
      (plan === 'free'
        ? 'Os relatórios adicionais ficam indisponíveis agora. Seus treinos e links continuam funcionando.'
        : 'Relatórios disponíveis ' +
          (end ? 'até ' + end : 'por 30 dias') +
          '. Depois você volta ao Essencial sem cobrança.') +
      (s.requested ? ' A mudança cancela o pedido de renovação em aberto.' : '')
    return (
      <button
        className={plan === 'pro' ? 'primary' : 'btn'}
        onClick={() => confirm({ action: 'plan', plan }, title + '?', text, 'Confirmar mudança')}
      >
        {title}
      </button>
    )
  }
  return (
    <>
      {s && <Billing billing={billing} refreshPlan={refreshPlan} refresh={reload} subscription={s} />}
      {s?.ends && !reserved && (
        <div className="pilotStatus between">
          <div>
            <strong>
              {expired
                ? 'Ciclo encerrado em ' + end
                : active === 'free'
                  ? 'Reative os relatórios até ' + end
                  : planName[active] + ' até ' + end}
            </strong>
            {s.requested ? (
              <p>
                Renovação do {planName[s.plan]} em análise desde {pilotDate(s.requested)}.
              </p>
            ) : !r.renewals ? (
              <p>A renovação manual está desativada nesta instalação.</p>
            ) : (
              <p>
                {expired
                  ? 'Solicite um novo período gratuito abaixo.'
                  : 'A troca de plano mantém a data de vencimento.'}
              </p>
            )}
          </div>
          {s.requested ? (
            <button
              className="btn"
              onClick={() =>
                confirm(
                  { action: 'withdraw' },
                  'Retirar solicitação?',
                  'O pedido será cancelado. A data atual de vencimento será mantida.',
                  'Retirar pedido',
                )
              }
            >
              Retirar pedido
            </button>
          ) : !expired && active !== 'free' && r.renewals && s.ends <= Date.now() + 30 * 86400000 ? (
            <button className="btn" onClick={() => request(active)}>
              Pedir renovação
            </button>
          ) : null}
        </div>
      )}
      <div className="pilotChoices">
        {plans.map((plan) => (
          <div key={plan} className={'card pilotCard ' + (plan === active && s ? 'currentChoice' : '')}>
            <div className="between">
              <h3>{planName[plan]}</h3>
              <small>
                {plan === 'free'
                  ? 'Gratuito'
                  : s?.billing && s.active === plan
                    ? 'Assinatura de teste'
                    : 'Piloto gratuito'}
              </small>
            </div>
            <ul>
              {benefits[plan].map((text) => (
                <li key={text}>
                  <Check size={16} />
                  {text}
                </li>
              ))}
            </ul>
            {choose(plan)}
          </div>
        ))}
      </div>
      {s ? (
        <>
          <section className="card pilotCard">
            <div className="between">
              <h3>Pesquisa do piloto</h3>
              <small>
                {s.consent ? 'Participando desde ' + pilotDate(s.consent) : 'Opcional · Desativada'}
              </small>
            </div>
            <div className="between">
              <p className="muted">
                Podemos registrar os dias em que sua conta cadastra alunos, salva treinos, usa IA, publica
                fichas ou recebe registros de treino? Guardamos essas marcações por até 90 dias, sem
                conteúdo das fichas. A resposta à pesquisa fica salva até você sair ou excluir a conta.
              </p>
              <button
                className="btn"
                onClick={() =>
                  confirm(
                    { action: 'metrics', enabled: !s.consent },
                    s.consent ? 'Sair da pesquisa?' : 'Participar da pesquisa?',
                    s.consent
                      ? 'As marcações de uso e a resposta da sua conta serão apagadas.'
                      : 'A coleta começa agora. A administração vê contagens agregadas. Você pode sair e apagar suas contribuições a qualquer momento, sem alterar o plano.',
                    s.consent ? 'Apagar e sair' : 'Aceitar e participar',
                  )
                }
              >
                {s.consent ? 'Sair da pesquisa' : 'Participar'}
              </button>
            </div>
            {s.consent && (
              <div className="pilotQuestion">
                <strong>Você pagaria pelos relatórios após o piloto?</strong>
                <div className="inline">
                  {answers.map((a) => (
                    <button
                      key={a}
                      className="btn"
                      aria-pressed={s.feedback === a}
                      onClick={() =>
                        confirm(
                          { action: 'feedback', answer: a },
                          'Salvar sua resposta?',
                          'Opção escolhida “' +
                            options[a] +
                            '”. A resposta pode ser alterada e não gera cobrança.',
                          'Salvar resposta',
                        )
                      }
                    >
                      {options[a]}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </section>
          {r.history.length > 0 && (
            <section className="card pilotCard">
              <h3>Histórico do plano</h3>
              {r.history.map((row, i) => (
                <div className="between" key={i}>
                  <span>{row.message}</span>
                  <small>{pilotDate(row.created)}</small>
                </div>
              ))}
            </section>
          )}
          <details className="pilotId">
            <summary>Identificador da conta</summary>
            <code>{uid}</code>
          </details>
        </>
      ) : (
        <p className="notice">
          A demonstração mostra o plano Essencial. Crie uma conta para testar os demais planos.
        </p>
      )}
    </>
  )
}
function Admin({
  data: d,
  ask,
  review,
}: {
  data: Dashboard
  ask: Ask
  review: (ticket: string, version: number, approve: boolean) => Promise<void>
}) {
  const items = (values: [string, number][], total: number) =>
    values.map(([name, n]) => (
      <div className="pilotCount" key={name}>
        <div className="between">
          <span>{name}</span>
          <strong>{n}</strong>
        </div>
        <progress value={n} max={total || 1} />
      </div>
    ))
  return (
    <>
      <Stats
        values={[
          [<Users />, 'Contas', d.total, 'total atual'],
          [<ChartNoAxesCombined />, 'Participantes', d.participating, 'pesquisa ativa'],
          [<Layers />, 'Em teste', d.distribution.pro + d.distribution.studio, 'Profissional ou Estúdio'],
          [<RefreshCw />, 'Renovações', d.requests.length, 'aguardando análise'],
        ]}
      />
      <div className="pilotChoices">
        <section className="card pilotCard">
          <h3>Planos atuais</h3>
          {items(
            plans.map((p) => [planName[p], d.distribution[p]]),
            d.total,
          )}
        </section>
        <section className="card pilotCard">
          <h3>Uso no período</h3>
          <small>Contas participantes distintas por ação</small>
          {items(
            signals.map((s) => [signalNames[s], d.usage[s]]),
            d.participating,
          )}
        </section>
        <section className="card pilotCard">
          <h3>Pagariam pelos relatórios?</h3>
          <small>Última resposta por participante</small>
          {items(
            answers.map((a) => [options[a], d.answers[a]]),
            d.participating,
          )}
        </section>
      </div>
      <FieldStats data={d.field} />
      <section className="card pilotCard">
        <h3>Pedidos de renovação</h3>
        {d.requests.length ? (
          d.requests.map((q) => (
            <div key={q.ticket} className="between pilotRequest">
              <div>
                <strong>
                  {planName[q.plan]} · #{q.ticket.slice(0, 8)}
                </strong>
                <p>
                  Pedido de {pilotDate(q.requested)} · Vencimento em {pilotDate(q.ends)}
                </p>
              </div>
              <div className="inline">
                {[false, true].map((approve) => (
                  <button
                    key={String(approve)}
                    className={approve ? 'primary' : 'btn'}
                    onClick={() =>
                      ask({
                        title: (approve ? 'Aprovar' : 'Recusar') + ' pedido #' + q.ticket.slice(0, 8) + '?',
                        text: approve
                          ? 'Serão adicionados 30 dias gratuitos ao ' +
                            planName[q.plan] +
                            ', a partir do vencimento ou da aprovação, o que ocorrer por último.'
                          : 'O ciclo atual ficará inalterado. A conta poderá solicitar outra vez.',
                        save: approve ? 'Confirmar renovação' : 'Confirmar recusa',
                        run: () => review(q.ticket, q.version, approve),
                      })
                    }
                  >
                    {approve ? 'Aprovar' : 'Recusar'}
                  </button>
                ))}
              </div>
            </div>
          ))
        ) : (
          <p className="muted">Nenhuma solicitação pendente.</p>
        )}
      </section>
    </>
  )
}
