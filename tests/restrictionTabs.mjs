import assert from 'node:assert/strict'
import { chromium } from 'playwright'
import { client, launch } from './fixture.ts'

const button = (page, name) => page.getByRole('button', { name, exact: true })
const click = (page, name) => button(page, name).click()
const route = '**/api/t/**'
const partial = 'Enviar registro parcial'
const suspended = (page) => page.getByRole('heading', { name: 'Ficha suspensa' }).waitFor()

async function delayRead(page, status) {
  const pending = Promise.withResolvers()
  const release = Promise.withResolvers()
  await page.route(
    route,
    async (request) => {
      const response = await request.fetch()
      pending.resolve(response.status())
      await release.promise
      await request.fulfill({ response })
    },
    { times: 1 },
  )
  const request = page.waitForRequest(route)
  await page.evaluate(() => window.dispatchEvent(new Event('online')))
  assert.equal((await request).method(), 'GET')
  assert.equal(await pending.promise, status)
  return async () => {
    const delivered = page.waitForResponse(route)
    release.resolve()
    await (await delivered).finished()
  }
}

async function scenario(context, url, mode) {
  const owner = client(url)
  await owner('demo', {})
  const home = await owner('workspace')
  const student = home.data.students[0]
  const block = student.weeks[0].blocks[0]
  block.rows = [{ ...block.rows[0], sets: '3', rest: '0', reps: '10' }]
  const { revision } = await owner('workspace', home, 200, 'PUT')
  const { token, version } = await owner('publication/publish', {
    revision,
    workspaceId: home.workspaceId,
    student: student.id,
    block: block.id,
    previous: 0,
  })
  const open = async () => {
    const page = await context.newPage()
    const read = page.waitForResponse(route)
    await page.goto(url + '/t/' + token)
    await (await read).finished()
    return page
  }
  const a = await open()
  if (mode === 'cópia removida') {
    const peer = await open()
    await button(peer, 'Iniciar treino').waitFor()
    await click(a, 'Privacidade')
    await click(a, 'Remover cópia deste aparelho')
    await button(peer, 'Abrir ficha novamente').waitFor()
    await click(a, 'Abrir ficha novamente')
    await button(a, 'Iniciar treino').waitFor()
    assert.ok(await button(peer, 'Abrir ficha novamente').isVisible())
    return
  }
  let b
  if (mode === 'aba anterior ao início') {
    b = await open()
    await button(b, 'Iniciar treino').waitFor()
  }
  const started = a.waitForResponse((r) => new URL(r.url()).searchParams.get('active') === String(version))
  await click(a, 'Iniciar treino')
  await (await started).finished()
  await a.getByLabel('Repetições feitas').fill('7')
  await click(a, 'Concluir série')
  await button(a, 'Desfazer última série').waitFor()
  const session = await a.evaluate(() => {
    const [, raw] = Object.entries(localStorage).find(([key]) => key.startsWith('personalmax:v'))
    return JSON.parse(raw).progress.id
  })
  if (!b) {
    b = await open()
    await button(b, 'Desfazer última série').waitFor()
  }
  const offline = mode === 'treino concluído offline'
  if (offline) {
    await context.setOffline(true)
    for (const reps of ['8', '9']) {
      await a.waitForTimeout(380) // O botão ignora um segundo toque nos primeiros 350 ms.
      await a.getByLabel('Repetições feitas').fill(reps)
      await click(a, 'Concluir série')
    }
    await Promise.all([a, b].map((p) => p.getByText('Aguardando sincronização').waitFor()))
  }
  const oldSuccess = mode === 'leitura anterior' && (await delayRead(b, 200))
  await owner(
    'restrictions/' + home.workspaceId + '/' + student.id,
    {
      revision: 0,
      rules: [{ kind: 'exercise', target: block.rows[0].exercise, until: '', timeZone: 'UTC', reason: '' }],
    },
    200,
    'PUT',
  )
  let second
  if (offline) {
    await context.setOffline(false)
    await Promise.all([a, b].map(suspended))
  } else {
    const first = await delayRead(a, 423)
    second = oldSuccess || (await delayRead(b, 423))
    if (mode === 'confirmação simultânea') {
      await second()
      await suspended(b)
    }
    await first()
    await suspended(a)
  }
  await button(a, partial).waitFor()
  assert.equal((await owner('workspace')).interruptions.length, 0)
  if (mode === 'descarte antes do segundo 423') {
    await a.getByText('Não enviar este registro', { exact: true }).click()
    await click(a, 'Descartar registro parcial')
    await button(a, 'Verificar ficha').waitFor()
  }
  if (mode === 'confirmação simultânea' || offline) {
    // Os dois controles foram apresentados antes de qualquer confirmação.
    const responses = []
    const release = Promise.withResolvers()
    await context.route(route, async (request) => {
      if (request.request().method() !== 'POST') return request.continue()
      const response = await request.fetch()
      responses.push(response.status())
      await release.promise
      await request.fulfill({ response })
    })
    const buttons = await Promise.all([a, b].map((p) => button(p, partial).elementHandle()))
    await Promise.all(buttons.map((el) => el.evaluate((button) => button.click())))
    await Promise.all([a, b].map((p) => p.getByText('Registro parcial aguardando sincronização.').waitFor()))
    release.resolve()
    await Promise.all([a, b].map((p) => p.getByText('Registro parcial enviado ao personal.').waitFor()))
    assert.deepEqual(responses, [200], mode + ' · um único POST enquanto a confirmação está em trânsito')
  } else {
    await second()
    if (oldSuccess) {
      await b.evaluate(
        () => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))),
      )
      assert.ok(await button(b, partial).isVisible(), 'O GET anterior não pode liberar o treino suspenso')
    } else await suspended(b)
  }
  await Promise.all([a.close(), b.close()])
  const reopened = await open()
  await suspended(reopened)
  const send = mode === 'aba anterior ao início' || mode === 'leitura anterior'
  assert.equal(
    await button(reopened, partial).isVisible(),
    send,
    mode + ' · a decisão e as séries devem sobreviver à reabertura',
  )
  if (send) {
    assert.equal((await owner('workspace')).interruptions.length, 0)
    await click(reopened, partial)
    await reopened.getByText('Registro parcial enviado ao personal.').waitFor()
  }
  const state = await owner('workspace')
  assert.equal(state.logs.length, 0)
  const expected = mode === 'descarte antes do segundo 423' ? 0 : 1
  assert.equal(state.interruptions.length, expected, mode + ' · um registro por sessão e só com confirmação')
  if (expected) {
    const [log] = state.interruptions
    assert.equal(log.partial, true)
    assert.equal(log.version, version)
    assert.deepEqual(log.sets.map((set) => set.actualReps), offline ? [7, 8, 9] : [7])
    assert.equal(log.id, session, 'A identidade do registro deve existir desde o início da sessão')
  }
}

export async function restrictionTabs(browser, url) {
  const failures = []
  for (const mode of [
    'confirmação simultânea',
    'aba anterior ao início',
    'descarte antes do segundo 423',
    'leitura anterior',
    'treino concluído offline',
    'cópia removida',
  ]) {
    const context = await browser.newContext({ viewport: { width: 390, height: 844 }, locale: 'pt-BR' })
    context.setDefaultTimeout(9000)
    context.on('weberror', (error) => failures.push(error.error()))
    try {
      await scenario(context, url, mode)
    } catch (error) {
      failures.push(error)
    } finally {
      await context.close()
    }
  }
  if (failures.length) throw new AggregateError(failures, 'Suspensão entre abas')
  console.log('OK · suspensão, séries e consentimento entre abas da mesma sessão')
}

if (import.meta.main) {
  const { url, stop } = await launch(3986)
  let browser
  try {
    browser = await chromium.launch({ executablePath: process.env.CHROMIUM || '/usr/bin/chromium' })
    await restrictionTabs(browser, url)
  } finally {
    await browser?.close()
    await stop()
  }
}
