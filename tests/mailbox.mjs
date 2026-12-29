import { SMTPServer } from 'smtp-server'
import { mkdtempSync, readFileSync, rmSync, mkdirSync } from 'node:fs'
import { resolve } from 'node:path'
import { execFileSync } from 'node:child_process'
import { once } from 'node:events'
import assert from 'node:assert/strict'
import { setTimeout as delay } from 'node:timers/promises'

// Local, ephemeral STARTTLS recipient. No connection to an external provider.
export async function mailbox() {
  mkdirSync('test-results', { recursive: true })
  const dir = mkdtempSync('test-results/mail-')
  const cert = resolve(dir, 'local.crt'),
    key = resolve(dir, 'local.key')
  execFileSync(
    'openssl',
    [
      'req',
      '-x509',
      '-newkey',
      'rsa:2048',
      '-nodes',
      '-keyout',
      key,
      '-out',
      cert,
      '-days',
      '1',
      '-subj',
      '/CN=localhost',
      '-addext',
      'subjectAltName=IP:127.0.0.1,DNS:localhost',
    ],
    { stdio: 'ignore' },
  )
  const tls = { key: readFileSync(key), cert: readFileSync(cert) }
  const messages = []
  const server = new SMTPServer({
    disabledCommands: ['AUTH'],
    hideSTARTTLS: false,
    disableReverseLookup: true,
    ...tls,
    onData(stream, session, done) {
      let data = ''
      stream.on('data', (chunk) => (data += chunk))
      stream.on('end', () => {
        const [header, ...parts] = data.split('\r\n\r\n')
        const body = parts.join('\r\n\r\n')
        const text = /Content-Transfer-Encoding: base64/i.test(header)
          ? Buffer.from(body, 'base64').toString()
          : body.replace(/=\r?\n/g, '')
        messages.push({
          secure: session.secure,
          recipient: session.envelope.rcptTo[0].address,
          code: text.match(/\b\d{8}\b/)?.[0],
        })
        done()
      })
    },
  })
  server.listen(0, '127.0.0.1')
  await once(server.server, 'listening')
  return {
    tls,
    messages,
    async code(number, recipient) {
      for (let attempt = 0; attempt < 100 && !messages[number]; attempt++) await delay(50)
      const msg = messages[number]
      assert.ok(msg?.secure, 'A entrega requer STARTTLS')
      assert.equal(msg.recipient, recipient)
      assert.ok(msg.code, 'A mensagem deve conter oito dígitos')
      return msg.code
    },
    env: {
      SMTP_HOST: '127.0.0.1',
      SMTP_FROM: 'personal@example.com',
      SMTP_PORT: String(server.server.address().port),
      NODE_EXTRA_CA_CERTS: cert,
    },
    async stop() {
      await new Promise((resolve) => server.close(resolve))
      rmSync(dir, { recursive: true, force: true })
    },
  }
}
