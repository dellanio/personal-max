import { useState } from 'react'
import {
  Wallet,
  Plus,
  Check,
  AlertCircle,
  CalendarDays,
  MessageCircle,
  Ellipsis,
  Copy,
  Pencil,
  Trash2,
  Undo2,
  HandCoins,
  BadgeCheck,
  X,
} from 'lucide-react'
import { useBilling } from './Billing'
import { DirectReceipts, type BillingSync } from './DirectReceipts'
import { Modal, Menu, SearchBox, clean } from './common'
import { Form, Field, val } from './Forms'
import { type ManageProps, Metric, Contact, StudentLabel } from './ManageShared'
import { collectBills, money, toCents, nextMonth, type Invoice } from './management'
import { type Student, today, formatDate, id } from './model'

type Target = { student: Student; invoice: Invoice }
type Task =
  | { type: 'edit' | 'duplicate' | 'remove' | 'settle' | 'contact'; target: Target }
  | { type: 'new' | 'payment'; target?: undefined }
// Match the roster number in the calendar, before sorting or filtering bills.
// Put the number first so it remains visible on narrow screens.
function studentNames(students: Student[]) {
  const counts = new Map<string, number>()
  for (const { name } of students) counts.set(clean(name), (counts.get(clean(name)) ?? 0) + 1)
  return new Map(
    students.map(({ id, name }, index) => [
      id,
      counts.get(clean(name)) === 1 ? name : 'Aluno ' + (index + 1) + ' · ' + name,
    ]),
  )
}
const formatPeriod = new Intl.DateTimeFormat('pt-BR', { month: 'long', year: 'numeric' })
export function Finance({
  data,
  save,
  create,
  uid,
  flush,
  refresh,
}: ManageProps & BillingSync & { uid: string; create: () => void }) {
  const billing = useBilling(uid)
  const [task, open] = useState<Task>(),
    [filter, status] = useState('Todas'),
    [period, setPeriod] = useState(''),
    [q, search] = useState('')
  const [method, setMethod] = useState(data.payment?.method || 'pix')
  const names = studentNames(data.students)
  const bills = collectBills(data),
    target = task?.target
  const periods = [...new Set(bills.map(({ invoice }) => invoice.due.slice(0, 7)))].sort().reverse()
  const months = bills.filter((x) => x.invoice.due.startsWith(period))
  const visible = months.filter(
    (x) =>
      (filter === 'Todas' || x.status === filter) &&
      clean(names.get(x.student.id) + ' ' + x.invoice.plan).includes(clean(q)),
  )
  const close = () => open(undefined)
  function summary(name: string, icon: React.ReactNode) {
    const selected = months.filter((b) => b.status === name)
    return (
      <Metric
        name={name === 'Recebida' ? 'Recebido' : name}
        icon={icon}
        value={money(selected.reduce((n, b) => n + b.invoice.amount, 0))}
        active={filter === name}
        onClick={() => status(filter === name ? 'Todas' : name)}
        description={selected.length + (selected.length === 1 ? ' cobrança' : ' cobranças')}
      />
    )
  }
  async function commit(student: Student, rows: Invoice[], message: string) {
    await save(
      { ...data, students: data.students.map((s) => (s.id === student.id ? { ...s, invoices: rows } : s)) },
      message,
    )
    if (
      period &&
      !bills.filter((b) => b.student.id !== student.id).some((b) => b.invoice.due.startsWith(period)) &&
      !rows.some((b) => b.due.startsWith(period))
    )
      setPeriod('')
  }
  function options(t: Target) {
    const paid = t.invoice.paid
    return [
      {
        label: paid ? 'Desfazer recebimento' : 'Registrar recebimento',
        icon: paid ? <Undo2 /> : <HandCoins />,
        action: () => open({ type: 'settle', target: t }),
        disabled:
          !!paid &&
          billing.config?.enabled &&
          billing.config.receipts.some(
            (r) => r.invoice === t.invoice.id && r.student === t.student.id && r.status === 'paid',
          ),
      },
      {
        label: 'Repetir no próximo mês',
        icon: <Copy />,
        action: () => open({ type: 'duplicate', target: t }),
      },
      {
        label: 'Editar cobrança',
        icon: <Pencil />,
        action: () => open({ type: 'edit', target: t }),
        disabled: !!paid,
      },
      {
        label: 'Excluir cobrança',
        icon: <Trash2 />,
        action: () => open({ type: 'remove', target: t }),
        line: true,
        danger: true,
        disabled: !!paid,
      },
    ]
  }
  const current = target?.invoice
  const payment = data.payment
  return (
    <div className="manageBody">
      <div className="between intro">
        <div>
          <h2>Financeiro</h2>
          <p>Registre os pagamentos que você recebe diretamente dos alunos.</p>
        </div>
        <div className="inline">
          <button
            className="btn"
            onClick={() => {
              setMethod(data.payment?.method || 'pix')
              open({ type: 'payment' })
            }}
          >
            <Wallet />
            Dados de pagamento
          </button>
          <button
            className="primary"
            onClick={() => (data.students.length ? open({ type: 'new' }) : create())}
          >
            <Plus />
            {data.students.length ? 'Nova cobrança' : 'Novo aluno'}
          </button>
        </div>
      </div>
      {uid && (
        <DirectReceipts billing={billing} names={names} bills={bills} flush={flush} refresh={refresh} />
      )}
      <div className="between period">
        <label className="inline">
          <CalendarDays size={17} />
          Vencimento
          <select aria-label="Mês de vencimento" value={period} onChange={(e) => setPeriod(e.target.value)}>
            <option value="">Todos os meses</option>
            {periods.map((m) => (
              <option key={m} value={m}>
                {formatPeriod.format(new Date(m + '-01T12:00:00'))}
              </option>
            ))}
          </select>
        </label>
        <small>Os valores são agrupados por vencimento.</small>
      </div>
      <div className="metricGrid values">
        {summary('Recebida', <BadgeCheck />)}
        {summary('A receber', <CalendarDays />)}
        {summary('Em atraso', <AlertCircle />)}
      </div>
      <section className="card manageTable">
        <div className="tableToolbar">
          <div className="inline">
            <h3>Cobranças</h3>
            {filter !== 'Todas' && (
              <button onClick={() => status('Todas')} className="statusFilter">
                {filter}
                <X size={13} />
              </button>
            )}
          </div>
          <SearchBox placeholder="Buscar aluno ou plano..." value={q} onChange={search} />
        </div>
        <div className="financeGrid tableLabels">
          <span>Aluno e plano</span>
          <span>Vencimento</span>
          <span>Valor</span>
          <span>Situação</span>
          <span>Ações</span>
        </div>
        {visible.map((t) => {
          const { student: s, invoice: i } = t
          const name = names.get(s.id)!
          return (
            <div className="financeGrid managementRow" key={s.id + '/' + i.id}>
              <StudentLabel s={s} name={name} subtitle={i.plan} />
              <div className="doubleInfo">
                <small>Vencimento</small>
                <b>{formatDate(i.due)}</b>
              </div>
              <div className="doubleInfo">
                <small>Valor</small>
                <b>{money(i.amount)}</b>
              </div>
              <div className="doubleInfo">
                <b
                  className={
                    'billStatus ' + (i.paid ? 'paid' : t.status === 'Em atraso' ? 'late' : 'pending')
                  }
                >
                  {t.status}
                </b>
                {i.paid && <span>em {formatDate(i.paid)}</span>}
              </div>
              <div className="recordButtons">
                {!i.paid && (
                  <>
                    <button
                      className="btn"
                      aria-label={name !== s.name ? 'Dar baixa de ' + name : undefined}
                      onClick={() => open({ type: 'settle', target: t })}
                    >
                      <Check />
                      Dar baixa
                    </button>
                    <button
                      className="icon"
                      aria-label={'Lembrar ' + name}
                      title="Preparar lembrete"
                      onClick={() => open({ type: 'contact', target: t })}
                    >
                      <MessageCircle />
                    </button>
                  </>
                )}
                <Menu title={'Opções da cobrança de ' + name} items={options(t)}>
                  <Ellipsis />
                </Menu>
              </div>
            </div>
          )
        })}
        {!visible.length && (
          <div className="empty">
            <HandCoins size={32} />
            <strong>
              {bills.length ? 'Nenhuma cobrança neste filtro' : 'Registre sua primeira cobrança'}
            </strong>
            <p>
              {bills.length
                ? 'Tente outro período ou situação.'
                : 'Informe o plano, o valor e a data de vencimento para acompanhar os recebimentos.'}
            </p>
            <button
              className="textBtn"
              onClick={() => {
                if (bills.length) {
                  setPeriod('')
                  status('Todas')
                  search('')
                } else if (!data.students.length) create()
                else open({ type: 'new' })
              }}
            >
              {bills.length
                ? 'Limpar filtros'
                : data.students.length
                  ? 'Criar cobrança'
                  : 'Cadastrar aluno'}
            </button>
          </div>
        )}
      </section>
      {task?.type === 'payment' && (
        <Modal title="Dados de pagamento" close={close}>
          <Form
            close={close}
            save="Salvar dados"
            submit={async (f) => {
              const value = val(f, 'value')
              if (method === 'url' && value && !/^https:\/\//i.test(value))
                throw new Error('Informe um endereço HTTPS.')
              await save(
                { ...data, payment: value ? { method, value } : undefined },
                value ? 'Dados de pagamento salvos' : 'Dados removidos',
              )
            }}
          >
            <label className="formLabel">
              Como você recebe?
              <select value={method} onChange={(e) => setMethod(e.target.value as 'pix' | 'url')}>
                <option value="pix">Pix direto</option>
                <option value="url">Link de pagamento próprio</option>
              </select>
            </label>
            <Field
              key={method}
              label={method === 'pix' ? 'Chave Pix' : 'Link de pagamento'}
              type={method === 'pix' ? 'text' : 'url'}
              placeholder={method === 'pix' ? 'Informe sua chave' : 'https://'}
              value={payment?.method === method ? payment.value : ''}
              name="value"
              required={false}
              max={method === 'pix' ? 100 : 500}
            />
            <p className="notice">
              Este dado entra no texto dos lembretes de cobrança. Deixe o campo vazio para removê-lo. O
              PersonalMax não recebe dinheiro nem confirma transferências.
            </p>
          </Form>
        </Modal>
      )}
      {task && ['new', 'edit', 'duplicate'].includes(task.type) && (
        <Modal
          title={
            task.type === 'edit'
              ? 'Editar cobrança'
              : task.type === 'duplicate'
                ? 'Repetir cobrança'
                : 'Nova cobrança'
          }
          close={close}
        >
          <Form
            close={close}
            save={task.type === 'edit' ? 'Salvar alterações' : 'Salvar cobrança'}
            submit={async (f) => {
              const amount = toCents(val(f, 'amount')),
                student = target?.student || data.students.find((s) => s.id === f.get('student'))
              if (!student) throw new Error('Escolha o aluno.')
              if (!amount) throw new Error('Informe um valor positivo em reais, como 150,00.')
              const rows = student.invoices || [],
                invoice: Invoice = {
                  id: task.type === 'edit' ? current!.id : id(),
                  plan: val(f, 'plan'),
                  amount,
                  due: val(f, 'due'),
                  paid: '',
                }
              if (
                rows.some(
                  (i) =>
                    i.id !== invoice.id &&
                    i.due === invoice.due &&
                    i.amount === amount &&
                    clean(i.plan) === clean(invoice.plan),
                )
              )
                throw new Error('Já existe uma cobrança desse plano com o mesmo valor e vencimento.')
              await commit(
                student,
                task.type === 'edit'
                  ? rows.map((i) => (i.id === invoice.id ? invoice : i))
                  : [...rows, invoice],
                'Cobrança salva',
              )
              status('Todas')
              search('')
              setPeriod('')
            }}
          >
            {target ? (
              <StudentLabel s={target.student} name={names.get(target.student.id)} />
            ) : (
              <label className="formLabel">
                Aluno
                <select name="student" required defaultValue="">
                  <option value="" disabled>
                    Selecione o aluno
                  </option>
                  {data.students.map((s) => (
                    <option value={s.id} key={s.id}>
                      {names.get(s.id)}
                    </option>
                  ))}
                </select>
              </label>
            )}
            <Field
              label="Plano ou serviço"
              name="plan"
              value={current?.plan}
              placeholder="Ex. Consultoria mensal"
            />
            <div className="pair">
              <label className="formLabel">
                Valor (R$)
                <input
                  required
                  name="amount"
                  defaultValue={current ? (current.amount / 100).toFixed(2).replace('.', ',') : ''}
                  placeholder="0,00"
                  inputMode="decimal"
                  maxLength={15}
                />
              </label>
              <Field
                label="Vencimento"
                name="due"
                type="date"
                value={
                  current ? (task.type === 'duplicate' ? nextMonth(current.due) : current.due) : today()
                }
              />
            </div>
            <p className="notice">
              A cobrança será registrada apenas no seu controle. Nenhuma mensagem será enviada.
            </p>
          </Form>
        </Modal>
      )}
      {target && task.type === 'contact' && (
        <Contact
          data={data}
          s={target.student}
          name={names.get(target.student.id)}
          bill={target.invoice}
          close={close}
        />
      )}
      {target && (task.type === 'settle' || task.type === 'remove') && (
        <Modal
          title={
            task.type === 'remove'
              ? 'Excluir cobrança?'
              : current!.paid
                ? 'Desfazer recebimento?'
                : 'Registrar recebimento'
          }
          close={close}
        >
          <Form
            close={close}
            save={
              task.type === 'remove'
                ? 'Confirmar exclusão'
                : current!.paid
                  ? 'Reabrir cobrança'
                  : 'Confirmar recebimento'
            }
            submit={async (f) => {
              const i = target.invoice
              const rows = target.student.invoices || []
              if (task.type === 'remove')
                await commit(
                  target.student,
                  rows.filter((r) => r.id !== i.id),
                  'Cobrança excluída',
                )
              else
                await commit(
                  target.student,
                  rows.map((r) => (r.id === i.id ? { ...r, paid: i.paid ? '' : val(f, 'paid') } : r)),
                  i.paid ? 'Cobrança reaberta' : 'Recebimento registrado',
                )
              status('Todas')
            }}
          >
            <StudentLabel s={target.student} name={names.get(target.student.id)} subtitle={current!.plan} />
            <div className="notice between">
              <span>Vencimento em {formatDate(current!.due)}</span>
              <strong>{money(current!.amount)}</strong>
            </div>
            {task.type === 'remove' ? (
              <p>Esta exclusão é permanente e não altera o acesso ao treino.</p>
            ) : current!.paid ? (
              <p>A cobrança voltará a aparecer como pendente. Nenhum valor será transferido.</p>
            ) : (
              <>
                <label className="formLabel">
                  Data do recebimento
                  <input type="date" name="paid" required max={today()} defaultValue={today()} />
                </label>
                <small>Confirme somente depois de conferir o recebimento na sua conta.</small>
              </>
            )}
          </Form>
        </Modal>
      )}
    </div>
  )
}
