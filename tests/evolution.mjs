import { waitForAsync } from './waitForAsync.mjs'
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { launch } from './fixture.ts'
import { today, id } from '../src/model.ts'
import { shift } from '../src/evolution.ts'
const { url, stop } = await launch(3935)
let browser
const click = (root, name) => root.getByRole('button', { name, exact: true }).click()
const shot = (p, name) => p.screenshot({ path: 'test-results/' + name + '.png', animations: 'disabled' })
const errors = []
async function fits(p, selectors, widths) {
  for (const width of widths) {
    await p.setViewportSize({ width, height: width < 500 ? 844 : 976 })
    const bad = await p
      .locator(selectors)
      .evaluateAll((els) =>
        els
          .filter((e) => e.scrollWidth > e.clientWidth + 2)
          .map((e) => [e.className, e.scrollWidth - e.clientWidth]),
      )
    assert.deepEqual(bad, [], width + ' px ' + JSON.stringify(bad))
  }
}
try {
  browser = await chromium.launch({ executablePath: process.env.CHROMIUM || '/usr/bin/chromium' })
  const p = await browser.newPage({ viewport: { width: 1440, height: 980 }, locale: 'pt-BR' })
  p.on('pageerror', (e) => errors.push(e.message))
  p.setDefaultTimeout(8500)
  const call = async (path, data, method = data ? 'POST' : 'GET') => {
    const r = await p.request.fetch(url + '/api/' + path, {
      method,
      headers: { 'X-Personal-Max': '1' },
      data,
    })
    assert.equal(r.status(), 200, path)
    return r.json()
  }
  await call('demo', {})
  const home = await call('workspace')
  const s = home.data.students[0],
    b = s.weeks[0].blocks[0]
  b.rows = b.rows.slice(0, 2)
  for (const row of b.rows) {
    row.sets = '1'
    row.rest = '0'
  }
  s.weeklyGoal = 3
  const saved = await call('workspace', home, 'PUT')
  const pub = await call('publication/publish', {
    workspaceId: home.workspaceId,
    revision: saved.revision,
    student: s.id,
    block: b.id,
    previous: 0,
  })
  for (const [i, w] of [32, 34, 36, 38, 40, 40].entries()) {
    await call('t/' + pub.token, {
      version: pub.version,
      id: id(),
      manual: false,
      date: shift(today(), -16 + i * 3),
      duration: 600,
      sets: b.rows.map((row, j) => ({
        row: row.id,
        set: 1,
        load: String(j ? 14 : w),
        reps: row.reps,
        actualReps: +row.reps,
        feedback: { rpe: j ? 9 : 6, difficulty: j ? 'Difícil' : 'Adequada' },
      })),
    })
  }
  await p.goto(url)
  await p.getByTitle('Ver Supino reto com barra', { exact: true }).click()
  const modal = p.getByRole('dialog')
  await modal.getByText('Execução e erros comuns').click()
  await modal.getByText(/Dobrar os punhos/).waitFor()
  await modal.getByLabel('Equipamento alternativo').selectOption('Halteres')
  await modal.locator('.otherEquipment button').filter({ hasText: 'Supino reto com halteres' }).click()
  await modal.getByRole('heading', { name: 'Supino reto com halteres' }).waitFor()
  await click(modal, 'Fechar')
  await click(p, 'Evolução')
  await p.getByText('40 → 41 kg', { exact: true }).waitFor()
  await p.getByText('Dificuldade recorrente', { exact: false }).first().waitFor()
  await click(p, 'Volume')
  await p.locator('.evoTrend .evoValue').getByText('kg·rep').waitFor()
  await click(p, 'Carga')
  await fits(
    p,
    '.coachEvo,.managementHead,.managementHead nav,.evoCard,.evolution,.evoStats,.evoOverview,.manage,.evoHeading,.weekDays',
    [320, 375, 390, 620, 740, 768, 850, 1000, 1280, 1440],
  )
  await p.setViewportSize({ width: 1440, height: 1210 })
  await shot(p, 'evolucao-personal')
  await p.locator('.reviewFlags button').filter({ hasText: 'Dificuldade' }).click()
  await p
    .locator('.evoAdvice')
    .getByText(/Revise a execução/)
    .waitFor()
  await p.getByLabel('Meta semanal', { exact: true }).selectOption('4')
  await waitForAsync(
    p,
    async () => (await (await fetch('/api/workspace')).json()).data.students[0].weeklyGoal === 4,
  )
  const mobile = await browser.newPage({
    locale: 'pt-BR',
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
  })
  mobile.setDefaultTimeout(9000)
  mobile.on('pageerror', (e) => errors.push(e.message))
  await mobile.goto(url + '/t/' + pub.token)
  await click(mobile, 'Minha evolução')
  await mobile.getByLabel('Meta semanal').selectOption('2')
  await click(mobile, 'Frequência')
  await click(mobile, 'Semana anterior')
  await click(mobile, 'Próxima semana')
  await click(mobile, 'Volume')
  await fits(mobile, '.modal,.evolution,.evoHeading,.evoCard,.evoStats,.weekDays', [320, 375, 390])
  await shot(mobile, 'evolucao-aluno')
  await click(mobile.getByRole('dialog'), 'Fechar')
  await mobile.waitForFunction(() => navigator.serviceWorker.controller)
  await mobile.context().setOffline(true)
  await click(mobile, 'Iniciar treino')
  await mobile.getByLabel('Repetições feitas').fill('8')
  await mobile.getByLabel('Esforço (RPE)').selectOption('8')
  await mobile.getByLabel('Dificuldade').selectOption('Difícil')
  await mobile.getByLabel('Senti desconforto').check()
  await mobile.reload({ waitUntil: 'domcontentloaded' })
  await mobile.locator('#load').waitFor()
  assert.equal(await mobile.getByLabel('Repetições feitas').inputValue(), '8')
  assert.ok(await mobile.getByLabel('Senti desconforto').isChecked())
  await fits(mobile, '.effortForm,.session,.effortFields,.phone,.phoneScroll', [320, 390])
  await mobile.getByRole('button', { name: 'Interromper e registrar relato' }).waitFor()
  await shot(mobile, 'esforco')
  await click(mobile, 'Concluir série')
  assert.equal(await mobile.getByLabel('Esforço (RPE)').inputValue(), '')
  await click(mobile, 'Desfazer última série')
  assert.equal(await mobile.getByLabel('Esforço (RPE)').inputValue(), '8')
  await mobile.waitForTimeout(370)
  await click(mobile, 'Concluir série')
  await mobile.waitForTimeout(370)
  await click(mobile, 'Concluir série')
  await mobile.getByText('Aguardando sincronização').waitFor()
  await mobile.context().setOffline(false)
  await mobile.getByText('Seu treino foi registrado.').waitFor()
  assert.doesNotMatch(
    await mobile.evaluate(() => JSON.stringify(localStorage)),
    /discomfort|difficulty|"rpe"/,
  )
  await click(mobile, 'Voltar ao treino')
  await click(mobile, 'Minha evolução')
  assert.equal(await mobile.getByLabel('Meta semanal').inputValue(), '2')
  await mobile.getByLabel('Exercício da evolução').selectOption('73')
  await click(mobile, 'Volume')
  await mobile.locator('.evoValue').filter({ hasText: '320' }).waitFor()
  const publicData = await call('t/' + pub.token)
  assert.equal(publicData.logs.length, 7)
  assert.doesNotMatch(JSON.stringify(publicData), /feedback|privateFeedback|discomfort|weeklyGoal/)
  await p.reload()
  await click(p, 'Evolução')
  await p
    .locator('.reviewFlags')
    .getByText(/Desconforto/)
    .waitFor()
  await p
    .locator('.evoAdvice')
    .getByText(/relato de desconforto/)
    .waitFor()
  await p.locator('.evoSession').first().locator('summary').click()
  await p.getByText('RPE 8 · Difícil · Desconforto').waitFor()
  await click(mobile.getByRole('dialog'), 'Fechar')
  await click(mobile, 'Iniciar treino')
  await mobile.getByLabel('Senti desconforto').check()
  await click(mobile, 'Interromper e registrar relato')
  await click(mobile, 'Confirmar interrupção')
  await mobile.getByText('Seu relato foi enviado ao personal.').waitFor()
  const fresh = await call('workspace')
  assert.equal(fresh.interruptions.length, 1)
  assert.equal(fresh.logs.length, 7)
  assert.equal((await call('t/' + pub.token)).logs.length, 7)
  assert.deepEqual(errors, [])
  console.log('OK · painel, alternativas, comparativos, esforço, privacidade e sincronização offline')
} finally {
  await browser?.close()
  await stop()
}
