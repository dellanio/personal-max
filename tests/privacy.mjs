import assert from 'node:assert/strict'
import { chromium } from 'playwright'
import { readFileSync } from 'node:fs'
import { unzipSync, strFromU8 } from 'fflate'
import { mailbox } from './mailbox.mjs'
import { launch } from './fixture.ts'
import { seed } from '../server/seed.ts'

const recipient = await mailbox()
const { url, stop } = await launch(3927, recipient.env)
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM || '/usr/bin/chromium' })
const p = await browser.newPage({ viewport: { width: 1360, height: 960 }, locale: 'pt-BR' })
p.setDefaultTimeout(8500)
const errors = []
p.on('pageerror', (e) => errors.push(e))
const click = (name, root = p) => root.getByRole('button', { name, exact: true }).first().click()
const modal = p.getByRole('dialog').last()
const fill = (key, value) => modal.locator('[name="' + key + '"]').fill(value)
const view = (width) => p.setViewportSize({ width, height: width <= 600 ? 800 : 960 })
const shot = async (name) => {
  await p.evaluate(() => document.fonts.ready)
  await p.screenshot({ path: 'test-results/' + name + '.png' })
}
async function fit() {
  for (const width of [320, 375, 390, 768, 1360]) {
    await view(width)
    assert.ok(await modal.evaluate((d) => d.scrollWidth <= d.clientWidth + 1), 'Largura ' + width)
  }
}
async function privacy() {
  await click('Minha conta')
  await click('Privacidade e dados')
  await modal.locator('.privacyHeader').waitFor()
}
const email = 'rafael@example.com',
  password = 'senha de teste original',
  newPassword = 'senha de teste renovada'
