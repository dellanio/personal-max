import { Resolver } from 'node:dns/promises'
import { connect } from 'node:tls'

export type DomainProvider = {
  txt: (name: string) => Promise<string[]>
  destination: (name: string) => Promise<string>
  certificate: (name: string, target: string) => Promise<number>
}

// The operator provisions TLS on their edge. Only contact that configured
// endpoint, with the verified name as SNI. Never connect to an IP supplied
// in the registration form or a tenant-controlled DNS response.
export function edgeProvider(): DomainProvider {
  const resolver = new Resolver({ timeout: 2000, tries: 2 })
  return {
    txt: async (name) => (await resolver.resolveTxt(name)).map((parts) => parts.join('')),
    destination: async (name) => {
      const records = await resolver.resolveCname(name)
      return records.length === 1 ? records[0].toLowerCase().replace(/\.$/, '') : ''
    },
    certificate: (name, target) =>
      new Promise<number>((resolve, reject) => {
        const socket = connect({ host: target, port: 443, servername: name, rejectUnauthorized: true })
        const timer = setTimeout(() => socket.destroy(new Error('Tempo de conexão excedido.')), 5000)
        socket.once('close', () => clearTimeout(timer))
        socket.once('error', reject)
        socket.once('secureConnect', () => {
          const expires = Date.parse(socket.getPeerCertificate().valid_to)
          socket.destroy()
          resolve(Number.isFinite(expires) ? expires : 0)
        })
        socket.once('close', () => resolve(0))
      }),
  }
}
