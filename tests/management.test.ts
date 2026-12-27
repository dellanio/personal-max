import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  followUps,
  nextMonth,
  collectBills,
  toCents,
  whatsappNumber,
  reminder,
  billStatus,
  defaultBrand,
} from '../src/management.ts'
import { seed } from '../server/seed.ts'
import { workspace } from '../server/schema.ts'
import { id, snapshot, type Home, type RecordLog } from '../src/model.ts'
import { catalog } from '../src/catalog.ts'
import { themeColor } from '../src/brand.ts'

test('Converte moeda pt-BR em centavos, sem aceitar valores negativos ou separadores inválidos', () => {
  for (const [source, amount] of Object.entries({
    'R$ 1.239,99': 123999,
    '1200': 120000,
    '10,1': 1010,
    '0,01': 1,
    '89.90': 8990,
    '1.100': 110000,
    '0': 0,
    '-20': 0,
    '10,234': 0,
    '1,2,3': 0,
    '1.00.00': 0,
    '10000000': 0,
  })) {
    assert.equal(toCents(source), amount, source)
  }
})
test('Vencimentos no fim do mês consideram ano bissexto e virada de ano', () => {
  assert.equal(nextMonth('2024-01-31'), '2024-02-29')
  assert.equal(nextMonth('2025-01-31'), '2025-02-28')
  assert.equal(nextMonth('2025-12-30'), '2026-01-30')
  const invoice = { plan: 'Aula', id: id(), amount: 300, due: '2026-02-23', paid: '' }
  assert.equal(billStatus(invoice, invoice.due), 'A receber')
  assert.equal(billStatus(invoice, '2026-02-24'), 'Em atraso')
  assert.equal(billStatus({ ...invoice, paid: '2026-02-24' }, '2026-02-25'), 'Recebida')
})
test('Regras de inatividade respeitam a primeira publicação, treino recente e adiamento', () => {
  const data = seed(true),
    student = data.students[0]
  data.students = [student]
  student.last = ''
  student.expires = ''
  const h: Pick<Home, 'links' | 'logs' | 'events'> = { links: [], events: [], logs: [] }
  const check = () => followUps(data, h, '2026-02-18')[0]
  assert.equal(check().absent, false)
  const link = {
    student: student.id,
    block: student.weeks[0].blocks[0].id,
    token: 'abc',
    version: 1,
    created: '2026-02-11T12:00:00.000Z',
  }
  h.links = [link]
  h.events = [{ ...link, title: 'Treino', label: 'A', kind: 'Publicação' }]
  assert.equal(check().absent, true)
  student.snooze = '2026-02-19'
  assert.equal(check().deferred, true)
  student.snooze = '2026-02-18'
  assert.equal(check().deferred, false)
  student.expires = '2026-02-25'
  assert.equal(check().expiring, true)
  h.logs = [
    { student: student.id, date: '2026-02-17' } as RecordLog,
    { student: student.id, date: '2026-01-01' } as RecordLog,
  ]
  assert.equal(check().absent, false)
  assert.equal(check().gap, 1)
})
test('Valida cobrança, Pix e endereço de marca. A ficha pública contém somente os dados necessários', () => {
  const data = seed(true),
    student = data.students[0]
  const invoice = { plan: 'Consultoria', id: id(), amount: 34999, due: '2026-03-01', paid: '' }
  data.payment = { method: 'pix', value: 'teste@example.org' }
  data.branding = { ...defaultBrand, name: 'Movimento', slug: 'movimento', enabled: true }
  student.phone = whatsappNumber('+55 (11) 99999-0001')
  student.invoices = [invoice]
  assert.equal(student.phone, '5511999990001')
  assert.throws(() => whatsappNumber('123'))
  assert.match(reminder(student, invoice, data.payment), /teste@example.org/)
  assert.doesNotMatch(reminder(student, undefined, data.payment), /teste@example.org/)
  const saved = workspace.parse(data)
  assert.equal(collectBills(saved).length, 1)
  const sheet = snapshot(saved, student.id, student.weeks[0].blocks[0].id, catalog, 1)
  assert.ok(sheet)
  assert.equal(sheet.branding?.name, 'Movimento')
  assert.doesNotMatch(JSON.stringify(sheet), /phone|payment|invoices|5511999990001|teste@example.org/)
  assert.throws(() => workspace.parse({ ...data, payment: { method: 'url', value: 'http://example.org' } }))
  assert.throws(() => workspace.parse({ ...data, branding: { ...data.branding, slug: 'invalido/slug' } }))
  student.invoices.push(invoice)
  assert.throws(() => workspace.parse(data))
  student.invoices = [{ ...invoice, amount: 12.7 }]
  assert.throws(() => workspace.parse(data))
})
test('Cor da marca mantém o texto legível nos dois temas', () => {
  assert.equal(themeColor('#000000', false).ink, '#ffffff')
  assert.equal(themeColor('#ffffff', true).ink, '#000000')
  assert.notEqual(themeColor('#ffffff', false).text, '#ffffff')
  assert.notEqual(themeColor('#000000', true).text, '#000000')
})
