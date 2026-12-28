import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, existsSync } from 'node:fs'
import { catalog, categories } from '../src/catalog.ts'
import { id, today, snapshot, newRow } from '../src/model.ts'
import { seed } from '../server/seed.ts'
import { launch } from './fixture.ts'

test('Todas as mídias do catálogo estão disponíveis e identificadas', () => {
  const credits = readFileSync('public/creditos.txt', 'utf8')
  assert.equal(new Set(catalog.map((x) => x.id)).size, catalog.length)
  assert.equal(new Set(catalog.map((x) => x.name)).size, catalog.length)
  assert.ok(catalog.length >= 600 && catalog.filter((e) => e.video).length >= 400)
  assert.deepEqual([...categories].sort(), [
    'Alongamento',
    'Cardio',
    'Core',
    'Força',
    'Funcional',
    'Liberação',
    'Mobilidade',
    'Pliometria',
  ])
  for (const entry of catalog) {
    assert.ok(credits.includes(entry.name + ' — '), entry.name)
    assert.ok(entry.image && (entry.video || entry.secondImage), entry.name)
    if (entry.secondImage) {
      assert.notEqual(entry.image, entry.secondImage)
      assert.ok(!readFileSync('public' + entry.image).equals(readFileSync('public' + entry.secondImage)))
    }
    for (const path of [entry.image, entry.secondImage, entry.video])
      if (path) assert.ok(existsSync('public' + path))
  }
})
test('Uma nova ficha de corda tem vídeo e conserva as fotos e o ID da versão 1.1', () => {
  const w = seed(true)
  const s = w.students[0],
    block = s.weeks[0].blocks[0]
  block.rows = [newRow('f148')]
  const current = catalog.find((e) => e.id === 'f148')!
  const original = { ...current, image: '/media/f148.webp', secondImage: '/media/f148-2.webp', video: '' }
  const previous = JSON.stringify(snapshot(w, s.id, block.id, [original], 1))
  const after = snapshot(w, s.id, block.id, catalog, 2)!
  assert.deepEqual(
    after.library.map((e) => e.id),
    ['f148'],
  )
  assert.match(after.library[0].video, /^\/media\/f148-v[1-9]\d*\.mp4$/)
  assert.equal(after.library[0].video, current.video)
  assert.equal(after.library[0].image, current.image)
  assert.equal(after.library[0].secondImage, undefined)
  const before = JSON.parse(previous)
  assert.equal(before.block.rows[0].exercise, after.block.rows[0].exercise)
  assert.equal(before.library[0].video, '')
  for (const path of [before.library[0].image, before.library[0].secondImage]) {
    assert.ok(readFileSync('public' + path).length > 0)
  }
})

test('O piloto cobre os quinze equipamentos e as oito categorias originais em vídeo', () => {
  const films = catalog.filter((e) => e.video)
  for (const id of [
    'f148',
    'f38',
    'f49',
    'f57',
    'f76',
    'f85',
    'f40',
    'f97',
    'pm001',
    'pm002',
    'pm003',
    'pm004',
  ]) {
    assert.ok(
      films.some((e) => e.id === id),
      id,
    )
  }
  const kit = new Set(films.map((e) => e.equipment))
  for (const item of [
    'Barra',
    'Máquina',
    'Polia',
    'Halteres',
    'Peso corporal',
    'Kettlebell',
    'Caixa',
    'Trenó',
    'Bola medicinal',
    'Fita de suspensão',
    'Bola suíça',
    'Elástico',
    'Rolo',
    'Banco',
    'Corda',
  ])
    assert.ok(kit.has(item), item)
  assert.equal(new Set(films.map((e) => e.kind)).size, 8)
})

