// Opt in only with a local clamd for testing. This never changes daemon settings.
import assert from 'node:assert/strict'
import { createConnection } from 'node:net'
import { jsPDF } from 'jspdf'
import { unzipSync } from 'fflate'
import { nutritionFixture, pdf, upload } from './nutritionFixture.ts'

const port = process.env.NUTRITION_CLAMD_PORT || ''
if (!/^[1-9]\d{0,4}$/.test(port) || Number(port) > 65535)
  throw Error('Defina NUTRITION_CLAMD_PORT com a porta do ClamAV local de teste.')

async function version() {
  const socket = createConnection({ host: '127.0.0.1', port: Number(port) })
  socket.setTimeout(5000, () => socket.destroy(new Error('ClamAV local sem resposta')))
  try {
    socket.write('zVERSION\0')
    let response = ''
    for await (const chunk of socket) {
      response += chunk.toString('latin1')
      if (response.length > 512) throw Error('Resposta de versão inválida')
    }
    const info = /^ClamAV ([\d.]+)\/(\d+)\/[^\0\r\n]+\0$/.exec(response)
    assert.ok(info, 'O ensaio exige clamd com base de assinaturas identificada')
    console.log('ClamAV', info[1], '· base', info[2])
  } finally {
    socket.destroy()
  }
}

function document(pages) {
  const doc = new jsPDF({ compress: true })
  for (let index = 1; index <= pages; index++) {
    if (index > 1) doc.addPage()
    doc.text('Documento ficticio. Pagina ' + index, 12, 18)
  }
  return Buffer.from(doc.output('arraybuffer'))
}

await version()
const fixture = await nutritionFixture(4164)
try {
  const { owner, pupil, author, portal, desk, clam, restart } = fixture
  // An accidental fallback to the default test double must never produce a clean scan.
  assert.notEqual(port, clam.port)
  clam.state.answer = async () => 'stream: ERROR\0'
  await fixture.enable({ NUTRITION_CLAMD_PORT: port })
  const grant = await fixture.grant()
  const submit = (previous, bytes, status = 200) =>
    author.request(desk + '/document', upload(grant, previous, bytes), status)
  const open = (previous, status = 200) => pupil.request(portal + '/document', { grant, previous }, status)
  const first = document(30)
  await submit(0, document(31), 400)
  await submit(0, first)
  await owner.request(portal + '/document', { grant, previous: 1 }, 401)
  assert.deepEqual(await open(1), first)

  const next = pdf('Segunda versao de teste')
  // Simulate unavailable scanning without interrupting any existing daemon.
  await restart({ NUTRITION_CLAMD_PORT: '' })
  await submit(1, next, 503)
  assert.deepEqual(await open(1), first)
  await restart({ NUTRITION_CLAMD_PORT: port })
  await submit(1, next)
  await open(1, 409)
  assert.deepEqual(await open(2), next)
  const archive = async (grant, previous) =>
    unzipSync(await pupil.request(portal + '/export', { grant, previous }))
  assert.deepEqual(Buffer.from((await archive(grant, 2))['plano.pdf']), next)
  await restart({ NUTRITION_ENABLED: '0' })
  await open(2, 410)
  assert.deepEqual(Object.keys(await archive(grant, 2)), ['alimentacao.json'])
  await restart({ NUTRITION_ENABLED: '1' })
  assert.deepEqual(await open(2), next)
  await pupil.request(portal + '/revoke', { grant })
  await open(2, 409)
  assert.deepEqual(Object.keys(await archive(null, 0)), ['alimentacao.json'])
  console.log(
    'OK · PDF de 30 páginas, limite, leitura privada, indisponibilidade, substituição, pausa, exportação e retirada',
  )
} finally {
  await fixture.stop()
}
