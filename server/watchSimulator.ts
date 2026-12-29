import { randomBytes } from 'node:crypto'
export type WatchSource = {
  authorize: () => Promise<string>
  read: (token: string, cursor: string | null) => Promise<unknown>
  revoke: (token: string) => Promise<void>
}
// The only source is local. The key is an opaque fixture credential, never
// an account token. Each virtual device provides two sessions around midnight.
export function watchSimulator(): WatchSource | undefined {
  if (process.env.WEARABLES_SIMULATOR !== '1') return
  const day = 86400000
  return {
    async authorize() {
      return randomBytes(32).toString('base64url') + '.' + Math.floor((Date.now() - 2 * 3600000) / day)
    },
    async read(token, cursor) {
      if (!/^[\w-]{43}\.\d{1,6}$/.test(token)) return { denied: true }
      const midnight = Number(token.split('.')[1]) * day
      const run = {
        external: 'sim-run-' + midnight,
        started: new Date(midnight + 75 * 60000).toISOString(),
        duration: 1920,
        kind: 'running',
      }
      const walk = {
        external: 'sim-walk-' + midnight,
        started: new Date(midnight - 6 * 3600000).toISOString(),
        duration: 900,
        kind: 'walking',
      }
      if (cursor === null) return { items: [walk], cursor: '1', more: true }
      if (cursor === '1') return { items: [walk, run], cursor: '2', more: false }
      return { items: [], cursor: '2', more: false }
    },
    async revoke() {
      // Nothing is stored outside the encrypted local authorization.
    },
  }
}
