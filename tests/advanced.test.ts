import { test } from 'node:test'
import assert from 'node:assert/strict'
import { DatabaseSync } from 'node:sqlite'
import { mkdtempSync, readFileSync, statSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { estimate, type Protocol } from '../src/skinfolds.ts'
import { assessment } from '../server/schema.ts'
import { parsePdfPages, type TextRun } from '../src/pdfTable.ts'
import { openVault } from '../server/vault.ts'
import { launch } from './fixture.ts'
import sharp from 'sharp'
const third: Protocol = { count: 3, equation: 'F', age: 30, mm: { triceps: 15, suprailiac: 15, thigh: 20 } }
test('Equações com 3 e 7 dobras, faixas, unidades e consistência na API', () => {
  const first = estimate(third)!
  assert.equal(first.sum, 50)
  assert.equal(first.fat, 20.8)
  assert.ok(Math.abs(first.density - 1.0514211) < 1e-8)
  assert.equal(estimate({ ...third, equation: 'M', mm: { chest: 15, abdomen: 15, thigh: 20 } })?.fat, 15.1)
  assert.equal(estimate({ ...third, age: 17 }), undefined)
  assert.equal(estimate({ ...third, age: 56 }), undefined)
  assert.equal(estimate({ ...third, equation: 'M' }), undefined)
  const seven: Protocol = {
    ...third,
    count: 7,
    mm: { axillary: 10, subscapular: 10, chest: 15, abdomen: 15, ...third.mm },
  }
  assert.ok(Math.abs(estimate(seven)!.density - 1.0517806) < 1e-8)
  assert.ok(Math.abs(estimate({ ...seven, equation: 'M' })!.density - 1.0653532) < 1e-8)
  const input = {
    date: '2025-08-20',
    values: { fat: first.fat },
    protocol: third,
    method: first.method,
    notes: '',
    limits: '',
    routine: '',
  }
  assert.ok(assessment.safeParse(input).success)
  assert.ok(!assessment.safeParse({ ...input, values: { fat: 16.7 } }).success)
  assert.ok(!assessment.safeParse({ ...input, protocol: { ...third, mm: { triceps: 15 } } }).success)
})
test('PDF com linhas compactas, grupos, páginas sem texto e omissão das notas privadas', () => {
  const lines = (values: string[]): TextRun[] =>
    values.map((text, i) => ({ text, x: 20, y: 700 - i * 14, font: 'abc', size: 10 }))
  const table = parsePdfPages([
    lines([
      'Nome do aluno',
      'Treino A - Braços',
      '• Rosca direta 3 x 10-12 7,5 kg 60 s',
      'ANAMNESE PRIVADA',
    ]),
    [],
    lines(['Treino B', '1. Leg press 45° 4x10 50kg 90s']),
  ])
  assert.deepEqual(table.rows[1].slice(0, 6), ['Rosca direta', 'Braços', '3', '10-12', '7,5', '60 s'])
  assert.equal(table.rows[2][0], 'Leg press 45°')
  assert.equal(table.rows[2][1], 'Treino B')
  assert.deepEqual(table.pdf?.empty, [2])
  assert.doesNotMatch(JSON.stringify(table.rows), /PRIVADA|Nome do aluno/)
  assert.throws(() => parsePdfPages([[]]), /sem texto selecionável/)
  assert.throws(() => parsePdfPages([lines(['Um texto sem prescrição'])]), /Nenhuma série/)
})
test('Atualiza avaliações da versão anterior, preserva revisões e reabre o banco com a chave local', (t) => {
  const dir = mkdtempSync(join(tmpdir(), 'pm-vault-'))
  t.after(() => rmSync(dir, { recursive: true, force: true }))
  const path = join(dir, 'db.sqlite')
  const db = new DatabaseSync(path)
  db.exec(`CREATE TABLE owners(id TEXT PRIMARY KEY);
 CREATE TABLE assessments(owner TEXT,student TEXT,id TEXT,revision INTEGER,data TEXT,PRIMARY KEY(owner,student,id));`)
  const ref = { owner: 'a', student: 's', id: 'r', revision: 4 }
  const entry = { date: '2025-01-01', notes: 'PRIVADO', values: { weight: 80 } }
  db.prepare('INSERT INTO assessments VALUES(?,?,?,?,?)').run('a', 's', 'r', 4, JSON.stringify(entry))
  const vault = openVault(db, dir)
  const stored = db.prepare('SELECT data,revision FROM assessments').get()!
  assert.equal(stored.revision, 4)
  assert.doesNotMatch(String(stored.data), /PRIVADO/)
  assert.deepEqual(vault.unpack(String(stored.data), ref), entry)
  assert.equal(statSync(join(dir, 'assessments.key')).mode & 0o077, 0)
  db.close()
  const reopened = new DatabaseSync(path)
  const second = openVault(reopened, dir)
  assert.deepEqual(second.unpack(String(stored.data), ref), entry)
  assert.throws(() => openVault(reopened, dir, join(dir, 'missing.key')), /chave/)
  reopened.close()
})
test('Fotos privadas exigem autorização, respeitam versão e somem ao excluir avaliação ou aluno', async (t) => {
  const { url, stop, folder } = await launch(3922)
  t.after(stop)
  const req = async (path: string, cookie = '', body?: FormData | object, method = body ? 'POST' : 'GET') =>
    fetch(url + '/api/' + path, {
      method,
      headers: {
        cookie,
        'X-Personal-Max': '1',
        ...(body instanceof FormData ? {} : { 'content-type': 'application/json' }),
      },
      body: body instanceof FormData ? body : JSON.stringify(body),
    })
  const session = async () => (await req('demo', '', {})).headers.get('set-cookie')!.split(';')[0]
  const owner = await session(),
    other = await session()
  const { workspaceId, data, revision } = await (await req('workspace', owner)).json()
  const student = data.students[0].id
  const base = 'assessments/' + workspaceId + '/' + student
  const record = {
    date: '2025-08-20',
    values: { weight: 73 },
    method: '',
    notes: 'MENSAGEM_PRIVADA',
    limits: '',
    routine: '',
  }
  const add = async () => (await (await req(base, owner, record)).json()).id
  const id = await add()
  const route = base + '/' + id + '/photos/front'
  const file = (authorized: string, previous = '', bad = false) => {
    const form = new FormData()
    form.set(
      'photo',
      new Blob([bad ? 'arquivo inválido' : readFileSync('public/icon-192.png')], { type: 'image/png' }),
      'private.png',
    )
    form.set('authorized', authorized)
    form.set('previous', previous)
    return form
  }
  assert.equal((await req(route, owner, file('no'))).status, 400)
  assert.equal((await req(route, owner, file('yes', '', true))).status, 400)
  assert.equal((await req(route, other, file('yes'))).status, 404)
  const photo = await (await req(route, owner, file('yes'))).json()
  assert.ok(photo.version)
  const path = route + '?v=' + photo.version
  assert.equal((await req(path)).status, 401)
  assert.equal((await req(path, other)).status, 404)
  const response = await req(path, owner)
  assert.equal(response.status, 200)
  assert.equal(response.headers.get('cache-control'), 'no-store')
  const bytes = Buffer.from(await response.arrayBuffer())
  const meta = await sharp(bytes).metadata()
  assert.equal(meta.format, 'webp')
  assert.equal(meta.exif, undefined)
  assert.equal((await req(route, owner, file('yes'))).status, 409)
  const updated = await (await req(route, owner, file('yes', photo.version))).json()
  assert.notEqual(updated.version, photo.version)
  assert.equal((await req(path, owner)).status, 404)
  assert.equal((await req(route, owner, { version: photo.version }, 'DELETE')).status, 409)
  const db = new DatabaseSync(join(folder, 'personal.sqlite'), { readOnly: true })
  t.after(() => db.close())
  const count = () => db.prepare('SELECT count(*) AS n FROM assessment_photos').get()!.n
  assert.equal(count(), 1)
  const binary = db.prepare('SELECT content FROM assessment_photos').get()!.content as Uint8Array
  assert.ok(!Buffer.from(binary).includes(bytes))
  assert.equal((await req(base + '/' + id, owner, { revision: 1 }, 'DELETE')).status, 200)
  assert.equal(count(), 0)
  const second = await add()
  assert.equal((await req(base + '/' + second + '/photos/front', owner, file('yes'))).status, 200)
  assert.equal(count(), 1)
  data.students.shift()
  assert.equal((await req('workspace', owner, { workspaceId, data, revision }, 'PUT')).status, 200)
  assert.equal(count(), 0)
  assert.equal((await req('dictation', '', {})).status, 401)
  assert.equal((await req('dictation', owner, {})).status, 415)
  const silence = await fetch(url + '/api/dictation', {
    method: 'POST',
    headers: { cookie: owner, 'X-Personal-Max': '1', 'Content-Type': 'application/octet-stream' },
    body: Buffer.alloc(64000),
  })
  assert.equal(silence.status, 422)
})
