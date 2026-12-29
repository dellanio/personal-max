import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { chromium } from 'playwright'
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs'
import { launch } from './fixture.ts'
import { waitForAsync } from './waitForAsync.mjs'
import { restrictionTabs } from './restrictionTabs.mjs'

const { url, stop } = await launch(3986)
const button = (root, name) => root.getByRole('button', { name, exact: true })
const press = (root, name) => button(root, name).press('Enter')
const errors = []
const alternative = 'Supino reto com halteres'
const privateReason = 'MOTIVO_PRIVADO_23'
const privateHistory = 'ANAMNESE_PRIVADA_58'
const checkPrivate = (value) =>
  assert.doesNotMatch(value, /MOTIVO_PRIVADO|ANAMNESE_PRIVADA|America\/Sao_Paulo/)
let browser
try {
  browser = await chromium.launch({ executablePath: process.env.CHROMIUM || '/usr/bin/chromium' })
  async function open(width) {
    const p = await browser.newPage({
      viewport: { width, height: 900 },
      locale: 'pt-BR',
      timezoneId: 'America/Sao_Paulo',
    })
    p.setDefaultTimeout(9000)
    p.on('pageerror', (e) => errors.push(e.message))
    return p
  }
  async function widths(p, loc, name) {
    for (const width of [320, 390, 768, 1440]) {
      await p.setViewportSize({ width, height: 900 })
      assert.ok(await loc.evaluate((el) => el.scrollWidth <= el.clientWidth + 1), name + ' · ' + width)
      if (width === 320 || width === 1440)
        await p.screenshot({ path: 'test-results/' + name + '-' + width + '.png', animations: 'disabled' })
    }
  }
  const p = await open(1440)
  const api = async (path, data, method = data ? 'POST' : 'GET') => {
    const response = await p.request.fetch(url + '/api/' + path, {
      method,
      data,
      headers: { 'X-Personal-Max': '1' },
    })
    assert.equal(response.status(), 200, path + ' ' + response.status())
    return response.json()
  }
  await api('demo', {})
  const home = await api('workspace')
  const student = home.data.students[0]
  const block = student.weeks[0].blocks[0]
  block.rows = block.rows.slice(0, 1)
  const [row] = block.rows
  row.sets = '3'
  row.rest = '0'
  row.load = '22'
  row.alternatives = [{ exercise: '75', reps: '8', load: '10' }]
  const { revision } = await api('workspace', home, 'PUT')
  const scope = home.workspaceId + '/' + student.id
  await api('assessments/' + scope, {
    date: '2020-01-01',
    values: { weight: 70 },
    method: '',
    routine: privateHistory,
    limits: '',
    notes: '',
  })
  const publication = {
    student: student.id,
    block: block.id,
    workspaceId: home.workspaceId,
    revision,
    previous: 0,
  }
  const link = await api('publication/publish', publication)
  const address = url + '/t/' + link.token
  await p.addInitScript(() => {
    window.blockedScripts = []
    document.addEventListener('securitypolicyviolation', (event) => {
      if (event.violatedDirective.startsWith('script-src')) window.blockedScripts.push(event.blockedURI)
    })
  })
  await p.goto(url)
  const opener = button(p, 'Restrições')
  await p.getByText('Link publicado', { exact: true }).waitFor()
  assert.ok(await opener.isVisible(), 'O titular pode revisar exclusões na ficha do aluno')
  const other = await open(320)
  await other.goto(address)
  await press(other, 'Iniciar treino')
  await press(other, 'Concluir série')
  await other.context().setOffline(true)
  const m = await open(390)
  await m.goto(address)
  await press(m, 'Iniciar treino')
  await press(m, 'Trocar exercício')
  await press(m, 'Ver ' + alternative)
  await press(m, 'Usar alternativa')
  await m.context().setOffline(true)
  await press(m, 'Concluir série')
  await m.waitForFunction(() =>
    Object.entries(localStorage).some(
      ([k, v]) => k.startsWith('personalmax:v') && JSON.parse(v).progress?.sets.length === 1,
    ),
  )
  const d = p.getByRole('dialog', { name: 'Restrições do aluno' })
  // Uma resposta 200 truncada ou inválida não é uma lista de exclusões vazia.
  for (const body of ['{"rules":', '{"revision":0,"suspended":0,"rules":[null]}']) {
    await p.route(
      '**/api/restrictions/**',
      (route) => route.fulfill({ status: 200, contentType: 'application/json', body }),
      { times: 1 },
    )
    if (await d.isVisible()) await press(d, 'Recarregar restrições')
    else await opener.press('Enter')
    await Promise.race([button(d, 'Recarregar restrições').waitFor(), p.waitForEvent('pageerror')])
    assert.deepEqual(errors, [], 'Uma resposta inválida não deve derrubar o diálogo')
    assert.ok(await d.getByRole('alert').isVisible())
    assert.ok(!(await button(d, 'Salvar exclusão').isVisible()))
  }
  await press(d, 'Recarregar restrições')
  await d.getByText(/nenhuma exclusão/i).waitFor()
  assert.deepEqual(await p.evaluate(() => window.blockedScripts), [], 'O validador deve respeitar a CSP')
  const save = button(d, 'Salvar exclusão')
  assert.ok(await save.isDisabled())
  await d.getByLabel('Tipo de exclusão').selectOption('exercise')
  await d.getByLabel('Exercício excluído').selectOption('75')
  await d.getByLabel('Motivo privado').fill(privateReason)
  await d.getByLabel('Validade').fill('2099-12-31')
  assert.ok((await save.boundingBox()).height >= 48)
  await widths(p, d, 'restricoes-titular')
  // O foco inicia um GET anterior à suspensão, mas a resposta chega só depois do GET pós-gravação.
  const delayed = Promise.withResolvers()
  const release = Promise.withResolvers()
  await p.route(
    '**/api/workspace',
    async (route) => {
      const response = await route.fetch()
      delayed.resolve(response)
      await release.promise
      await route.fulfill({ response })
    },
    { times: 1 },
  )
  await p.evaluate(() => window.dispatchEvent(new Event('focus')))
  const oldRead = await delayed.promise
  assert.equal(oldRead.status(), 200)
  assert.ok(!(await oldRead.json()).links[0].suspended)
  const currentRead = p.waitForResponse('**/api/workspace')
  await save.press('Enter')
  const refreshed = await currentRead
  assert.equal(refreshed.status(), 200)
  assert.ok((await refreshed.json()).links[0].suspended)
  await d
    .getByText(/avise.*diretamente/i)
    .first()
    .waitFor()
  await d.locator('button:enabled').filter({ hasText: 'Concluir' }).waitFor()
  await p.keyboard.press('Escape')
  await d.waitFor({ state: 'hidden' })
  assert.ok(await opener.evaluate((el) => el === document.activeElement))
  await p.getByText('Link suspenso', { exact: true }).waitFor()
  const oldResponse = p.waitForResponse('**/api/workspace')
  release.resolve()
  await (await oldResponse).finished()
  await p.evaluate(
    () => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))),
  )
  assert.ok(
    await p.getByText('Link suspenso', { exact: true }).isVisible(),
    'Um GET anterior à exclusão não pode reabrir a ficha',
  )
  await button(p, 'Baixar PDF').click()
  await p.getByText(/Revise as incompatibilidades antes de baixar/).waitFor()
  await other.context().setOffline(false)
  await button(other, 'Enviar registro parcial').waitFor()
  assert.ok(await other.getByText('Não enviar este registro', { exact: true }).isVisible())
  await other.getByText('Não enviar este registro', { exact: true }).click()
  await press(other, 'Descartar registro parcial')
  await button(other, 'Verificar ficha').waitFor()
  assert.equal((await api('workspace')).interruptions.length, 0)
  await other.close()
  assert.ok(!(await button(p, 'Publicar treino').isEnabled()))
  await p
    .getByText(/Alternativa incompatível/)
    .first()
    .waitFor()
  await widths(p, p.locator('main.middle'), 'restricoes-pendencia')
  await p.locator('#librarySearch').fill('75')
  assert.equal(
    await p
      .locator('.library')
      .getByTitle('Ver ' + alternative, { exact: true })
      .count(),
    0,
  )
  await press(p, 'Importar planilha ou PDF')
  const modal = p.getByRole('dialog')
  await modal.getByLabel('Escolher arquivo').setInputFiles({
    name: 'ficha.csv',
    mimeType: 'text/csv',
    buffer: Buffer.from('Exercício,Séries,Repetições\n' + alternative + ',3,8\n'),
  })
  await press(modal, 'Revisar treinos')
  await modal
    .getByRole('alert')
    .filter({ hasText: /incompatível/i })
    .waitFor()
  assert.ok(await button(modal, 'Adicionar à semana').isDisabled())
  assert.equal(await modal.locator('option[value="__new__"]').count(), 0)
  await modal.getByLabel('Exercício do catálogo').selectOption('73')
  assert.ok(await button(modal, 'Adicionar à semana').isEnabled())
  await p.keyboard.press('Escape')
  await press(p, 'Montar com IA')
  // O adaptador de reconhecimento é a única fronteira simulada. A seleção da IA usa o modelo local.
  await p.route('**/api/dictation', (route) => route.fulfill({ json: { text: alternative } }))
  const wav = Buffer.alloc(32044)
  wav.write('RIFF')
  wav.writeUInt32LE(32036, 4)
  wav.write('WAVEfmt ', 8)
  wav.writeUInt32LE(16, 16)
  wav.writeUInt16LE(1, 20)
  wav.writeUInt16LE(1, 22)
  wav.writeUInt32LE(16000, 24)
  wav.writeUInt32LE(32000, 28)
  wav.writeUInt16LE(2, 32)
  wav.writeUInt16LE(16, 34)
  wav.write('data', 36)
  wav.writeUInt32LE(32000, 40)
  await press(modal, 'Ditar pedido')
  await modal
    .getByLabel('Escolher áudio')
    .setInputFiles({ name: 'ditado.wav', mimeType: 'audio/wav', buffer: wav })
  await button(modal, 'Ditar pedido').waitFor()
  assert.equal(await modal.locator('textarea').inputValue(), alternative)
  await press(modal, 'Gerar rascunho')
  await modal.getByText('Revisar sugestão').waitFor({ timeout: 60000 })
  assert.equal(await modal.locator('option[value="75"]').count(), 0)
  await p.keyboard.press('Escape')
  await press(p, 'Opções de Supino reto com barra')
  await press(p, 'Editar alternativas')
  await modal.getByPlaceholder('Nome ou equipamento').fill(alternative)
  assert.equal(await modal.locator('option[value="75"]').count(), 0)
  await press(modal, 'Remover ' + alternative)
  await press(modal, 'Salvar alternativas')
  await p.locator('.editorFooter').getByText('Alterações salvas').waitFor()
  const pdfDownload = p.waitForEvent('download')
  await button(p, 'Baixar PDF').click()
  const pdf = getDocument({
    data: new Uint8Array(await readFile(await (await pdfDownload).path())),
    useSystemFonts: true,
  })
  const doc = await pdf.promise
  const text = (await (await doc.getPage(1)).getTextContent()).items.map((x) => x.str).join(' ')
  assert.match(text, /Supino reto com barra/)
  checkPrivate(text)
  await pdf.destroy()
  await press(p, 'Publicar treino')
  await press(p, 'Confirmar publicação')
  assert.equal(await p.locator('#shareUrl').inputValue(), address)
  await p.keyboard.press('Escape')
  checkPrivate(JSON.stringify(await api('t/' + link.token)))
  // Ao reconectar, a publicação atual já está liberada. A sessão antiga deve parar mesmo assim.
  await m.context().setOffline(false)
  await m.getByRole('heading', { name: 'Ficha suspensa' }).waitFor()
  assert.ok(!(await button(m, 'Concluir série').isVisible()))
  checkPrivate(await m.locator('body').innerText())
  assert.match(await m.locator('body').innerText(), /personal/i)
  await widths(m, m.locator('.splash'), 'restricoes-aluno')
  await m.reload()
  await press(m, 'Enviar registro parcial')
  await button(m, 'Iniciar treino').waitFor()
  await waitForAsync(m, () =>
    Object.entries(localStorage).some(
      ([k, v]) => k.startsWith('personalmax:v') && !JSON.parse(v).queue.length,
    ),
  )
  const state = await api('workspace')
  assert.equal(state.logs.length, 0)
  assert.equal(state.interruptions.length, 1)
  assert.equal(state.interruptions[0].version, link.version)
  assert.equal(state.interruptions[0].sets[0].alternative, '75')
  await button(p.locator('.editorFooter'), 'Histórico').click()
  await modal
    .getByText(/registro parcial/i)
    .first()
    .waitFor()
  await p.keyboard.press('Escape')
  await opener.press('Enter')
  await press(d, 'Editar ' + alternative)
  const latest = await api('restrictions/' + scope)
  await api('restrictions/' + scope, { revision: latest.revision, rules: [] }, 'PUT')
  await d.getByLabel('Motivo privado').fill('Edição concorrente')
  await press(d, 'Salvar alterações')
  await d
    .getByRole('alert')
    .filter({ hasText: /outra aba/i })
    .waitFor()
  await press(d, 'Recarregar restrições')
  await d.getByText(/nenhuma exclusão/i).waitFor()
  await d.locator('button:enabled').filter({ hasText: 'Concluir' }).waitFor()
  await p.keyboard.press('Escape')
  // Fila já concluída sem conexão. Suspensão antes do envio e nova perda de rede durante a confirmação.
  await m.context().setOffline(true)
  await press(m, 'Iniciar treino')
  for (let i = 0; i < 3; i++) {
    if (i) await m.waitForTimeout(380)
    await press(m, 'Concluir série')
  }
  await m.getByText('Aguardando sincronização').waitFor()
  await opener.press('Enter')
  await d.getByLabel('Tipo de exclusão').selectOption('movement')
  await d.getByLabel('Exercício da família').selectOption('73')
  await d.getByText(/Ver família/).click()
  await d.getByText(alternative, { exact: true }).waitFor()
  await press(d, 'Salvar exclusão')
  await d
    .getByText(/avise.*diretamente/i)
    .first()
    .waitFor()
  await d.locator('button:enabled').filter({ hasText: 'Concluir' }).waitFor()
  await p.keyboard.press('Escape')
  await p
    .getByText(/Exercício incompatível/)
    .first()
    .waitFor()
  // O POST já informou a suspensão, mas a conexão cai antes da próxima consulta.
  const player = '**/api/t/**'
  await m.route(player, (route) => (route.request().method() === 'GET' ? route.abort() : route.continue()))
  await m.context().setOffline(false)
  await button(m, 'Enviar registro parcial').waitFor()
  assert.ok(
    await m.evaluate(() =>
      Object.entries(localStorage).some(([key, value]) => {
        if (!key.startsWith('personalmax:v')) return false
        const local = JSON.parse(value)
        return local.suspended && !local.sheet && local.held?.length === 1
      }),
    ),
    'A suspensão conhecida bloqueia a cópia mesmo sem uma segunda consulta',
  )
  await m.context().setOffline(true)
  await m.unroute(player)
  await press(m, 'Enviar registro parcial')
  await m.getByText(/aguardando sincronização/i).waitFor()
  await m.context().setOffline(false)
  await m.getByText('Registro parcial enviado ao personal.').waitFor()
  const after = await api('workspace')
  assert.equal(after.interruptions.length, 2)
  assert.equal(after.interruptions[0].sets.length, 3)
  assert.equal(after.logs.length, 0)
  await p.getByText(/mesmo grupo muscular e categoria/i).waitFor()
  await p.getByRole('button', { name: /^Trocar por / }).press('Enter')
  await p.locator('.editorFooter').getByText('Alterações salvas').waitFor()
  const revised = await api('workspace')
  const updated = revised.data.students[0].weeks[0].blocks[0].rows[0]
  assert.notEqual(updated.exercise, '73')
  assert.ok(
    !revised.incompatible.find((item) => item.student === student.id).ids.includes(updated.exercise),
  )
  assert.equal(updated.load, '')
  assert.ok(revised.links[0].suspended)
  await opener.press('Enter')
  await press(d, 'Remover Supino reto com barra')
  await press(d, 'Confirmar remoção')
  await d.getByText(/nenhuma exclusão/i).waitFor()
  await d.locator('button:enabled').filter({ hasText: 'Concluir' }).waitFor()
  await p.keyboard.press('Escape')
  await press(m, 'Verificar ficha')
  await m.getByRole('heading', { name: 'Ficha suspensa' }).waitFor()
  await p.getByText('Link suspenso', { exact: true }).waitFor()
  await press(p, 'Publicar treino')
  await press(p, 'Confirmar publicação')
  assert.equal(await p.locator('#shareUrl').inputValue(), address)
  await press(m, 'Verificar ficha')
  await button(m, 'Iniciar treino').waitFor()
  const final = await api('workspace')
  await api('publication/revoke', {
    ...publication,
    revision: final.revision,
    previous: final.links[0].version,
  })
  await m.reload()
  await m.getByText(/link foi desativado/).waitFor()
  // A consulta de V1 recebe 423 depois que o aluno já está executando V2.
  const base = await api('workspace')
  const currentRow = base.data.students[0].weeks[0].blocks[0].rows[0]
  currentRow.exercise = '73'
  currentRow.alternatives = row.alternatives
  const first = await api('publication/publish', {
    ...publication,
    revision: (await api('workspace', base, 'PUT')).revision,
  })
  const race = await open(390)
  await race.goto(url + '/t/' + first.token)
  await press(race, 'Iniciar treino')
  await button(race, 'Sair do treino').waitFor()
  currentRow.alternatives = []
  base.revision = (await api('workspace')).revision
  const second = await api('publication/publish', {
    ...publication,
    previous: first.version,
    revision: (await api('workspace', base, 'PUT')).revision,
  })
  const reconnect = () => race.evaluate(() => window.dispatchEvent(new Event('online')))
  await reconnect()
  await waitForAsync(
    race,
    ([oldVersion, newVersion]) =>
      Object.entries(localStorage).some(([key, value]) => {
        if (!key.startsWith('personalmax:v')) return false
        const local = JSON.parse(value)
        return local.sheet?.version === newVersion && local.progress?.sheet.version === oldVersion
      }),
    9000,
    [first.version, second.version],
  )
  const previousRules = await api('restrictions/' + scope)
  const exclusion = { kind: 'exercise', target: '75', reason: '', until: '', timeZone: 'America/Sao_Paulo' }
  await api('restrictions/' + scope, { revision: previousRules.revision, rules: [exclusion] }, 'PUT')
  // Reter um 423 real e cortar a rede nas consultas seguintes.
  async function delaySuspension(page, active) {
    const gate = Promise.withResolvers()
    const release = Promise.withResolvers()
    await page.route(
      player,
      async (route) => {
        const response = await route.fetch()
        gate.resolve(response.status())
        await release.promise
        await route.fulfill({ response })
      },
      { times: 1 },
    )
    const request = page.waitForRequest(
      (r) => r.url().includes('/api/t/') && new URL(r.url()).searchParams.get('active') === active,
    )
    await page.evaluate(() => window.dispatchEvent(new Event('online')))
    await request
    assert.equal(await gate.promise, 423)
    return async () => {
      await page.route(player, (route) => route.abort())
      const delivered = page.waitForResponse((r) => r.status() === 423)
      release.resolve()
      await delivered
      // Também provocar uma nova leitura quando o 423 já tiver interrompido a versão local.
      await page.evaluate(() => window.dispatchEvent(new Event('online')))
      await page.getByText(/Modo offline|Conecte-se à internet para sincronizar/).waitFor()
    }
  }
  async function stored(page) {
    return page.evaluate(() => {
      const [, value] = Object.entries(localStorage).find(([k]) => k.startsWith('personalmax:v'))
      const { sheet, progress, held, queue } = JSON.parse(value)
      return {
        cached: sheet?.version,
        version: progress?.sheet.version,
        sets: progress?.sets.length,
        partials: held?.map((l) => [l.version, l.sets.length]) ?? [],
        queue: queue.length,
        playable: !!document.querySelector('.player'),
      }
    })
  }
  const interrupted = []
  const releaseOld = await delaySuspension(race, String(first.version))
  await press(race, 'Sair do treino')
  await press(race, 'Descartar sessão')
  await press(race, 'Iniciar treino')
  await press(race, 'Concluir série')
  await releaseOld()
  const retained = await stored(race)
  interrupted.push(retained.playable)
  assert.deepEqual(
    [retained.version, retained.sets, retained.partials, retained.queue],
    [second.version, 1, [], 0],
    'O 423 de V1 não converte a série de V2 em parcial',
  )
  await race.reload()
  await race.getByRole('heading', { name: 'Verifique a ficha' }).waitFor()
  await race.getByText('Conecte-se à internet para sincronizar.').waitFor()
  assert.deepEqual(await stored(race), retained, 'Reabrir sem conexão preserva o bloqueio e a série de V2')
  await race.unroute(player)
  const next = race.waitForResponse((r) => r.url().includes('/api/t/') && r.status() === 200)
  await reconnect()
  const checked = await next
  assert.equal(new URL(checked.url()).searchParams.get('active'), String(second.version))
  await button(race, 'Concluir série').waitFor()
  assert.equal((await stored(race)).sets, 1)
  await race.close()

  // Uma cópia sem progresso pode iniciar a própria versão durante um GET sem active.
  // Outra cópia pode descartar a sessão e voltar para a mesma versão em cache.
  const idle = await open(390)
  const running = await open(390)
  for (const page of [idle, running]) {
    await page.goto(url + '/t/' + first.token)
    await button(page, 'Iniciar treino').waitFor()
  }
  const started = running.waitForResponse(
    (r) => new URL(r.url()).searchParams.get('active') === String(second.version),
  )
  await press(running, 'Iniciar treino')
  await started
  await press(running, 'Concluir série')
  await api(
    'restrictions/' + scope,
    {
      revision: (await api('restrictions/' + scope)).revision,
      rules: [{ ...exclusion, target: '73' }],
    },
    'PUT',
  )
  const releaseIdle = await delaySuspension(idle, null)
  await press(idle, 'Iniciar treino')
  await press(idle, 'Concluir série')
  await releaseIdle()
  const afterStart = await stored(idle)
  interrupted.push(afterStart.playable)
  const releaseRunning = await delaySuspension(running, String(second.version))
  await press(running, 'Sair do treino')
  await press(running, 'Descartar sessão')
  await releaseRunning()
  const afterDiscard = await stored(running)
  interrupted.push(afterDiscard.playable)
  assert.deepEqual(
    interrupted,
    [false, false, false],
    'Após o 423, troca, início e descarte ficam bloqueados se a nova leitura falha',
  )
  assert.deepEqual(
    afterStart.partials,
    [[second.version, 1]],
    'A série anterior ao aviso continua disponível para confirmação',
  )
  assert.deepEqual(afterDiscard.partials, [], 'A sessão descartada não deve reaparecer')
  for (const page of [idle, running]) {
    const local = await stored(page)
    assert.equal(local.cached, undefined)
    assert.equal(local.version, undefined)
    assert.equal(local.queue, 0)
    await page.reload()
    await page.getByRole('heading', { name: 'Ficha suspensa' }).waitFor()
    assert.ok(!(await button(page, 'Iniciar treino').isVisible()))
    await page.close()
  }
  // Se a gravação ou a leitura subsequente perder a resposta, não liberar o editor desatualizado.
  const failures = ['consulta do editor', 'resposta da gravação', 'revisão em outra aba']
  const protectedEditor = []
  let submissions = 0
  p.on('request', (request) => {
    if (request.method() === 'PUT' && request.url().includes('/api/restrictions/')) submissions++
  })
  for (const failure of failures) {
    const endpoint = 'restrictions/' + scope
    const rules = await api(endpoint)
    const clean = await api(endpoint, { revision: rules.revision, rules: [] }, 'PUT')
    const current = await api('workspace')
    await api('publication/publish', {
      ...publication,
      previous: current.links[0].version,
      revision: current.revision,
    })
    await p.reload()
    await p.getByText('Link publicado', { exact: true }).waitFor()
    await opener.press('Enter')
    await d.getByText(/nenhuma exclusão/i).waitFor()
    await d.getByLabel('Exercício excluído').selectOption('73')
    await d.locator('button:enabled').filter({ hasText: 'Salvar exclusão' }).waitFor()
    if (failure === 'revisão em outra aba') {
      const concurrent = await api('workspace')
      await api(
        'workspace',
        { revision: concurrent.revision, workspaceId: concurrent.workspaceId, data: concurrent.data },
        'PUT',
      )
    } else if (failure === 'consulta do editor') {
      await p.route('**/api/workspace', (route) => route.abort(), { times: 1 })
    } else {
      await p.route(
        '**/api/restrictions/**',
        async (route) => {
          // Deixar o servidor confirmar a gravação antes de perder a resposta.
          const result = await route.fetch()
          assert.equal(result.status(), 200)
          await route.abort()
        },
        { times: 1 },
      )
    }
    await press(d, 'Salvar exclusão')
    await d.getByRole('alert').waitFor()
    assert.equal((await api(endpoint)).revision, clean.revision + 1)
    await button(d, 'Fechar').click()
    await p.keyboard.press('Escape')
    if (!(await d.isVisible())) continue
    protectedEditor.push(failure)
    if (failure === 'resposta da gravação') {
      // Uma leitura das regras sem o estado do editor ainda não permite fechar.
      await p.route('**/api/workspace', (route) => route.abort(), { times: 1 })
      await press(d, 'Recarregar restrições')
      await d
        .getByRole('alert')
        .filter({ hasText: /Sem conexão/ })
        .waitFor()
      await p.keyboard.press('Escape')
      assert.ok(await d.isVisible())
    }
    if (failure === 'revisão em outra aba') {
      assert.ok(
        await button(d, 'Recarregar página').isVisible(),
        'O conflito do editor precisa oferecer uma saída segura',
      )
      await press(d, 'Recarregar página')
    } else {
      await press(d, 'Recarregar restrições')
      await d.locator('button:enabled').filter({ hasText: 'Concluir' }).waitFor()
      await p.keyboard.press('Escape')
    }
    await p.getByText('Link suspenso', { exact: true }).waitFor()
    assert.ok(await button(p, 'Publicar treino').isDisabled())
    await p.locator('#librarySearch').fill('Supino reto com barra')
    assert.equal(
      await p.locator('.library').getByTitle('Ver Supino reto com barra', { exact: true }).count(),
      0,
    )
    await button(p, 'Baixar PDF').click()
    await p.getByText(/Revise as incompatibilidades antes de baixar/).waitFor()
  }
  assert.deepEqual(protectedEditor, failures, 'O editor deve aguardar a confirmação das restrições')
  assert.equal(submissions, failures.length, 'A recuperação não deve repetir a gravação')
  assert.deepEqual(errors, [])
  console.log('OK · restrições, teclado, importação, ditado, PDF, reconexão, envio parcial e revogação')
  await restrictionTabs(browser, url)
} finally {
  await browser?.close()
  await stop()
}
