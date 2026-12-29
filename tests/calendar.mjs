import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { setDefaultCACertificates } from 'node:tls'
import { productionProxy, certificateArgs } from './productionProxy.mjs'
import { mailbox } from './mailbox.mjs'
import { launch } from './fixture.ts'
import { seed } from '../server/seed.ts'
const smtp = await mailbox()
const release = process.argv.includes('--release')
// API requests in this standalone test process only use the local proxy.
if (release) setDefaultCACertificates([smtp.tls.cert.toString()])
const { url, stop } = await (release ? productionProxy(4010, smtp) : launch(4010, smtp.env)).catch(
  async (error) => {
    await smtp.stop()
    throw error
  },
)
const browser = await chromium
  .launch({
    executablePath: process.env.CHROMIUM || '/usr/bin/chromium',
    args: release ? certificateArgs(smtp.tls.cert) : [],
  })
  .catch(async (error) => {
    await stop()
    await smtp.stop()
    throw error
  })
const trainerContext = await browser.newContext({
  locale: 'pt-BR',
  timezoneId: 'America/Sao_Paulo',
  viewport: { width: 1440, height: 930 },
})
const trainer = await trainerContext.newPage()
const pupil = await browser.newPage({
  locale: 'pt-BR',
  timezoneId: 'America/Sao_Paulo',
  viewport: { width: 390, height: 844 },
})
const errors = []
for (const page of [trainer, pupil]) {
  page.setDefaultTimeout(5500)
  page.on('pageerror', (e) => errors.push(e.message))
}
const button = (root, name) => root.getByRole('button', { name, exact: true })
const modal = trainer.getByRole('dialog')
const call = async (root, path, data, method = data ? 'POST' : 'GET') => {
  const res = await root.request.fetch(url + '/api/' + path, {
    method,
    data,
    headers: { 'X-Personal-Max': '1' },
  })
  assert.equal(res.status(), 200)
  if (release) assert.equal(res.headers()['strict-transport-security'], 'max-age=31536000')
  return res.json()
}
async function widths(p, el, key) {
  for (const width of [320, 365, 390, 571, 620, 770, 850, 920, 991, 1024, 1440]) {
    await p.setViewportSize({ width, height: 860 })
    await p.evaluate(() => document.fonts.ready)
    assert.ok(await el.evaluate((node) => node.scrollWidth <= node.clientWidth + 1), key + ' ' + width)
    if (key === 'semana') {
      assert.ok(
        await p
          .locator('.managementHead nav button')
          .evaluateAll((nodes) => nodes.every((n) => n.scrollWidth <= n.clientWidth + 1)),
        'Guias em ' + width,
      )
      assert.ok(
        await button(p, 'Nova aula').evaluate((n) => n.getBoundingClientRect().height >= 48),
        'Botão em ' + width,
      )
    }
    if (width === 320 || width === 1440)
      await p.screenshot({
        path: 'test-results/calendar-' + key + '-' + width + '.png',
        animations: 'disabled',
      })
  }
}
try {
  await call(trainer, 'register', {
    name: 'Roberto',
    email: 'professor@example.org',
    password: 'teste local agenda',
  })
  const { workspaceId, revision } = await call(trainer, 'workspace')
  const data = seed(true)
  data.students[1].name = data.students[0].name
  await call(trainer, 'workspace', { data, workspaceId, revision }, 'PUT')
  const other = await browser.newPage()
  const homonym = 'homonima@example.org'
  const first = await call(trainer, 'student-access/' + workspaceId + '/' + data.students[0].id, {
    email: homonym,
    previous: null,
  })
  await call(other, 'portal/code', { email: homonym, invite: first.invite })
  await call(other, 'portal/confirm', {
    email: homonym,
    invite: first.invite,
    code: await smtp.code(0, homonym),
  })
  const email = 'ana@example.org'
  const access = await call(trainer, 'student-access/' + workspaceId + '/' + data.students[1].id, {
    email,
    previous: null,
  })
  const address = { email, invite: access.invite }
  await call(pupil, 'portal/code', address)
  await call(pupil, 'portal/confirm', { ...address, code: await smtp.code(1, email) })
  await pupil.goto(url + '/portal')
  await pupil.getByText('Nenhuma aula agendada.').waitFor()
  await trainer.goto(url)
  await button(trainer, 'Gestão').click()
  await button(trainer, 'Agenda').press('Enter')
  const opener = button(trainer, 'Nova aula')
  const filter = trainer.getByLabel('Filtrar por aluno')
  const names = ['Ana Carvalho · aluno 1', 'Ana Carvalho · aluno 2']
  await filter.selectOption(data.students[1].id)
  await opener.press('Enter')
  const student = modal.getByRole('combobox', { name: 'Aluno', exact: true })
  assert.equal(await student.inputValue(), data.students[1].id, 'A nova aula deve usar o aluno filtrado')
  assert.deepEqual((await filter.locator('option').allTextContents()).slice(1, 3), names)
  assert.deepEqual((await student.locator('option').allTextContents()).slice(0, 2), names)
  await modal.getByLabel('Data da aula').fill('2030-06-10')
  await modal.getByLabel('Hora de início').fill('09:30')
  await modal.getByLabel('Duração (min)').fill('45')
  await modal.getByLabel('Repetir semanalmente').check()
  await modal.getByLabel('Última data').fill('2030-06-24')
  await widths(trainer, modal, 'editar')
  await button(modal, 'Agendar aula').press('Enter')
  await modal.waitFor({ state: 'hidden' })
  const board = trainer.locator('.calendarBoard')
  const events = board.locator('.dayLessons')
  await events.getByText('09:30 – 10:15', { exact: true }).waitFor()
  assert.ok(await opener.evaluate((el) => el === document.activeElement))
  assert.equal(
    await filter.inputValue(),
    data.students[1].id,
    'O filtro continua ativo para a próxima aula',
  )
  assert.equal(await events.locator('h4').innerText(), names[1])
  assert.equal(await board.locator('.calendarNext strong').first().innerText(), names[1])
  assert.deepEqual((await call(other, 'portal/home')).appointments, [])
  await widths(trainer, trainer.locator('.managementBounds'), 'semana')
  await button(pupil, 'Atualizar portal').click()
  await pupil.getByRole('heading', { name: 'Próximas aulas' }).waitFor()
  await pupil.locator('.portalAppointments li').nth(2).waitFor()
  assert.equal(await pupil.locator('.portalAppointments li').count(), 3)
  await widths(pupil, pupil.locator('.studentPortal'), 'aluno')
  await button(events, 'Confirmar aula').click()
  await events.getByText('Confirmada', { exact: true }).waitFor()
  await button(trainer, 'Próxima semana').click()
  await button(events, 'Remarcar').click()
  await modal.getByLabel('Hora de início').fill('10:30')
  await modal.getByLabel('Esta aula e as próximas').check()
  const items = (await call(trainer, 'calendar/' + workspaceId)).events
  await call(
    trainer,
    'calendar/' + workspaceId + '/' + items[2].id,
    { action: 'confirm', scope: 'one', revision: items[2].revision },
    'PATCH',
  )
  await button(modal, 'Salvar alterações').click()
  await modal.getByRole('alert').filter({ hasText: 'A aula foi alterada' }).waitFor()
  await button(modal, 'Voltar').click()
  await button(events, 'Remarcar').click()
  await modal.getByLabel('Hora de início').fill('10:30')
  await modal.getByLabel('Esta aula e as próximas').check()
  await button(modal, 'Salvar alterações').click()
  await modal.waitFor({ state: 'hidden' })
  await events.getByText('10:30 – 11:15', { exact: true }).waitFor()
  await button(events, 'Cancelar aula').click()
  assert.equal(await modal.locator('p b').innerText(), names[1])
  await button(modal, 'Confirmar cancelamento').click()
  await events.getByText('Cancelada', { exact: true }).waitFor()
  await button(pupil, 'Atualizar portal').click()
  await pupil.locator('.portalAppointments li').nth(2).waitFor({ state: 'detached' })
  assert.equal(await pupil.locator('.portalAppointments li').count(), 2)
  await pupil.locator('.portalAppointments').getByText(/10:30/).waitFor()
  assert.equal((await call(trainer, 'workspace')).logs.length, 0)
  const special = (
    await call(trainer, 'calendar/' + workspaceId, {
      student: data.students[1].id,
      member: null,
      local: '2030-06-17T09:00',
      zone: 'Etc/GMT+5',
      minutes: 25,
    })
  ).events[0]
  await button(trainer, 'Atualizar agenda').click()
  await button(events, 'Remarcar').click()
  await modal.getByLabel('Duração (min)').fill('35')
  await trainer.route('**/api/calendar/' + workspaceId, (route) => route.abort(), { times: 1 })
  await trainer.evaluate(() => document.dispatchEvent(new Event('visibilitychange')))
  await trainer.getByRole('alert').filter({ hasText: 'Sem conexão' }).first().waitFor()
  assert.equal(await modal.count(), 1, 'A falha de rede não deve apagar o formulário')
  assert.equal(await modal.getByLabel('Duração (min)').inputValue(), '35')
  await button(modal, 'Salvar alterações').click()
  await modal.waitFor({ state: 'hidden' })
  const updated = (await call(trainer, 'calendar/' + workspaceId)).events.find((e) => e.id === special.id)
  assert.equal(updated.zone, special.zone)
  assert.equal(updated.start, special.start)
  assert.equal(updated.minutes, 35)
  // Two tabs start from the same empty slot, for different students with the same name.
  const second = await trainerContext.newPage()
  second.on('pageerror', (error) => errors.push(error.message))
  second.setDefaultTimeout(5500)
  await second.goto(url)
  await button(second, 'Gestão').click()
  await button(second, 'Agenda').click()
  const tabs = [trainer, second]
  for (const [i, tab] of tabs.entries()) {
    await button(tab, 'Nova aula').click()
    const form = tab.getByRole('dialog')
    await form.getByRole('combobox', { name: 'Aluno', exact: true }).selectOption(data.students[i].id)
    await form.getByLabel('Data da aula').fill('2030-07-02')
    await form.getByLabel('Hora de início').fill('11:00')
    await form.getByLabel('Duração (min)').fill('45')
  }
  const statuses = await Promise.all(
    tabs.map(async (tab) => {
      const [response] = await Promise.all([
        tab.waitForResponse(
          (r) => r.url() === url + '/api/calendar/' + workspaceId && r.request().method() === 'POST',
        ),
        button(tab.getByRole('dialog'), 'Agendar aula').click(),
      ])
      return response.status()
    }),
  )
  assert.deepEqual(statuses.toSorted(), [200, 409], 'Somente uma aba pode reservar a vaga')
  const winner = statuses.indexOf(200)
  await tabs[winner].getByRole('dialog').waitFor({ state: 'hidden' })
  await tabs[1 - winner]
    .getByRole('dialog')
    .getByRole('alert')
    .filter({ hasText: 'já tem uma aula nesse horário' })
    .waitFor()
  const saved = (await call(trainer, 'calendar/' + workspaceId)).events.filter(
    (e) => e.local === '2030-07-02T11:00',
  )
  assert.deepEqual(
    saved.map((event) => event.student),
    [data.students[winner].id],
  )
  await second.close()
  assert.deepEqual(errors, [])
  if (release) console.log('B04 · calendário na origem HTTPS local com a API de produção')
  console.log(
    'OK · agenda, disputa entre abas, teclado, confirmação, série semanal, remarcação futura, cancelamento e portal de 320 a 1440 px',
  )
} finally {
  await browser.close()
  await stop()
  await smtp.stop()
}
