// Independent requests made after a frozen synthetic copy. Only the test knows the changes to replay.
import assert from 'node:assert/strict'
import { strFromU8 } from 'fflate'

export async function prepareWithdrawals(client, current, seed) {
  async function account(label) {
    const api = client()
    const email = label + '@example.org'
    await api('register', { name: 'Ensaio', email, password: current })
    const { workspaceId, revision } = await api('workspace')
    const pilot = 'pilot/' + workspaceId
    const privacy = 'privacy/' + workspaceId
    async function change(action) {
      return api(pilot, { ...action, version: (await api(pilot)).subscription.version })
    }
    async function exported() {
      const copy = await api(privacy + '/export', {
        scope: 'account',
        current,
        revision: (await api('workspace')).revision,
        photos: false,
        files: false,
      })
      return JSON.parse(strFromU8(copy['piloto.json']))
    }
    await change({ action: 'metrics', enabled: true })
    await api('workspace', { workspaceId, revision, data: seed(true) }, 200, 'PUT')
    await change({ action: 'feedback', answer: 'maybe' })
    await change({
      action: 'shareTest',
      consent: true,
      result: {
        assemblyMs: 76000,
        firstSetMs: 6500,
        baselineSeconds: 110,
        wrongRecipient: false,
        obstacle: null,
      },
    })
    const before = await exported()
    assert.ok(before.subscription.consent && before.metrics.some((m) => m.signal === 'draft'))
    assert.equal(before.subscription.feedback, 'maybe')
    assert.equal(before.fieldResult.assemblyMs, 76000)
    return { before, exported, change, email, privacy }
  }
  const research = await account('sair')
  const result = await account('apagar')
  const closed = await account('encerrar')
  const login = { email: closed.email, password: current }
  async function apply() {
    await research.change({ action: 'metrics', enabled: false })
    await result.change({ action: 'removeTest' })
    const user = client()
    await user('login', login)
    const { confirmation } = await user(closed.privacy)
    await user(closed.privacy, { current, email: closed.email, confirmation, confirm: true }, 200, 'DELETE')
  }
  async function check() {
    const a = await research.exported()
    assert.equal(a.subscription.consent, null, 'A saída da pesquisa precisa ser reaplicada')
    assert.equal(a.subscription.feedback, null)
    assert.deepEqual(a.metrics, [])
    assert.deepEqual(a.fieldResult, research.before.fieldResult)
    const b = await result.exported()
    assert.equal(b.fieldResult, null)
    assert.equal(b.subscription.consent, result.before.subscription.consent)
    assert.equal(b.subscription.feedback, result.before.subscription.feedback)
    assert.deepEqual(b.metrics, result.before.metrics)
    await client()('login', login, 401)
  }
  return { apply, check }
}
