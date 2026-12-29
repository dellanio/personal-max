// Optional compatibility rehearsal. Run after check:release in a clone with local history.
// Use only pinned source trees. Never start the server on a user's data directory.
import assert from 'node:assert/strict'
import { execFileSync, spawn } from 'node:child_process'
import { once } from 'node:events'
import { existsSync, mkdirSync, mkdtempSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { dirname, isAbsolute, resolve, sep } from 'node:path'
import { DatabaseSync } from 'node:sqlite'
import { pathToFileURL } from 'node:url'
import { strFromU8, unzipSync } from 'fflate'
import { makeSnapshot } from './snapshot.ts'
import { prepareWithdrawals } from './pilotRecovery.mjs'
import { prepareRecovery } from './recovery.mjs'
import { mailbox } from './mailbox.mjs'

const history = {
  1.1: 'd459c134adb490dbf46b11d312432b86a3020200',
  1.2: '5cf63048106d6c58a7fb7a855e54353fe1ded9e7',
  1.3: '1b4bfad151817bdf208b832a3839f8de4e148e80',
  1.4: '2193f043ca8774ee12ca6c81c0dcaa441a30f173',
  1.5: '082c513146f19a7d91c1b73a08af4647e92c7571',
}
assert.ok(existsSync('dist/.vite/library.json'), 'Execute npm run check:release antes do ensaio.')
const destination = process.env.PM_TEST_BACKUP_DIR
if (destination !== undefined)
  assert.ok(
    isAbsolute(destination) && statSync(destination, { throwIfNoEntry: false })?.isDirectory(),
    'PM_TEST_BACKUP_DIR exige um diretório absoluto existente.',
  )
const temp = mkdtempSync(resolve('test-results/upgrade-'))
const port = 4156

function extract(version, sha) {
  const root = resolve(temp, version)
  const zip = execFileSync('git', ['archive', '--format=zip', sha, '--', 'src', 'server', 'package.json'], {
    maxBuffer: 16 * 1024 * 1024,
    env: { ...process.env, GIT_NO_LAZY_FETCH: '1' },
  })
  for (const [name, bytes] of Object.entries(unzipSync(zip))) {
    if (name.endsWith('/')) continue
    const path = resolve(root, name)
    assert.ok(path.startsWith(root + sep))
    mkdirSync(dirname(path), { recursive: true })
    writeFileSync(path, bytes)
  }
}

// A client keeps the same cookie across server upgrades and restores.
function client() {
  let cookie = ''
  return async (path, body, status = 200, method = body ? 'POST' : 'GET') => {
    const res = await fetch('http://127.0.0.1:' + port + '/api/' + path, {
      headers: {
        cookie,
        'X-Personal-Max': '1',
        ...(body instanceof FormData ? {} : { 'Content-Type': 'application/json' }),
      },
      method,
      body: body instanceof FormData ? body : JSON.stringify(body),
    })
    assert.equal(res.status, status, path.split('/')[0])
    if (res.headers.has('set-cookie')) cookie = res.headers.get('set-cookie').split(';')[0]
    if (res.headers.get('content-type')?.startsWith('application/zip'))
      return unzipSync(new Uint8Array(await res.arrayBuffer()))
    return res.json()
  }
}

function integrity(dir) {
  const db = new DatabaseSync(resolve(dir, 'personal.sqlite'), { readOnly: true })
  try {
    assert.equal(db.prepare('PRAGMA integrity_check').get().integrity_check, 'ok')
    assert.deepEqual(db.prepare('PRAGMA foreign_key_check').all(), [])
    assert.doesNotMatch(db.prepare('SELECT data FROM assessments').get().data, /REGISTRO_RESTRITO/)
  } finally {
    db.close()
  }
}

async function rehearse(sequence, smtp) {
  const { seed } = await import(pathToFileURL(resolve(temp, '1.1/server/seed.ts')).href)
  const { id, today } = await import(pathToFileURL(resolve(temp, '1.1/src/model.ts')).href)
  let folder = mkdtempSync(resolve(temp, 'trial-'))
  let child, snapshot
  const stop = async () => {
    if (!child || child.exitCode !== null || child.signalCode) return
    const closed = once(child, 'exit')
    child.kill()
    await closed
  }
  const start = async (version) => {
    await stop()
    const entry = version ? resolve(temp, version, 'server/app.ts') : resolve('server/app.ts')
    child = spawn(process.execPath, [entry], {
      env: {
        PATH: process.env.PATH,
        NODE_ENV: 'production',
        PM_BIND_HOST: '127.0.0.1',
        PUBLIC_ORIGIN: 'https://personalmax.example',
        PORT: String(port),
        DATA_DIR: resolve(folder, 'data'),
        ASSESSMENT_KEY_FILE: resolve(folder, 'key'),
        ...(version === '1.2' ? smtp.env : {}),
      },
      stdio: ['ignore', 'pipe', 'inherit'],
    })
    await Promise.race([
      once(child.stdout, 'data'),
      once(child, 'exit').then(() => {
        throw Error('Servidor não iniciou')
      }),
    ])
  }
  try {
    await start('1.1')
    const owner = client(),
      guest = client(),
      pupil = client()
    const current = 'senha fictícia de ensaio'
    await owner('register', { name: 'Responsável', email: 'teste@example.org', password: current })
    const { workspaceId, revision } = await owner('workspace')
    const data = seed(true)
    const student = data.students[0].id,
      block = data.students[0].weeks[0].blocks[0]
    const saved = await owner('workspace', { workspaceId, revision, data }, 200, 'PUT')
    const publication = await owner('publication/publish', {
      workspaceId,
      student,
      block: block.id,
      revision: saved.revision,
      previous: 0,
    })
    const link = 't/' + publication.token
    const original = (await guest(link)).sheet
    const workout = {
      id: id(),
      version: publication.version,
      date: today(),
      duration: 1200,
      manual: false,
      sets: block.rows.flatMap((row) =>
        Array.from({ length: +row.sets }, (_, i) => ({
          row: row.id,
          set: i + 1,
          load: row.load,
          reps: row.reps,
        })),
      ),
    }
    await guest(link, workout)
    const assessment = 'assessments/' + workspaceId + '/' + student
    await owner(assessment, {
      date: today(),
      values: { weight: 73 },
      method: '',
      notes: 'REGISTRO_RESTRITO',
      limits: '',
      routine: '',
    })
    const portal = 'student-access/' + workspaceId + '/' + student
    const calendar = 'calendar/' + workspaceId
    let access, appointment
    async function verify() {
      assert.deepEqual((await guest(link)).sheet, original)
      // A reconnecting device can retry the original write on every deployment.
      await guest(link, workout)
      assert.equal((await owner(assessment))[0].notes, 'REGISTRO_RESTRITO')
      const workspace = await owner('workspace')
      assert.equal(workspace.workspaceId, workspaceId)
      if (access) {
        const page = await pupil('portal/home')
        assert.equal(page.links.length, 1)
        assert.equal(page.logs.length, 1)
        assert.doesNotMatch(JSON.stringify(page), /REGISTRO_RESTRITO/)
      }
      const exported = await owner('privacy/' + workspaceId + '/export', {
        scope: 'student',
        student,
        current,
        revision: workspace.revision,
        photos: false,
        files: false,
      })
      const records = Object.keys(exported).filter((name) => name.startsWith('sessoes/'))
      assert.equal(records.length, 1)
      assert.equal(JSON.parse(strFromU8(exported[records[0]])).sets.length, workout.sets.length)
      integrity(resolve(folder, 'data'))
    }
    await verify()
    for (const version of [...sequence, null]) {
      await start(version)
      if (version === '1.2') {
        const email = 'aluna@example.org'
        access = await owner(portal, { email, previous: null })
        const input = { email, invite: access.invite }
        await pupil('portal/code', input)
        await pupil('portal/confirm', { ...input, code: await smtp.code(0, email) })
      }
      if (version === '1.4') {
        const slot = {
          student,
          member: null,
          local: today(new Date(Date.now() + 86400000)) + 'T10:00',
          minutes: 60,
          zone: 'America/Sao_Paulo',
        }
        const { events } = await owner(calendar, slot)
        assert.equal(events.length, 1)
        appointment = events[0]
        assert.ok(appointment.id)
        assert.equal(appointment.status, 'scheduled')
        for (const [key, value] of Object.entries(slot)) assert.equal(appointment[key], value)
      }
      await verify()
    }
    const events = access
      ? await prepareRecovery({
          owner,
          guest,
          workspaceId,
          current,
          link,
          workout,
          lateId: id(),
          url: 'http://127.0.0.1:' + port,
        })
      : null
    const withdrawals = events ? await prepareWithdrawals(client, current, seed) : null
    await stop()
    snapshot = makeSnapshot(folder, destination ?? temp)
    if (events) {
      await start()
      await events.replay()
      await owner(portal, { previous: access.id }, 200, 'DELETE')
      await pupil('portal/home', undefined, 401)
      await events.check()
      await withdrawals.apply()
      await withdrawals.check()
      await stop()
    }
    const started = performance.now()
    folder = snapshot.restore()
    integrity(resolve(folder, 'data'))
    await start()
    await verify()
    if (events) {
      // Still isolated. The snapshot predates the deletion, revocations and new session.
      await assert.rejects(events.check, /A exclusão precisa ser reaplicada/)
      await assert.rejects(withdrawals.check, /A saída da pesquisa precisa ser reaplicada/)
      await withdrawals.apply()
      await events.replay()
      await owner(portal, { previous: access.id }, 200, 'DELETE')
      await start()
      await pupil('portal/home', undefined, 401)
      await events.check()
      await withdrawals.check()
      console.log('OK · saída da pesquisa, retirada do resultado e encerramento de conta preservados')
      assert.deepEqual((await owner(calendar)).events, [appointment], 'Aula preservada após reiniciar')
      integrity(resolve(folder, 'data'))
      assert.equal((await owner(assessment))[0].notes, 'REGISTRO_RESTRITO')
      console.log('OK · exclusão, mídias, revogações e nova sessão reconciliadas após restauração')
      assert.deepEqual((await guest(link)).sheet, original)
    }
    console.log(
      'OK ·',
      ['1.1', ...sequence, 'atual'].join(' → '),
      '· atualização, exportação e restauração cifrada',
      destination ? '· destino configurado' : '· destino temporário',
      '· recuperação até a última conferência (ms)',
      Math.ceil(performance.now() - started),
    )
  } finally {
    try {
      await stop()
    } finally {
      snapshot?.dispose()
    }
  }
}

let smtp
try {
  for (const [version, sha] of Object.entries(history)) extract(version, sha)
  smtp = await mailbox()
  await rehearse([], smtp)
  await rehearse(Object.keys(history).slice(1), smtp)
} finally {
  await smtp?.stop()
  rmSync(temp, { recursive: true, force: true })
}
