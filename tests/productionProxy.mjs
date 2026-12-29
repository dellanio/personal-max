import assert from 'node:assert/strict'
import { X509Certificate, hash } from 'node:crypto'
import { once } from 'node:events'
import { createServer } from 'node:https'
import { request as plain } from 'node:http'
import { launch } from './fixture.ts'

// Only the disposable certificate's public key is trusted in this browser.
export function certificateArgs(cert) {
  const key = new X509Certificate(cert).publicKey.export({ type: 'spki', format: 'der' })
  return ['--ignore-certificate-errors-spki-list=' + hash('sha256', key, 'base64')]
}

export async function productionProxy(port, smtp) {
  const proxy = createServer(smtp.tls, (req, res) => {
    const upstream = plain(
      {
        hostname: '127.0.0.1',
        port,
        method: req.method,
        path: req.url,
        headers: { ...req.headers, 'x-forwarded-proto': 'https', 'x-real-ip': req.socket.remoteAddress },
      },
      (reply) => {
        res.writeHead(reply.statusCode, reply.headers)
        reply.pipe(res)
      },
    )
    upstream.on('error', () => {
      res.writeHead(502)
      res.end()
    })
    req.pipe(upstream)
  })

  let app
  async function stop() {
    try {
      if (proxy.listening) await new Promise((resolve) => proxy.close(resolve))
    } finally {
      await app?.stop()
    }
  }
  try {
    assert.ok(
      smtp.tls?.cert && smtp.tls?.key,
      'Use o certificado temporário da caixa de teste para o proxy local',
    )
    proxy.listen(0, '127.0.0.1')
    await once(proxy, 'listening')
    const origin = 'https://127.0.0.1:' + proxy.address().port
    app = await launch(port, {
      ...smtp.env,
      NODE_ENV: 'production',
      PUBLIC_ORIGIN: origin,
      PORTAL_PROXY_IP: '127.0.0.1',
    })

    return { url: origin, stop }
  } catch (error) {
    await stop()
    throw error
  }
}
