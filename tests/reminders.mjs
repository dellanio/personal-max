import assert from 'node:assert/strict'
import { chromium } from 'playwright'
import { randomBytes } from 'node:crypto'
import { generateVAPIDKeys } from 'web-push'
import { seed } from '../server/seed.ts'
import { client, launch } from './fixture.ts'
import { mailbox } from './mailbox.mjs'

const smtp = await mailbox()
const vapid = generateVAPIDKeys()
const { url, stop } = await launch(4013, {
  ...smtp.env,
  PORTAL_PROXY_IP: '',
  VAPID_SUBJECT: 'mailto:teste@example.org',
  VAPID_PUBLIC_KEY: vapid.publicKey,
  VAPID_PRIVATE_KEY: vapid.privateKey,
})
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM || '/usr/bin/chromium' })
const page = await browser.newPage({
  locale: 'pt-BR',
  timezoneId: 'America/Sao_Paulo',
  viewport: { width: 390, height: 860 },
})
const errors = []
page.on('pageerror', (error) => errors.push(error.message))
page.setDefaultTimeout(5000)
const button = (name) => page.getByRole('button', { name, exact: true })
const request = async (path, data, method = data ? 'POST' : 'GET') => {
  const result = await page.request.fetch(url + '/api/' + path, {
    method,
    data,
    headers: { 'X-Personal-Max': '1' },
  })
  assert.equal(result.status(), 200, path)
  return result.json()
}
try {
  const owner = client(url)
  await owner('register', { name: 'Alice', email: 'professora@example.org', password: 'Teste aviso local' })
  const { workspaceId, revision } = await owner('workspace')
  const data = seed(true)
  const student = data.students[0].id
  await owner('workspace', { workspaceId, data, revision }, 200, 'PUT')
  const local = new Date(Date.now() + 40 * 60000).toISOString().slice(0, 16)
  const event = (
    await owner('calendar/' + workspaceId, { student, member: null, zone: 'UTC', local, minutes: 35 })
  ).events[0]
  const email = 'aluna@example.org'
  const { invite, id: binding } = await owner('student-access/' + workspaceId + '/' + student, {
    previous: null,
    email,
  })
  await request('portal/code', { email, invite })
  await request('portal/confirm', { email, invite, code: await smtp.code(0, email) })
  await page.addInitScript(() => {
    window.asked = 0
    Object.defineProperty(Notification, 'permission', {
      configurable: true,
      get: () => (window.asked ? 'denied' : 'default'),
    })
    Notification.requestPermission = async () => {
      window.asked++
      return 'denied'
    }
    // Mesmo se o formulário tentar prosseguir após a recusa, não usar provedor real.
    PushManager.prototype.subscribe = async () => {
      throw Error('Inscrição indevida após recusa')
    }
  })
  const path = 'portal/reminders'
  const query = path + '?binding=' + binding
  const firstRead = Promise.withResolvers()
  await page.route(
    '**/api/portal/reminders?*',
    async (route) => {
      await firstRead.promise
      await route.fulfill({ status: 200, contentType: 'application/json', body: '{"revision":' })
    },
    { times: 1 },
  )
  await page.clock.install()
  await page.goto(url + '/portal')
  await page.locator('.portalAppointments li').waitFor()
  const open = button('Lembretes')
  assert.equal(await open.count(), 1, 'O portal deve oferecer preferências de lembretes')
  await open.press('Enter')
  await page.getByText('Carregando lembretes…').waitFor()
  firstRead.resolve()
  await page
    .getByRole('alert')
    .filter({ hasText: /chegou incompleta/ })
    .waitFor()
  assert.equal(await page.locator('.portalAppointments li').count(), 1)
  await button('Recarregar lembretes').click()
  await open.focus()
  const internal = page.getByRole('checkbox', { name: 'Avisos no portal' })
  const push = page.getByLabel('Web Push neste aparelho')
  await internal.waitFor()
  await page.keyboard.press('Tab')
  assert.ok(await internal.evaluate((node) => node === document.activeElement))
  assert.equal(await page.evaluate(() => window.asked), 0)
  assert.equal(await internal.isChecked(), false)
  assert.equal(await push.isChecked(), false)
  const submit = button('Salvar lembretes')
  await internal.press('Space')
  await push.check()
  await page.getByLabel('Fim do silêncio').fill('22:00')
  await page.getByLabel('Fuso horário').selectOption('America/Sao_Paulo')
  for (const width of [320, 365, 390, 571, 768, 920, 1024, 1440]) {
    await page.setViewportSize({ width, height: 920 })
    await page.evaluate(() => document.fonts.ready)
    assert.ok(
      await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1),
      'Largura ' + width,
    )
    assert.ok(await submit.evaluate((node) => node.getBoundingClientRect().height >= 48))
    assert.ok(
      await page.getByLabel('Fuso horário').evaluate((node) => node.clientWidth >= 220),
      'Fuso legível em ' + width,
    )
    if (width === 320 || width === 1440)
      await page.screenshot({
        path: 'test-results/reminders-' + width + '.png',
        fullPage: true,
        animations: 'disabled',
      })
  }
  assert.equal(await page.evaluate(() => window.asked), 0)
  await submit.press('Enter')
  await page.getByText(/Permissão recusada/).waitFor()
  assert.equal(await page.evaluate(() => window.asked), 1)
  assert.equal(await push.isChecked(), false)
  await page.getByText(/Sua aula começa/).waitFor()
  const saved = await request(query)
  assert.equal(saved.internal, true)
  assert.equal(saved.push, false)
  assert.equal(saved.notices.length, 1)
  assert.equal(await page.locator('.portalAppointments li').count(), 1)
  await page.getByLabel('Aulas', { exact: true }).uncheck()
  await page.getByLabel('Vencimentos', { exact: true }).uncheck()
  await submit.click()
  await page
    .getByRole('alert')
    .filter({ hasText: /Selecione/ })
    .waitFor()
  await page.getByLabel('Aulas', { exact: true }).check()
  await request(
    path,
    {
      binding,
      revision: saved.revision,
      zone: 'UTC',
      quietStart: '22:00',
      quietEnd: '22:00',
      lessons: true,
      invoices: false,
      internal: true,
      subscription: null,
    },
    'PUT',
  )
  await submit.click()
  await page
    .getByRole('alert')
    .filter({ hasText: /mudaram/ })
    .waitFor()
  await button('Recarregar lembretes').click()
  await page.waitForFunction(() => document.querySelector('.portalReminders select')?.value === 'UTC')
  // A resposta dos lembretes pode levar mais que o intervalo de 15 s da agenda.
  const delayed = '**/api/portal/reminders?*'
  const slow = Promise.withResolvers()
  const followUp = Promise.withResolvers()
  const started = Promise.withResolvers()
  let reads = 0
  await page.route(delayed, async (route) => {
    const index = ++reads
    const response = await route.fetch()
    if (index === 1) started.resolve()
    await (index === 1 ? slow : followUp).promise
    await route.fulfill({ response })
  })
  const changeZone = async (zone) =>
    request(
      path,
      {
        binding,
        revision: (await request(query)).revision,
        zone,
        quietStart: '22:00',
        quietEnd: '22:00',
        lessons: true,
        invoices: false,
        internal: true,
        subscription: null,
      },
      'PUT',
    )
  await changeZone('America/Fortaleza')
  await button('Atualizar portal').click()
  await started.promise
  await owner(
    'calendar/' + workspaceId + '/' + event.id,
    { action: 'cancel', scope: 'one', revision: event.revision },
    200,
    'PATCH',
  )
  await changeZone('America/Recife')
  await page.clock.fastForward(16000)
  await page.getByText('Nenhuma aula agendada.').waitFor()
  assert.equal(await page.getByText(/Sua aula começa/).count(), 0, 'A agenda já recebeu o cancelamento')
  assert.equal(reads, 1, 'A atualização da agenda não interrompe a consulta dos lembretes')
  slow.resolve()
  const zone = page.getByLabel('Fuso horário')
  await page.waitForFunction(
    () => document.querySelector('.portalReminders select')?.value === 'America/Fortaleza',
  )
  assert.equal(await page.getByText(/Sua aula começa/).count(), 0, 'A resposta atrasada não reativa a aula')
  followUp.resolve()
  await page.waitForFunction(
    () => document.querySelector('.portalReminders select')?.value === 'America/Recife',
  )
  assert.equal(reads, 2)
  await page.unroute(delayed)

  // Uma leitura travada vence e o painel permite tentar novamente.
  const stalled = Promise.withResolvers()
  await page.route(delayed, () => stalled.promise, { times: 2 })
  const waiting = page.waitForRequest((req) => req.url().includes(query))
  await button('Atualizar portal').click()
  await waiting
  const retry = page.waitForRequest((req) => req.url().includes(query))
  await page.clock.fastForward(31000)
  await retry
  await button('Recarregar lembretes').click()
  stalled.resolve()
  await zone.waitFor()
  assert.equal(await zone.inputValue(), 'America/Recife')
  // Só criar uma inscrição simulada depois de cancelar o único evento.
  await page.evaluate(
    async (keys) => {
      await navigator.serviceWorker.ready
      Object.defineProperty(Notification, 'permission', { value: 'granted' })
      PushManager.prototype.getSubscription = async () => null
      PushManager.prototype.subscribe = async ({ userVisibleOnly, applicationServerKey }) => {
        if (!userVisibleOnly || applicationServerKey.length !== 65) throw Error('Inscrição inválida')
        return {
          toJSON: () => ({ endpoint: 'https://web.push.apple.com/identificador-local-de-teste', keys }),
        }
      }
    },
    { p256dh: generateVAPIDKeys().publicKey, auth: randomBytes(16).toString('base64url') },
  )
  // Uma consulta anterior à gravação não pode restaurar as preferências antigas.
  const previous = Promise.withResolvers()
  await page.route(delayed, () => previous.promise, { times: 1 })
  const pending = page.waitForRequest((req) => req.url().includes(query))
  await button('Atualizar portal').click()
  const beforeSave = await pending
  const cancelled = page.waitForEvent('requestfailed', (req) => req === beforeSave)
  await push.check()
  await submit.press('Enter')
  await page.getByText('Preferências salvas.').waitFor()
  await cancelled
  previous.resolve()
  assert.equal(await push.isChecked(), true)
  assert.equal((await request(query)).push, true)
  await push.uncheck()
  await submit.press('Enter')
  await page.getByText('Preferências salvas.').waitFor()
  assert.equal((await request(query)).push, false)
  await page.addInitScript(() => {
    delete window.PushManager
  })
  await page.reload()
  await open.click()
  await page.getByText(/não oferece Web Push/).waitFor()
  assert.equal(await push.isDisabled(), true)
  assert.equal(await internal.isChecked(), true)
  await button('Evolução').click()
  await button('Fichas').click()
  await page.getByRole('heading', { name: /Meus treinos/ }).waitFor()
  await page.evaluate(() => navigator.serviceWorker.ready.then(() => true))
  const worker = page.context().serviceWorkers()[0]
  // Exercita o próprio worker construído, sem consultar nenhum serviço externo.
  const events = await worker.evaluate(async () => {
    const realFetch = self.fetch
    const events = []
    const show = self.registration.showNotification
    const open = self.clients.openWindow
    let index = 0
    self.fetch = async (url, options) => {
      if (url !== '/api/portal/reminders/display') return realFetch(url, options)
      events.push([
        url,
        options.method,
        options.credentials,
        options.headers['X-Personal-Max'],
        JSON.parse(options.body),
      ])
      if (index++ === 2) throw new Error('offline')
      return Response.json({ show: index === 1 })
    }
    self.registration.showNotification = async (title, options) => {
      events.push([title, options])
    }
    self.clients.openWindow = async (url) => {
      events.push(url)
    }
    try {
      async function emit(type, fields) {
        let work
        const event = Object.assign(new Event(type), fields, {
          waitUntil: (promise) => {
            work = promise
          },
        })
        self.dispatchEvent(event)
        await work
      }
      await emit('push', { data: { json: () => ({ tag: 'invalida' }) } })
      for (let n = 0; n < 3; n++)
        await emit('push', {
          data: {
            json: () => ({ tag: 'a'.repeat(22), body: 'Privado', url: 'https://invalido.example.org' }),
          },
        })
      await emit('notificationclick', {
        notification: {
          tag: 'pm-reminder-' + 'a'.repeat(22),
          close: () => {},
          data: { url: 'https://invalido.example.org' },
        },
      })
    } finally {
      self.fetch = realFetch
      self.registration.showNotification = show
      self.clients.openWindow = open
    }
    return events
  })
  assert.equal(events.length, 5)
  assert.deepEqual(events[0], [
    '/api/portal/reminders/display',
    'POST',
    'same-origin',
    '1',
    { tag: 'a'.repeat(22) },
  ])
  assert.equal(events[1][1].tag, 'pm-reminder-' + 'a'.repeat(22))
  assert.equal(events.at(-1), '/portal')
  assert.doesNotMatch(JSON.stringify(events), /Privado|invalido.example.org/)
  // O cartão da agenda mostra dez itens, mas a janela de aviso cobre uma hora inteira.
  const start = Date.now() + 3 * 60000
  for (let i = 0; i < 11; i++) {
    const local = new Date(start + i * 5 * 60000).toISOString().slice(0, 16)
    await owner('calendar/' + workspaceId, { student, member: null, zone: 'UTC', local, minutes: 5 })
  }
  assert.equal((await request(query)).notices.length, 11)
  const updated = page.waitForResponse((r) => r.url().includes(query))
  await button('Atualizar portal').click()
  await updated
  const notices = page.getByText(/Sua aula começa/)
  await notices.nth(9).waitFor()
  assert.equal(await page.locator('.portalAppointments li').count(), 10)
  assert.equal(await notices.count(), 11)
  await button('Sair').press('Enter')
  await page.getByLabel('Seu e-mail').waitFor()
  assert.equal(await open.count(), 0)
  assert.deepEqual(errors, [])
  console.log(
    'OK · lembretes, recusa, silêncio, conflito, cancelamento, sem suporte, worker, teclado e larguras de 320 a 1440 px',
  )
} finally {
  await browser.close()
  await stop()
  await smtp.stop()
}
