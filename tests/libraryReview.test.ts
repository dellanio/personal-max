import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { catalog } from '../scripts/libraryCandidates.ts'
import { validApproval, type Inventory } from '../scripts/libraryAudit.ts'
import { reviewQueue, applyReviews } from '../scripts/libraryReview.ts'
import { parseReport, mergeReviews, type Opinion } from '../tools/review/decisions.ts'

const inventory: Inventory = JSON.parse(readFileSync('docs/biblioteca/revisoes.json', 'utf8'))
// Keep local test opinions independent of the actual reviewers and decisions.
delete inventory.changes.f148.coach
delete inventory.changes.f148.rights
delete inventory.changes.f148.returned
const queue = reviewQueue(catalog, inventory)
const sample = (role: Opinion['role']): Opinion => ({
  role,
  id: 'f148',
  by: 'Teste 02',
  date: '2026-01-31',
  decision: 'approved',
  signature: inventory.changes.f148.signature,
  note: 'Anotação interna de teste',
})
const report = (...opinions: Opinion[]) => ({ format: 'personalmax-revisao-1', opinions })

test('O kit segue a fila, separa o piloto e distribui as 390 mudanças em 30 grupos de 13', () => {
  assert.equal(queue.length, 390)
  assert.deepEqual(
    queue.filter((e) => e.pilot).map((e) => e.id),
    ['f148', 'f38', 'f49', 'f57', 'f76', 'f85', 'pm001', 'pm002', 'pm003', 'pm004', 'f40', 'f97'],
  )
  assert.equal(new Set(queue.map((e) => e.id)).size, 390)
  for (let batch = 1; batch <= 3; batch++) {
    const rows = queue.filter((e) => e.batch === batch)
    assert.equal(rows.length, 130)
    assert.equal(rows.filter((e) => e.existing).length, 20)
    for (let group = 1; group <= 10; group++) {
      const panel = rows.filter((e) => e.group === group)
      assert.equal(panel.length, 13)
      assert.equal(panel.filter((e) => e.video).length, group <= 2 ? 10 : 9)
    }
  }
  for (const e of queue) {
    assert.ok(e.execution && e.mistake && e.credit && e.license && e.origin)
    assert.ok([e.image, e.video || e.secondImage].every((url) => url?.startsWith('media/')))
    assert.equal(e.signature, inventory.changes[e.id].signature)
    assert.ok(e.options.every((option) => option.equipment !== e.equipment))
  }
  assert.ok(queue.find((e) => e.id === 'pm326')?.options.some((e) => e.id === 'f85'))
})

test('Registro humano exige data possível, identificador de responsável e conteúdo exato', () => {
  const valid = sample('coach')
  assert.ok(validApproval(valid, valid.signature))
  for (const invalid of ['2025-02-29', '2024-06-31', '2099-01-01', '2025-5-1', '']) {
    assert.ok(!validApproval({ ...valid, date: invalid }, valid.signature), invalid)
  }
  assert.ok(!validApproval({ ...valid, by: '   ' }, valid.signature))
  assert.ok(!validApproval({ ...valid, by: 'a\nb' }, valid.signature))
  assert.ok(!validApproval(valid, 'a'.repeat(64)))
})

test('Importar pareceres exige confirmação por papel e nunca copia observações para o inventário', () => {
  const rights = sample('rights'),
    coach = sample('coach')
  const original = structuredClone(inventory)
  const once = applyReviews(original, report(rights))
  assert.ok(!original.changes.f148.rights)
  assert.ok(!once.changes.f148.coach)
  assert.deepEqual(once.changes.f148.rights, {
    by: rights.by,
    date: rights.date,
    signature: rights.signature,
  })
  const both = applyReviews(once, report(rights, coach))
  assert.ok(both.changes.f148.coach)
  assert.ok(!JSON.stringify(both).includes(rights.note))
  assert.deepEqual(applyReviews(both, report(coach)), both)
  const declined = applyReviews(both, report({ ...coach, decision: 'changes' }))
  assert.ok(!declined.changes.f148.coach)
  assert.ok(declined.changes.f148.rights)
  assert.throws(() => applyReviews(both, report({ ...coach, by: 'Outra equipe' })))
  assert.throws(() => applyReviews(both, report({ ...coach, decision: 'changes', date: '2025-01-01' })))
})

test('Recusa carga desconhecida, itens duplicados, revisão obsoleta e conflitos no mesmo papel', () => {
  const one = sample('coach'),
    two = sample('rights')
  for (const data of [
    null,
    {},
    [],
    report(),
    report(one, one),
    { ...report(one), format: 'outra-versao' },
    report({ ...one, id: '__proto__' }),
    report({ ...one, id: '615' }),
    report({ ...one, decision: 'changes', note: ' ' }),
    report({ ...one, signature: '4'.repeat(64) }),
    report({ ...one, by: ' ' }),
    report({ ...one, date: '2026-02-30' }),
    report({ ...one, note: 'z'.repeat(1400) }),
    { ...report(one), extra: true },
    report({ ...one, by: 'ma@il.com' }),
  ])
    assert.throws(() => parseReport(data, queue))
  const loaded = parseReport(report(one, two), queue)
  assert.equal(loaded.length, 2)
  assert.deepEqual(mergeReviews([one], loaded), loaded)
  assert.throws(() => mergeReviews(loaded, [{ ...one, decision: 'changes' }]))
  assert.throws(() => applyReviews(inventory, report(one, { ...two, signature: '0'.repeat(64) })))
})

