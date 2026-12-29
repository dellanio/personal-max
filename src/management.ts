import { formatDate, today, type Home, type Student, type Workspace } from './model.ts'
export type Section = 'agenda' | 'evolucao' | 'acompanhamento' | 'financeiro' | 'marca' | 'equipe'
export type BrandSettings = {
  name: string
  logo: string
  color: string
  slug: string
  hideCredit: boolean
  enabled: boolean
}
export type Invoice = { id: string; plan: string; amount: number; due: string; paid: string }
export type Payment = { method: 'pix' | 'url'; value: string }
export const defaultBrand: BrandSettings = {
  enabled: false,
  name: '',
  logo: '',
  slug: '',
  color: '#ff672f',
  hideCredit: false,
}
export const money = (cents: number) =>
  new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(cents / 100)
export function toCents(input: string) {
  const raw = input.trim().replace(/^R\$\s*/, '')
  if (!/^(?:\d{1,7}|\d{1,3}(?:\.\d{3}){1,2})(?:,\d{1,2})?$/.test(raw) && !/^\d{1,7}\.\d{1,2}$/.test(raw))
    return 0
  const price = /^\d+\.\d{1,2}$/.test(raw) ? raw.replace('.', ',') : raw.replaceAll('.', '')
  const [reais, centavos = '0'] = price.split(',')
  const result = Number(reais) * 100 + Number(centavos.padEnd(2, '0'))
  return result <= 999999999 ? result : 0
}
export function nextMonth(date: string) {
  const [y, m, d] = date.split('-').map(Number)
  return today(new Date(y, m, Math.min(d, new Date(y, m + 1, 0).getDate())))
}
export function whatsappNumber(input: string) {
  const n = input.replace(/[\s()+-]/g, '')
  if (!n) return ''
  if (/^[1-9]\d[2-9]\d{7,8}$/.test(n)) return '55' + n
  if (/^55[1-9]\d[2-9]\d{7,8}$/.test(n)) return n
  throw new Error('Confira o WhatsApp. Informe o DDD e o número brasileiro.')
}
export function billStatus(b: Invoice, day = today()) {
  return b.paid ? 'Recebida' : b.due < day ? 'Em atraso' : 'A receber'
}
export function collectBills(data: Workspace, day = today()) {
  return data.students
    .flatMap((s) =>
      (s.invoices || []).map((invoice) => ({ student: s, invoice, status: billStatus(invoice, day) })),
    )
    .sort((a, b) => a.invoice.due.localeCompare(b.invoice.due))
}
export function followUps(data: Workspace, home: Pick<Home, 'events' | 'logs' | 'links'>, day = today()) {
  const latest = new Map<string, string>(),
    first = new Map<string, string>()
  const published = new Set(home.links.map((l) => l.student))
  for (const l of home.logs) if (l.date > (latest.get(l.student) || '')) latest.set(l.student, l.date)
  for (const e of home.events)
    if (e.kind === 'Publicação' && published.has(e.student)) {
      const date = today(new Date(e.created))
      if (!first.has(e.student) || date < first.get(e.student)!) first.set(e.student, date)
    }
  const delta = (date: string) => (Date.parse(date) - Date.parse(day)) / 86400000
  return data.students
    .map((student) => {
      const last = [student.last, latest.get(student.id) || ''].sort()[1]
      const since = last || first.get(student.id)
      const hasPlan =
        student.weeks.some((w) => w.blocks.some((b) => b.rows.length)) || published.has(student.id)
      const gap = since ? -delta(since) : 0
      const due = student.expires ? delta(student.expires) : Infinity
      const absent = hasPlan && !!since && gap >= (data.inactiveDays ?? 7)
      const expiring = hasPlan && due <= 7
      const deferred = !!student.snooze && student.snooze > day
      return { student, last, gap, absent, due, expiring, deferred, hasPlan }
    })
    .sort(
      (a, b) =>
        Number(a.deferred) - Number(b.deferred) ||
        Number(b.absent || b.expiring) - Number(a.absent || a.expiring) ||
        a.due - b.due ||
        b.gap - a.gap ||
        a.student.name.localeCompare(b.student.name, 'pt-BR'),
    )
}
export function reminder(student: Student, invoice?: Invoice, method?: Payment) {
  const greeting = 'Olá, ' + student.name.split(' ')[0] + '! Tudo bem?'
  if (invoice)
    return [
      greeting,
      'Lembrete do plano ' +
        invoice.plan +
        ' no valor de ' +
        money(invoice.amount) +
        ', com vencimento em ' +
        formatDate(invoice.due) +
        '.',
      method?.value
        ? (method.method === 'pix' ? 'Minha chave Pix é ' : 'Você pode pagar pelo link ') + method.value
        : '',
      'Se já pagou, pode desconsiderar esta mensagem.',
    ]
      .filter(Boolean)
      .join('\n\n')
  return (
    greeting + ' Como estão os treinos? Podemos conversar sobre sua rotina e ajustar a ficha se precisar.'
  )
}
