import assert from 'node:assert/strict'
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  truncateSync,
  writeFileSync,
} from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'
import { makeSnapshot } from './snapshot.ts'

test('B02 recupera só a cópia cifrada, com a chave separada, e recusa uma cópia incompleta', (t) => {
  const dir = mkdtempSync(join(tmpdir(), 'pm-restore-'))
  t.after(() => rmSync(dir, { recursive: true, force: true }))
  const trial = join(dir, 'trial')
  const dest = join(dir, 'mount')
  mkdirSync(dest)
  writeFileSync(join(dest, 'outro'), 'preservar')
  mkdirSync(join(trial, 'data/uploads/vazio'), { recursive: true })
  const contents = {
    key: 'CHAVE_FICTICIA_SEPARADA',
    'data/personal.sqlite': 'DADOS_FICTICIOS',
    'data/personal.sqlite-wal': 'ALTERACOES_FICTICIAS',
    'data/uploads/foto': 'FOTO_FICTICIA',
  }
  for (const [file, data] of Object.entries(contents)) writeFileSync(join(trial, file), data)
  const copy = makeSnapshot(trial, dest)
  try {
    const bytes = readFileSync(copy.archive)
    assert.equal(readdirSync(dest).length, 2)
    assert.equal(bytes.subarray(0, 2).equals(Buffer.from('PK')), false)
    for (const [file, data] of Object.entries(contents)) {
      assert.equal(bytes.includes(data), false)
      writeFileSync(join(trial, file), 'posterior')
    }
    const restored = copy.restore()
    assert.notEqual(restored, trial)
    assert.ok(existsSync(join(restored, 'data/uploads/vazio')))
    for (const [file, data] of Object.entries(contents))
      assert.equal(readFileSync(join(restored, file), 'utf8'), data)
    truncateSync(copy.archive, Math.floor(bytes.length / 2))
    const before = readdirSync(dir)
    assert.throws(() => copy.restore(), /cópia cifrada/)
    assert.deepEqual(readdirSync(dir), before)
  } finally {
    copy.dispose()
  }
  assert.deepEqual(readdirSync(dest), ['outro'])
  assert.equal(readFileSync(join(dest, 'outro'), 'utf8'), 'preservar')
})