test('API com bancos temporários', async (t) => {
  const { url, stop } = await launch(3917)
  t.after(stop)
  function client() {
    let cookie = ''
    return async (path: string, body?: unknown, status = 200, method = body ? 'POST' : 'GET') => {
      const response = await fetch(url + '/api/' + path, {
        method,
        headers: {
          'X-Personal-Max': '1',
          cookie,
          ...(body instanceof FormData ? {} : { 'Content-Type': 'application/json' }),
        },
        body: body instanceof FormData ? body : JSON.stringify(body),
      })
      const session = response.headers.get('set-cookie')
      if (session) cookie = session.split(';')[0]
      const value = await response.json()
      assert.equal(response.status, status, [path, response.status, value?.message].join(' '))
      return value
    }
  }
  const request = client(),
    other = client(),
    student = client()
  await request('demo', {})
  await other('demo', {})
  const { data, revision, workspaceId } = await request('workspace')
  const s = data.students[0],
    b = s.weeks[0].blocks[0]
  const pair = { block: b.id, student: s.id, revision, workspaceId, previous: 0 }
  let key = '',
    version = 0
  await t.test('Isola cada personal e bloqueia escrita sem cabeçalho', async () => {
    assert.notEqual((await other('workspace')).data.students[0].id, s.id)
    await other('publication/publish', pair, 409)
    await other('workspace', { data, revision, workspaceId }, 409, 'PUT')
    await other(
      'publication/publish',
      { ...pair, workspaceId: (await other('workspace')).workspaceId },
      404,
    )
    assert.equal((await fetch(url + '/api/demo', { method: 'POST' })).status, 403)
  })
  const path = 'assessments/' + workspaceId + '/' + s.id
  await t.test(
    'Avaliações privadas, com controle de versão e isoladas de outras contas e alunos',
    async () => {
      const input = {
        date: '2025-01-14',
        values: { weight: 76.2, height: 175 },
        routine: 'REGISTRO_CONFIDENCIAL',
        method: '',
        notes: '',
        limits: '',
      }
      await student(path, undefined, 401)
      await other(path, undefined, 404)
      await other(path, input, 404)
      await request(path, { ...input, values: {} }, 400)
      await request(path, { ...input, date: '2099-12-31' }, 400)
      await request(path, { ...input, values: { weight: -1 } }, 400)
      await request(path, { ...input, values: { bmi: 23 } }, 400)
      const a = await request(path, input)
      assert.deepEqual(await request(path), [a])
      const wrong = 'assessments/' + workspaceId + '/' + data.students[1].id
      assert.deepEqual(await request(wrong), [])
      await request(wrong + '/' + a.id, { revision: 1 }, 409, 'DELETE')
      await other(path + '/' + a.id, { revision: 1 }, 404, 'DELETE')
      const edit = { ...input, revision: 1, values: { weight: 66.5 } }
      const result = await request(path + '/' + a.id, edit, 200, 'PUT')
      assert.equal(result.revision, 2)
      await request(path + '/' + a.id, edit, 409, 'PUT')
      await request(path + '/' + a.id, { revision: 1 }, 409, 'DELETE')
      assert.ok(!JSON.stringify(await request('workspace')).includes('REGISTRO_CONFIDENCIAL'))
      await student('assist', {}, 401)
      await request('assist', { prompt: 'dois exercícios', student: s.id }, 400)
    },
  )
  await t.test('Compartilha somente uma ficha e mantém o rascunho privado', async () => {
    const published = await request('publication/publish', pair)
    key = published.token
    version = published.version
    await request('publication/publish', pair, 409)
    pair.previous = version
    const publishedData = await student('t/' + key)
    assert.ok(!JSON.stringify(publishedData).includes('REGISTRO_CONFIDENCIAL'))
    const { sheet } = publishedData
    assert.equal(sheet.student.name, s.name)
    assert.equal(sheet.library.length, 6)
    assert.equal(sheet.student.weeks, undefined)
    assert.equal(sheet.student.last, undefined)
    assert.equal(await student('workspace'), null)
    b.title = 'Título modificado'
    pair.revision = (await request('workspace', { data, revision, workspaceId }, 200, 'PUT')).revision
    await request('workspace', { data, revision, workspaceId }, 409, 'PUT')
    assert.notEqual((await student('t/' + key)).sheet.block.title, b.title)
  })
  await t.test('Valida e sincroniza registros sem duplicação depois de republicar', async () => {
    const current = await request('publication/publish', pair)
    pair.previous = current.version
    assert.equal(current.token, key)
    const sets = b.rows.flatMap((r: any) =>
      Array.from({ length: Number(r.sets) }, (_, i) => ({
        row: r.id,
        set: i + 1,
        reps: r.reps,
        load: '32,5',
      })),
    )
    const log = { sets, manual: false, date: today(), version, id: id(), duration: 1200 }
    await student('t/' + key, { ...log, sets: sets.slice(1) }, 400)
    await student('t/' + key, log)
    await student('t/' + key, log)
    const history = (await request('workspace')).logs
    assert.equal(history.length, 1)
    assert.equal(history[0].sets[0].load, '32,5')
    assert.equal((await other('workspace')).logs.length, 0)
  })
  await t.test('Desfaz, protege ficha ativa, revoga e gera outro endereço', async () => {
    pair.previous = (await request('publication/undo', pair)).version
    assert.equal((await student('t/' + key)).sheet.block.title, 'Peito e tríceps')
    await request(
      'workspace',
      { workspaceId, data: { ...data, students: [] }, revision: pair.revision },
      409,
      'PUT',
    )
    await request('publication/revoke', pair)
    pair.previous = 0
    await student('t/' + key, undefined, 404)
    const next = await request('publication/publish', pair)
    pair.previous = next.version
    assert.notEqual(next.token, key)
    await student('t/' + key, undefined, 404)
    pair.previous = (await request('publication/undo', pair)).version
    await student('t/' + next.token, undefined, 404)
  })
  await t.test('Excluir aluno sem links ativos apaga registros e publicações', async () => {
    const students = data.students.filter((person: { id: string }) => person.id !== s.id)
    await request(
      'workspace',
      { data: { ...data, students }, revision: pair.revision, workspaceId },
      200,
      'PUT',
    )
    const state = await request('workspace')
    assert.deepEqual(state.events, [])
    assert.deepEqual(state.logs, [])
    await request(path, undefined, 404)
    await request('workspace', { workspaceId, data, revision: state.revision }, 200, 'PUT')
    assert.deepEqual(await request(path), [])
  })
  await t.test('Conta real começa vazia e exige senha', async () => {
    const a = client(),
      user = { email: 'personal@example.org', password: 'longa-senha-123', name: 'Personal Exemplo' }
    await a('register', user)
    const home = await a('workspace')
    assert.equal(home.data.students.length, 0)
    await a('logout', {})
    assert.equal(await a('workspace'), null)
    await a('login', { ...user, password: 'invalida' }, 401)
    await a('login', user)
    assert.equal((await a('workspace')).data.trainer.name, user.name)
    await other('register', user, 409)
  })
  await t.test('Converte vídeo enviado e disponibiliza miniatura', async () => {
    const file = new FormData()
    file.set('file', new Blob([readFileSync('public/media/73.mp4')], { type: 'video/mp4' }), 'exemplo.mp4')
    const uploaded = await request('upload', file)
    assert.match(uploaded.image, /\.webp$/)
    assert.match(uploaded.video, /\.mp4$/)
    assert.equal((await fetch(url + uploaded.video)).status, 200)
  })
})
