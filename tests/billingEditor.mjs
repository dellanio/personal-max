import assert from 'node:assert/strict'

export async function billingEditor({ page, url, stripe, call, button, workspaceId, name }) {
  const route = 'billing/' + workspaceId
  await call(route + '/connect', {})
  const receipt = async () => {
    const { revision, data } = await call('workspace')
    const student = data.students[1]
    await call(route + '/receipt', { revision, student: student.id, invoice: student.invoices[0].id })
    return [...stripe.sessions.values()].at(-1)
  }
  const session = await receipt()
  await page.goto(url)
  const note = page.locator('#notes')
  const load = page.locator('.workout .load input').first()
  const initialLoad = await load.inputValue()
  const undo = page.getByTitle('Desfazer', { exact: true })
  const redo = page.getByTitle('Refazer', { exact: true })
  const saved = page.locator('.editorFooter span').filter({ hasText: /Alterações salvas|Falha ao salvar/ })
  const workspace = () => call('workspace')
  const invoice = (data) => data.students[1].invoices[0]
  const workout = (data) => data.students[0].weeks[0].blocks[0]
  const written = (status) =>
    page.waitForResponse(
      (r) => r.url() === url + '/api/workspace' && r.request().method() === 'PUT' && r.status() === status,
    )
  async function expectSaved(expectedLoad, paid) {
    await saved.waitFor()
    assert.equal(await saved.innerText(), 'Alterações salvas')
    const { data } = await workspace()
    assert.equal(workout(data).note, 'Rascunho preservado')
    assert.equal(workout(data).rows[0].load, expectedLoad)
    assert.equal(invoice(data).paid, paid)
  }
  async function duringSave(state, edit) {
    // Deliver a signed event between editing and the real server's revision check.
    const rejected = written(409)
    await page.route(
      '**/api/workspace',
      async (route) => {
        session.state = state
        const type = state === 'paid' ? 'checkout.session.completed' : 'charge.refunded'
        assert.equal((await stripe.send(stripe.event(session, type), true)).status, 200)
        const response = await route.fetch()
        if (state === 'paid') await load.fill('33')
        await route.fulfill({ response })
      },
      { times: 1 },
    )
    await edit()
    await rejected
  }
  await duringSave('paid', () => note.fill('Rascunho preservado'))
  const paid = invoice((await workspace()).data).paid
  assert.match(paid, /^\d{4}-/)
  await expectSaved('33', paid)
  await undo.click()
  await expectSaved(initialLoad, paid)
  await redo.click()
  await expectSaved('33', paid)

  await duringSave('refunded', () => undo.click())
  await expectSaved(initialLoad, '')
  await redo.click()
  await expectSaved('33', '')

  const next = await receipt()
  next.state = 'paid'
  assert.equal((await stripe.send(stripe.event(next), true)).status, 200)
  const refreshed = page.waitForResponse(
    (r) => r.url() === url + '/api/workspace' && r.request().method() === 'GET',
  )
  await load.focus()
  await page.evaluate(() => window.dispatchEvent(new Event('focus')))
  await refreshed
  const paidAgain = invoice((await workspace()).data).paid
  assert.match(paidAgain, /^\d{4}-/)
  await undo.click()
  await expectSaved(initialLoad, paidAgain)
  assert.equal(await button('Tentar novamente').isVisible(), false)

  const current = await workspace()
  workout(current.data).note = 'Alteração concorrente da equipe'
  await call('workspace', { workspaceId, data: current.data, revision: current.revision }, 'PUT')
  const conflict = written(409)
  await note.fill('Edição local em conflito')
  await conflict
  await button('Tentar novamente').waitFor()
  const retry = written(409)
  await button('Tentar novamente').click()
  await retry
  assert.equal(await note.inputValue(), 'Edição local em conflito')
  assert.equal(workout((await workspace()).data).note, 'Alteração concorrente da equipe')

  // A user editing an invoice must explicitly resolve even an invoice-only conflict.
  await page.reload()
  await button('Gestão').click()
  await button('Financeiro').click()
  await button('Opções da cobrança de ' + name).click()
  await button('Editar cobrança').click()
  const amount = page.getByLabel('Valor (R$)')
  await amount.fill('175,00')
  const before = await workspace()
  before.data.students[0].invoices[0].amount = 17000
  await call('workspace', { workspaceId, revision: before.revision, data: before.data }, 'PUT')
  const invoiceConflict = written(409)
  await button('Salvar alterações').click()
  await invoiceConflict
  await page.getByRole('dialog').getByRole('alert').waitFor()
  assert.equal(await amount.inputValue(), '175,00')
  assert.equal((await workspace()).data.students[0].invoices[0].amount, 17000)
  await page.keyboard.press('Escape')
  console.log('OK · baixa e estorno durante a edição, desfazer, refazer e conflitos reais')
}