const headers = { 'X-Personal-Max': '1' }
const request = (path, data) => p.request.post(url + '/api/' + path, { data, headers })
try {
  const { code: original } = await (
    await request('register', { email, password, name: 'Rafael Mendes' })
  ).json()
  const home = await (await p.request.get(url + '/api/workspace')).json()
  const data = seed(true)
  const owner = home.workspaceId
  const result = await p.request.put(url + '/api/workspace', {
    headers,
    data: { workspaceId: owner, revision: 1, data },
  })
  assert.equal(result.status(), 200)
  const lesson = await request('calendar/' + owner, {
    student: data.students[0].id,
    member: null,
    local: '2038-01-01T15:00',
    minutes: 45,
    zone: 'UTC',
  })
  assert.equal(lesson.status(), 200)
  await request('assessments/' + owner + '/' + data.students[0].id, {
    date: '2026-01-14',
    values: { weight: 66 },
    routine: '',
    notes: '',
    limits: '',
    method: '',
  })
  let publicToken
  for (const s of data.students.slice(0, 3)) {
    const pub = await request('publication/publish', {
      workspaceId: owner,
      revision: 2,
      student: s.id,
      block: s.weeks[0].blocks[0].id,
      previous: 0,
    })
    assert.equal(pub.status(), 200)
    publicToken = (await pub.json()).token
  }
  const student = await browser.newPage({ viewport: { width: 390, height: 844 } })
  student.setDefaultTimeout(6500)
  await student.goto(url + '/t/' + publicToken)
  await click('Privacidade', student)
  await student.getByText(/Quem tiver este link/).waitFor()
  await student.screenshot({ path: 'test-results/privacidade-aluno.png' })
  const cached = () =>
    student.evaluate((token) => localStorage.getItem('personalmax:v2:' + token), publicToken)
  const counters = () =>
    student.evaluate(async () => {
      const db = await new Promise((resolve, reject) => {
        const req = indexedDB.open('personalmax-copy')
        req.onsuccess = () => resolve(req.result)
        req.onerror = () => reject(req.error)
      })
      try {
        const tx = db.transaction('revisions')
        const store = tx.objectStore('revisions')
        const keys = store.getAllKeys()
        const values = store.getAll()
        await new Promise((resolve, reject) => {
          tx.oncomplete = resolve
          tx.onabort = () => reject(tx.error)
        })
        return { stores: [...db.objectStoreNames], keys: keys.result, values: values.result }
      } finally {
        db.close()
      }
    })
  const { copyRevision } = JSON.parse(await cached())
  assert.match(copyRevision.id, /^[0-9a-f-]{36}$/)
  assert.ok(Number.isSafeInteger(copyRevision.version) && copyRevision.version > 0)
  assert.deepEqual(await counters(), {
    stores: ['revisions'],
    keys: [copyRevision.id],
    values: [copyRevision.version],
  })
  await click('Remover cópia deste aparelho', student)
  await student.getByText(/A cópia da ficha foi removida/).waitFor()
  assert.equal(
    await student.evaluate((token) => localStorage.getItem('personalmax:' + token), publicToken),
    null,
  )
  assert.equal(await cached(), null)
  assert.deepEqual(await counters(), { stores: ['revisions'], keys: [], values: [] })
  await click('Abrir ficha novamente', student)
  await student.getByText('Iniciar treino', { exact: true }).waitFor()
  await student.close()
  // Restricted browsers still need to work when only localStorage and Web Locks are available.
  const restricted = await browser.newPage()
  await restricted.addInitScript(() => {
    Object.defineProperty(window, 'indexedDB', {
      get() {
        throw new DOMException('Armazenamento indisponível', 'SecurityError')
      },
    })
  })
  await restricted.goto(url + '/t/' + publicToken)
  await click('Iniciar treino', restricted)
  await restricted.waitForFunction(
    (token) => !!JSON.parse(localStorage.getItem('personalmax:v2:' + token))?.progress?.id,
    publicToken,
  )
  await restricted.close()
  await p.goto(url)
  await privacy()
  await fit()
  await modal.getByText('Confirmar e-mail', { exact: true }).click()
  await click('Enviar código')
  await modal.getByText(/Código enviado/).waitFor()
  const first = await recipient.code(0, email)
  assert.equal((await request('mail/verify', { workspaceId: owner })).status(), 429)
  const wrong = first === '11111111' ? '22222222' : '11111111'
  await fill('code', wrong)
  await click('Confirmar e-mail', modal)
  await modal.getByText(/Código inválido/).waitFor()
  await fill('code', first)
  await click('Confirmar e-mail', modal)
  await modal.locator('.privacySuccess').waitFor()
  assert.equal((await request('mail/verify', { workspaceId: owner, code: first })).status(), 409)
  await click('Fechar', modal)
  await privacy()
  await shot('privacidade')
  await view(390)
  await shot('privacidade-celular')
  await modal.getByText('Exportar dados', { exact: true }).click()
  await modal.locator('select').selectOption('@account')
  assert.match(await modal.innerText(), /agenda-professor\.json/)
  await modal.locator('select').selectOption(data.students[0].id)
  assert.match(await modal.innerText(), /agenda\.json/)
  assert.match(await modal.innerText(), /lembretes\.json/)
  assert.doesNotMatch(await modal.innerText(), /agenda-professor\.json/)
  await fit()
  await shot('exportar')
  await fill('current', password)
  const [download] = await Promise.all([p.waitForEvent('download'), click('Baixar ZIP')])
  const zip = unzipSync(readFileSync(await download.path()))
  assert.equal(JSON.parse(strFromU8(zip['aluno.json'])).name, 'Ana Carvalho')
  assert.ok(!zip['conta.json'])
  assert.equal(JSON.parse(strFromU8(zip['agenda.json'])).length, 1)
  assert.ok(zip['lembretes.json'])
  assert.ok(!zip['agenda-professor.json'])
  await modal.getByText(/Download iniciado/).waitFor()
  await click('Fechar', modal)
  await click('Minha conta')
  await Promise.all([p.waitForEvent('load'), click('Sair')])
  await click('Minha conta')
  await click('Entrar')
  await click('Esqueci minha senha')
  await click('Recuperar por e-mail')
  assert.equal((await request('mail/request', { email: 'ausente@example.com' })).status(), 200)
  await fill('email', email)
  await click('Enviar código')
  const reset = await recipient.code(1, email)
  await fill('code', reset)
  await fill('password', newPassword)
  await fill('confirm', newPassword)
  await click('Redefinir senha')
  await p.getByText('Guarde seu código', { exact: true }).waitFor()
  assert.notEqual(await p.getByLabel('Código de recuperação').inputValue(), original)
  await Promise.all([p.waitForEvent('load'), click('Já guardei o código')])
  assert.equal((await request('mail/recover', { email, code: reset, password })).status(), 400)
  assert.equal((await request('recover', { email, code: original, password })).status(), 401)
  await privacy()
  await click('Excluir conta')
  assert.match(await modal.locator('.privacyTotals').innerText(), /1 aula da sua agenda/)
  assert.match(await modal.innerText(), /outros estúdios/)
  await fit()
  await click('Cancelar')
  await click('Excluir conta')
  await view(375)
  await fill('email', email)
  await fill('current', newPassword)
  await modal.locator('[name=agree]').check()
  await click('Excluir definitivamente')
  await modal.getByText('Conta excluída', { exact: true }).waitFor()
  assert.equal(await (await p.request.get(url + '/api/workspace')).json(), null)
  assert.equal(recipient.messages.length, 2)
  assert.deepEqual(errors, [])
  console.log(
    'Privacidade, download por aluno, confirmação e recuperação via SMTP local com STARTTLS, exclusão no celular OK',
  )
} finally {
  await browser.close()
  await stop()
  await recipient.stop()
}
