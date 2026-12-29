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
  if (mode.startsWith('troca durante a conclusão')) {
    block.rows[0].alternatives = [{ exercise: '75', load: '12,5', reps: '8' }]
    block.rows[0].sets = '2'
  }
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
  if (mode === 'suspensões consecutivas' || mode === 'revogação concorrente') {
    const b = await open()
    await Promise.all([a, b].map((p) => button(p, 'Iniciar treino').waitFor()))
    const path = 'restrictions/' + home.workspaceId + '/' + student.id
    const rules = [
      { kind: 'exercise', target: block.rows[0].exercise, until: '', timeZone: 'UTC', reason: '' },
    ]
    const suspend = async (rev) => {
      const saved = await owner(path, { revision: rev, rules }, 200, 'PUT')
      await (
        await delayRead(b, 423)
      )()
      await Promise.all([a, b].map(suspended))
      return saved.revision
    }
    const first = await suspend(0)
    const cleared = await owner(path, { revision: first, rules: [] }, 200, 'PUT')
    const current = await owner('workspace')
    const update = await owner('publication/publish', {
      revision: current.revision,
      workspaceId: home.workspaceId,
      student: student.id,
      block: block.id,
      previous: version,
    })
    assert.ok(update.version > version)
    const delayed = await delayRead(a, 200)
    await (
      await delayRead(b, 200)
    )()
    await Promise.all([a, b].map((p) => button(p, 'Iniciar treino').waitFor()))
    if (mode === 'revogação concorrente') {
      const latest = await owner('workspace')
      await owner('publication/revoke', {
        revision: latest.revision,
        workspaceId: home.workspaceId,
        student: student.id,
        block: block.id,
        previous: update.version,
      })
      await (
        await delayRead(b, 404)
      )()
      await button(b, 'Tentar novamente').waitFor()
      await delayed()
      await a.evaluate(
        () => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))),
      )
      for (const page of [a, b]) {
        assert.ok(
          await button(page, 'Tentar novamente').isVisible(),
          'O link revogado deve avisar as duas abas',
        )
        assert.equal(await button(page, 'Iniciar treino').isVisible(), false)
      }
      return
    }
    await suspend(cleared.revision)
    await delayed()
    await a.evaluate(
      () => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))),
    )
    for (const page of [a, b]) {
      assert.ok(
        await button(page, 'Verificar ficha').isVisible(),
        'Uma leitura antiga não pode desfazer a segunda suspensão',
      )
      assert.equal(await button(page, 'Iniciar treino').isVisible(), false)
    }
    return
  }
  if (mode === 'remoção com leitura atrasada') {
    const peer = await open()
    await button(peer, 'Iniciar treino').waitFor()
    const delayed = await delayRead(peer, 200)
    await peer.evaluate((token) => {
      const key = 'personalmax:v2:' + token
      const old = localStorage.getItem(key)
      const get = Storage.prototype.getItem
      Storage.prototype.getItem = function (k) {
        return k === key ? old : get.call(this, k)
      }
      window.removed = new Promise((resolve) => {
        window.addEventListener('storage', (event) => {
          if (event.key === key && !event.newValue) resolve()
        })
      })
    }, token)
    await click(a, 'Privacidade')
    await click(a, 'Remover cópia deste aparelho')
    await button(a, 'Abrir ficha novamente').waitFor()
    await peer.evaluate(() => window.removed)
    await delayed()
    await peer.evaluate((token) => navigator.locks.request('personalmax:v2:' + token, () => {}), token)
    assert.ok(
      await button(peer, 'Abrir ficha novamente').isVisible(),
      'A remoção precisa prevalecer sobre o cache antigo e a resposta pendente',
    )
    assert.equal(await a.evaluate((token) => localStorage.getItem('personalmax:v2:' + token), token), null)
    return
  }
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
  if (mode === 'rascunho incompatível') {
    await button(a, 'Concluir série').waitFor()
    await context.setOffline(true)
    await a.evaluate(async (token) => {
      const key = 'personalmax:v2:' + token
      await navigator.locks.request(key, () => {
        const { progress: p, barrier } = JSON.parse(localStorage.getItem(key))
        const stepId = crypto.randomUUID()
        const step = (id, count) => JSON.stringify([p.id, p.started, p.sheet.version, id, count, barrier])
        sessionStorage.setItem(
          key + ':inputs',
          JSON.stringify({
            sources: [step(p.stepId, 0)],
            target: step(stepId, 1),
            fields: {
              stepId,
              loads: {},
              until: 0,
              paused: 0,
              sets: [{ row: p.sheet.block.rows[0].id, set: 1, load: '5', reps: '10', alternative: '75' }],
            },
          }),
        )
      })
    }, token)
    await a.reload({ waitUntil: 'domcontentloaded' })
    await button(a, 'Concluir série').waitFor()
    await a.waitForFunction(
      (token) => !sessionStorage.getItem('personalmax:v2:' + token + ':inputs'),
      token,
    )
    assert.equal(
      await button(a, 'Desfazer última série').isVisible(),
      false,
      'Um rascunho de uma alternativa não autorizada não pode avançar a sessão',
    )
    return
  }
  if (mode === 'recarregar durante uma edição') {
    const other = await open()
    await button(other, 'Concluir série').waitFor()
    await context.setOffline(true)
    await other.evaluate(
      () =>
        new Promise((resolve) => {
          const key = Object.keys(localStorage).find((k) => k.startsWith('personalmax:v'))
          const wait = Promise.withResolvers()
          window.releaseEdit = wait.resolve
          navigator.locks.request(key, () => {
            resolve()
            return wait.promise
          })
        }),
    )
    await a.getByLabel('Repetições feitas').fill('6')
    await a.locator('#load').fill('15')
    await a.getByLabel('Esforço (RPE)').selectOption('8')
    await a.getByLabel('Dificuldade').selectOption('Difícil')
    await a.getByLabel('Senti desconforto').check()
    await a.reload({ waitUntil: 'domcontentloaded' })
    await a.locator('#load').waitFor()
    await other.evaluate(() => window.releaseEdit())
    assert.ok(
      await a.getByLabel('Senti desconforto').isChecked(),
      'Recarregar durante a gravação deve preservar a indicação de desconforto',
    )
    assert.equal(await a.getByLabel('Dificuldade').inputValue(), 'Difícil')
    assert.equal(await a.getByLabel('Esforço (RPE)').inputValue(), '8')
    assert.equal(await a.locator('#load').inputValue(), '15')
    assert.equal(await a.getByLabel('Repetições feitas').inputValue(), '6')
    await other.getByRole('button', { name: 'Interromper e registrar relato' }).waitFor()
    await a.waitForFunction(() => !JSON.stringify(sessionStorage).includes('discomfort'))
    return
  }
  if (mode.startsWith('troca durante a conclusão')) {
    const other = await open()
    await button(other, 'Concluir série').waitFor()
    await click(a, 'Trocar exercício')
    await click(a, 'Ver Supino reto com halteres')
    // Both windows act on the original row before either edit commits.
    await a.evaluate(
      () =>
        new Promise((resolve) => {
          const key = Object.keys(localStorage).find((k) => k.startsWith('personalmax:v'))
          const wait = Promise.withResolvers()
          window.releaseChoice = wait.resolve
          navigator.locks.request(key, () => {
            resolve()
            return wait.promise
          })
        }),
    )
    if (mode.endsWith('atrasada')) {
      // Web Locks and the per-renderer localStorage cache use separate browser channels.
      // Model a cache that receives the winning write only after the next lock is granted.
      await other.evaluate(() => {
        const key = Object.keys(localStorage).find((k) => k.startsWith('personalmax:v'))
        const old = localStorage.getItem(key)
        const get = Storage.prototype.getItem
        const set = Storage.prototype.setItem
        let scheduled = false
        window.staleWrite = false
        Storage.prototype.setItem = function (k, value) {
          if (k === key && get.call(this, key) !== old) window.staleWrite = true
          return set.call(this, k, value)
        }
        Storage.prototype.getItem = function (k) {
          const raw = get.call(this, k)
          if (k !== key || this !== localStorage || raw === old) return raw
          if (!scheduled) {
            scheduled = true
            setTimeout(() => {
              Storage.prototype.getItem = get
              Storage.prototype.setItem = set
              window.dispatchEvent(
                new StorageEvent('storage', { key, oldValue: old, newValue: get.call(localStorage, key) }),
              )
            }, 200)
          }
          return old
        }
      })
    }
    await click(a, 'Usar alternativa')
    await click(other, 'Concluir série')
    await a.evaluate(async () => {
      window.releaseChoice()
      const key = Object.keys(localStorage).find((k) => k.startsWith('personalmax:v'))
      await navigator.locks.request(key, () => {})
    })
    const progress = await a.evaluate(
      () =>
        JSON.parse(Object.entries(localStorage).find(([k]) => k.startsWith('personalmax:v'))[1]).progress,
    )
    assert.ok(
      !(await other.evaluate(() => window.staleWrite)),
      'A cópia antiga não pode sobrescrever a troca',
    )
    assert.equal(progress.choices?.[block.rows[0].id], '75')
    assert.equal(progress.sets.length, 0, 'A confirmação desatualizada não pode misturar exercícios')
    await other.getByRole('heading', { name: 'Supino reto com halteres' }).waitFor()
    await other.waitForTimeout(380)
    await click(other, 'Concluir série')
    await button(other, 'Desfazer última série').waitFor()
    await other.waitForTimeout(380)
    // Both tabs observe the shared queue. Either one can acquire the send lock.
    const submitted = context.waitForEvent('response', {
      predicate: (r) => r.request().method() === 'POST' && new URL(r.url()).pathname === '/api/t/' + token,
    })
    await click(other, 'Concluir série')
    assert.equal((await submitted).status(), 200)
    await other.waitForFunction(() => {
      const key = Object.keys(localStorage).find((k) => k.startsWith('personalmax:v'))
      const state = JSON.parse(localStorage.getItem(key))
      return !state.progress && state.queue.length === 0
    })
    const { logs } = await owner('workspace')
    assert.equal(logs.length, 1)
    assert.equal(logs[0].id, progress.id)
    assert.deepEqual(
      logs[0].sets.map((s) => s.alternative),
      ['75', '75'],
    )
    return
  }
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
    const accepted = Promise.withResolvers()
    let readingDuringSubmit = 0
    const release = Promise.withResolvers()
    await context.route(route, async (request) => {
      if (request.request().method() !== 'POST') {
        if (responses.length) readingDuringSubmit++
        return request.continue()
      }
      const response = await request.fetch()
      responses.push(response.status())
      accepted.resolve()
      await release.promise
      await request.fulfill({ response })
    })
    const buttons = await Promise.all([a, b].map((p) => button(p, partial).elementHandle()))
    await Promise.all(buttons.map((el) => el.evaluate((button) => button.click())))
    await Promise.all(
      [a, b].map((p) => p.getByText('Registro parcial aguardando sincronização.').waitFor()),
    )
    await accepted.promise
    // A background refresh must not overwrite the acknowledgement of the tab sending the partial.
    await Promise.all(
      [a, b].map((p) =>
        p.evaluate(async () => {
          dispatchEvent(new Event('online'))
          await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)))
        }),
      ),
    )
    const raced = readingDuringSubmit
    release.resolve()
    await Promise.all([a, b].map((p) => p.getByText('Registro parcial enviado ao personal.').waitFor()))
    assert.equal(raced, 0, mode + ' · a segunda aba deve aguardar a confirmação em trânsito')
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
  assert.equal(
    state.interruptions.length,
    expected,
    mode + ' · um registro por sessão e só com confirmação',
  )
  if (expected) {
    const [log] = state.interruptions
    assert.equal(log.partial, true)
    assert.equal(log.version, version)
    assert.deepEqual(
      log.sets.map((set) => set.actualReps),
      offline ? [7, 8, 9] : [7],
    )
    assert.equal(log.id, session, 'A identidade do registro deve existir desde o início da sessão')
  }
}

export async function restrictionTabs(browser, url) {
  const failures = []
  for (const mode of [
    'recarregar durante uma edição',
    'rascunho incompatível',
    'suspensões consecutivas',
    'revogação concorrente',
    'troca durante a conclusão',
    'troca durante a conclusão com cópia atrasada',
    'confirmação simultânea',
    'aba anterior ao início',
    'descarte antes do segundo 423',
    'leitura anterior',
    'treino concluído offline',
    'cópia removida',
    'remoção com leitura atrasada',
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
