// Real release bundle, disposable loopback HTTPS origin, emulated handset.
// Use a fresh page in the same context to test persistent offline state.
import assert from 'node:assert/strict'
import { certificateArgs } from './productionProxy.mjs'
import { existsSync } from 'node:fs'
import { chromium } from 'playwright'
import { newRow } from '../src/model.ts'
import { waitForAsync } from './waitForAsync.mjs'

export async function studentJourney({ origin, cert, owner, device, guest, publication, unrelated }) {
  assert.ok(existsSync('dist/.vite/library.json'), 'Execute npm run check:release antes de B04')
  const { workspaceId, data, revision } = await owner('workspace')
  const student = data.students[0]
  const block = student.weeks[0].blocks[0]
  assert.equal(block.title, publication.title)
  const row = newRow('73', '2', '10', '', '0')
  row.alternatives = [{ exercise: '75', load: '12,5', reps: '8' }]
  block.rows = [newRow('615', '1', '10', '', '0'), row]
  const saved = await owner('workspace', { workspaceId, data, revision }, 200, 'PUT')
  const ref = { workspaceId, student: student.id, block: block.id }
  const active = await owner('publication/publish', {
    ...ref,
    revision: saved.revision,
    previous: publication.version,
  })
  assert.equal(active.token, publication.token)
  const path = 't/' + active.token
  const first = await device('portal/home')
  assert.deepEqual(
    first.links.map((l) => l.token),
    [active.token],
  )
  assert.deepEqual(first.logs, [])

  const browser = await chromium.launch({
    executablePath: process.env.CHROMIUM || '/usr/bin/chromium',
    args: certificateArgs(cert),
  })
  try {
    const context = await browser.newContext({
      viewport: { width: 360, height: 740 },
      deviceScaleFactor: 2,
      isMobile: true,
      hasTouch: true,
      locale: 'pt-BR',
      timezoneId: 'America/Sao_Paulo',
    })
    context.setDefaultTimeout(10000)
    const failures = []
    context.on('weberror', () => failures.push('Falha na página do aluno'))
    let page
    const button = (name) => page.getByRole('button', { name, exact: true })
    const click = (name) => button(name).click()
    const complete = async () => {
      // The student screen ignores duplicate taps for 350ms.
      await page.waitForTimeout(380)
      await click('Concluir série')
    }
    async function open() {
      await page?.close()
      page = await context.newPage()
      await page.goto(origin + '/' + path, { waitUntil: 'domcontentloaded' })
      assert.equal(await page.evaluate(() => window.isSecureContext), true)
    }
    await open()
    // The pilot report groups the student's local session date by the day in Brasília.
    assert.deepEqual(
      await page.evaluate(() =>
        ['2026-12-30T02:59:59Z', '2026-12-30T03:00:00Z'].map((iso) => new Date(iso).getDate()),
      ),
      [29, 30],
      'A virada de dia do aluno de teste deve coincidir com a do painel em Brasília',
    )
    await button('Iniciar treino').waitFor()
    await page.getByText(publication.title, { exact: true }).first().waitFor()
    await waitForAsync(
      page,
      async (name) =>
        navigator.serviceWorker.controller && !!(await (await caches.open(name)).match('/media/75.mp4')),
      12000,
      'pm-sheet-' + active.token,
    )

    async function trainOffline() {
      await context.setOffline(true)
      await click('Iniciar treino')
      await complete()
      await click('Trocar exercício')
      await click('Ver Supino reto com halteres')
      await click('Usar alternativa')
      await page.getByRole('heading', { name: 'Supino reto com halteres' }).waitFor()
      await complete()
      await page.waitForFunction(() =>
        Object.entries(localStorage).some(
          ([k, v]) => k.startsWith('personalmax:v') && JSON.parse(v).progress?.sets.length === 2,
        ),
      )
      await open()
      await page.getByRole('heading', { name: 'Supino reto com halteres' }).waitFor()
      assert.equal(await button('Trocar exercício').isVisible(), false)
      assert.equal(await page.locator('#load').inputValue(), '12,5')
    }
    await trainOffline()
    await complete()
    const queued = () => page.getByText('Aguardando sincronização')
    await queued().waitFor()
    await open()
    await queued().waitFor()
    assert.equal((await owner('workspace')).logs.length, 0)
    await context.setOffline(false)
    await queued().waitFor({ state: 'hidden' })
    await open()
    await button('Iniciar treino').waitFor()
    const records = (await owner('workspace')).logs
    assert.equal(records.length, 1)
    const [session] = records
    assert.deepEqual(
      session.sets.map((s) => s.alternative),
      [undefined, '75', '75'],
    )
    assert.equal(session.exercises[row.id], '75')
    const history = await device('portal/home')
    assert.deepEqual(
      history.logs.map((s) => s.id),
      [session.id],
    )
    assert.equal(history.logs[0].exercises[row.id], '75')
    assert.equal(history.logs[0].prescribed[row.id].exercise, '73')
    assert.equal(
      (await guest('t/' + unrelated.token)).logs.some((s) => s.id === session.id),
      false,
    )
    const privateReason = 'CONDIÇÃO PRIVADA DE TESTE'
    await trainOffline()
    row.alternatives = []
    const corrected = await owner('workspace', { workspaceId, data, revision: saved.revision }, 200, 'PUT')
    const limits = 'restrictions/' + workspaceId + '/' + student.id
    await owner(
      limits,
      {
        revision: 0,
        rules: [
          {
            kind: 'exercise',
            target: '75',
            timeZone: 'America/Sao_Paulo',
            until: '',
            reason: privateReason,
          },
        ],
      },
      200,
      'PUT',
    )
    assert.deepEqual((await device('portal/home')).links, [])
    const stopped = page.waitForResponse((r) => r.url().includes('/api/t/') && r.status() === 423)
    await context.setOffline(false)
    const blocked = await stopped
    assert.ok(!(await blocked.text()).includes(privateReason))
    await page.getByRole('heading', { name: 'Ficha suspensa' }).waitFor()
    assert.ok(!(await page.locator('body').innerText()).includes(privateReason))
    assert.equal(await button('Concluir série').isVisible(), false)
    assert.deepEqual((await owner('workspace')).interruptions, [])
    const sent = page.waitForResponse((r) => r.url().includes('/api/t/') && r.request().method() === 'POST')
    await click('Enviar registro parcial')
    const response = await sent
    assert.equal(response.status(), 200)
    const retry = response.request().postDataJSON()
    assert.equal(retry.partial, true)
    await guest(path, retry)
    await page.getByText('Registro parcial enviado ao personal.').waitFor()
    const after = await owner('workspace')
    assert.equal(after.interruptions.length, 1, 'O parcial confirmado deve chegar uma única vez')
    const [partial] = after.interruptions
    assert.equal(partial.id, retry.id)
    assert.equal(partial.exercises[row.id], '75')
    assert.equal(partial.sets.length, 2)
    assert.equal(partial.version, active.version)
    assert.deepEqual(
      after.logs.map((s) => s.id),
      [session.id],
    )
    assert.equal((await owner('pilot/' + workspaceId)).sessions, 1)
    await guest(path, undefined, 423)
    const next = await owner('publication/publish', {
      ...ref,
      revision: corrected.revision,
      previous: active.version,
    })
    assert.equal(next.token, active.token)
    await guest(path + '?active=' + active.version, undefined, 423)
    assert.equal((await guest(path)).sheet.version, next.version)
    const resumed = await device('portal/home')
    assert.deepEqual(
      resumed.links.map((l) => l.token),
      [next.token],
    )
    assert.ok(!JSON.stringify(resumed).includes(privateReason))
    await open()
    await button('Iniciar treino').waitFor()
    await click('Iniciar treino')
    await complete()
    await page.getByRole('heading', { name: 'Supino reto com barra' }).waitFor()
    assert.equal(await button('Trocar exercício').isVisible(), false)
    assert.deepEqual(failures, [])
    console.log(
      'B04 · 423 sem motivo privado, parcial único, frequência preservada e retomada no mesmo link',
    )
    console.log('B04 · troca entre linhas, duas reaberturas offline e uma sessão no histórico correto')
  } finally {
    await browser.close()
  }
}
