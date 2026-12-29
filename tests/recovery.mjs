// Backup drill only. The events are known here because this test generates them.
// A real restore needs an independently preserved record of later changes.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { strFromU8 } from 'fflate'

export async function prepareRecovery({ owner, guest, workspaceId, current, link, workout, lateId, url }) {
  const { data, revision } = await owner('workspace')
  const [kept, revoked, removed] = data.students
  for (const [student, size] of [
    [kept, 192],
    [removed, 512],
  ]) {
    const form = new FormData()
    form.set(
      'file',
      new Blob([readFileSync('public/icon-' + size + '.png')], { type: 'image/png' }),
      'teste.png',
    )
    student.photo = (await owner('upload', form)).image
  }
  const saved = await owner('workspace', { workspaceId, revision, data }, 200, 'PUT')
  const second = {
    workspaceId,
    revision: saved.revision,
    student: revoked.id,
    block: revoked.weeks[0].blocks[0].id,
    previous: 0,
  }
  const published = await owner('publication/publish', second)
  const expired = 't/' + published.token
  await guest(expired)

  const archive = async () => {
    const latest = await owner('workspace')
    return owner('privacy/' + workspaceId + '/export', {
      scope: 'account',
      current,
      revision: latest.revision,
      photos: false,
      files: true,
    })
  }
  const before = await archive()
  const retainedFile = kept.photo.slice(1)
  const removedFile = removed.photo.slice(1)
  assert.ok(before[retainedFile]?.length && before[removedFile]?.length)
  assert.notEqual(retainedFile, removedFile)

  async function replay() {
    await owner('publication/revoke', { ...second, previous: published.version })
    const home = await owner('workspace')
    home.data.students = home.data.students.filter((s) => s.id !== removed.id)
    await owner('workspace', home, 200, 'PUT')
    const late = { ...workout, id: lateId, duration: 610 }
    await guest(link, late)
    await guest(link, late)
  }

  async function check() {
    const home = await owner('workspace')
    assert.ok(!home.data.students.some((s) => s.id === removed.id), 'A exclusão precisa ser reaplicada')
    await guest(expired, undefined, 404)
    const zip = await archive()
    assert.ok(!zip[removedFile], 'O arquivo do aluno excluído reapareceu')
    const expected = Buffer.from(before[retainedFile])
    assert.ok(expected.equals(zip[retainedFile]))
    assert.equal((await fetch(url + removed.photo)).status, 404)
    const file = await fetch(url + kept.photo)
    assert.equal(file.status, 200)
    assert.ok(expected.equals(new Uint8Array(await file.arrayBuffer())))
    const sessions = Object.entries(zip)
      .filter(([key]) => key.startsWith('sessoes/'))
      .map(([, bytes]) => JSON.parse(strFromU8(bytes)))
    assert.deepEqual(sessions.map((s) => s.id).sort(), [workout.id, lateId].sort())
    const added = sessions.find((s) => s.id === lateId)
    assert.equal(added.duration, 610)
    assert.equal(added.sets.length, workout.sets.length)
  }
  return { replay, check }
}