test('Um pedido de ajuste bloqueia a mesma versão até que o conteúdo mude', () => {
  const opinion = { ...sample('coach'), decision: 'changes' as const }
  const open = applyReviews(inventory, report(opinion))
  assert.deepEqual(open.changes.f148.returned?.coach, {
    by: opinion.by,
    date: opinion.date,
    signature: opinion.signature,
  })
  assert.ok(!JSON.stringify(open).includes(opinion.note))
  assert.deepEqual(applyReviews(open, report(opinion)), open)
  assert.throws(() => applyReviews(open, report(sample('coach'))), /ajuste/)
  const updatedQueue = reviewQueue(catalog, open)
  assert.throws(() => parseReport(report(sample('coach')), updatedQueue), /ajuste/)
  assert.deepEqual(parseReport(report(opinion), updatedQueue), [opinion])
  assert.deepEqual(parseReport(report(sample('rights')), updatedQueue), [sample('rights')])
  assert.throws(() => applyReviews(open, report({ ...sample('coach'), date: '2026-02-10' })), /ajuste/)
  const changed = structuredClone(open)
  changed.changes.f148.signature = 'c'.repeat(64)
  const revised = applyReviews(
    changed,
    report({ ...sample('coach'), signature: changed.changes.f148.signature }),
  )
  assert.ok(revised.changes.f148.coach)
  assert.ok(!revised.changes.f148.returned)
})

test('A aprovação cobre também os nomes, equipamentos e IDs das alternativas exibidas no painel', async () => {
  const { signature } = await import('../scripts/libraryAudit.ts')
  const { technique } = await import('../src/technique.ts')
  const e = catalog.find((e) => e.id === 'pm326')!
  const source = inventory.changes[e.id]
  const sign = (entries: typeof catalog) => signature(e, technique(e.id), source, 'public', entries)
  assert.equal(sign(catalog), source.signature)
  assert.notEqual(sign(catalog.filter((e) => e.id !== 'f85')), source.signature)
  assert.notEqual(
    sign(catalog.map((a) => (a.id === 'f85' ? { ...a, name: 'Rotação interna' } : a))),
    source.signature,
  )
  assert.notEqual(
    sign(catalog.map((a) => (a.id === 'f85' ? { ...a, equipment: 'Máquina' } : a))),
    source.signature,
  )
  assert.equal(sign(catalog.filter((a) => a.id !== 'pm001')), source.signature)
})

test('As contagens de revisão concordam com um item, vários ou nenhum', async () => {
  const { quantity } = await import('../tools/review/decisions.ts')
  assert.equal(quantity(0, 'pedido', 'pedidos'), '0 pedidos')
  assert.equal(quantity(1, 'pedido', 'pedidos'), '1 pedido')
  assert.equal(quantity(2, 'parecer', 'pareceres'), '2 pareceres')
})

test('Recalcula apenas o conteúdo corrigido e suas alternativas sem reaproveitar aprovações', async () => {
  const { refreshSignatures } = await import('../scripts/libraryReview.ts')
  const reviewed = applyReviews(inventory, report(sample('rights'), sample('coach')))
  const approved = structuredClone(reviewed)
  const baseline = refreshSignatures(catalog, reviewed, 'public')
  assert.deepEqual(baseline.ids, [])
  assert.deepEqual(baseline.inventory, approved)
  const edits = catalog.map((e) => (e.id === 'f148' ? { ...e, aliases: 'nova descrição' } : e))
  const correction = refreshSignatures(edits, reviewed, 'public')
  assert.deepEqual(correction.ids, ['f148'])
  assert.deepEqual(reviewed, approved)
  assert.deepEqual(correction.inventory.base, inventory.base)
  const current = correction.inventory.changes.f148
  assert.notEqual(current.signature, approved.changes.f148.signature)
  assert.ok(!current.coach && !current.rights)
  assert.throws(() => applyReviews(correction.inventory, report(sample('coach'))), /desatualizada/)
  const declined = applyReviews(reviewed, report({ ...sample('coach'), decision: 'changes' }))
  const same = refreshSignatures(catalog, declined, 'public')
  assert.deepEqual(same.inventory, declined)
  assert.throws(() => applyReviews(same.inventory, report(sample('coach'))), /ajuste/)
  const renamed = catalog.map((e) => (e.id === 'f85' ? { ...e, name: 'Nome ajustado' } : e))
  const linked = refreshSignatures(renamed, reviewed, 'public')
  assert.ok(linked.ids.includes('f85') && linked.ids.includes('pm326'))
  assert.deepEqual(linked.inventory.changes.f148, approved.changes.f148)
})
