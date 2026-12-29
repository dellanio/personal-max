import type { Express, Request, Response } from 'express'
import type { DatabaseSync } from 'node:sqlite'
import { createHmac, randomBytes, randomInt, timingSafeEqual } from 'node:crypto'
import { createTransport } from 'nodemailer'
import { z } from 'zod'
import { account } from './schema.ts'

type Fail = (status: number, message: string) => never
type Purpose = 'verify' | 'recover' | 'portal'
type Options = {
  requireOwner: (req: Request) => { id: string; email: string }
  fail: Fail
  limit: (key: string) => void
  hashPassword: (password: string, salt: string) => Promise<Buffer>
  reset: (uid: string, res: Response, hash: Buffer, salt: string) => void
}
function sender() {
  const { SMTP_HOST: host, SMTP_USER: user, SMTP_PASSWORD: pass, SMTP_FROM: from } = process.env
  if (!host && !user && !pass && !from && !process.env.SMTP_PORT) return
  const port = Number(process.env.SMTP_PORT || 587)
  if (
    !host ||
    !z.email().safeParse(from).success ||
    !Number.isInteger(port) ||
    port < 1 ||
    port > 65535 ||
    !!user !== !!pass
  )
    throw Error('Configuração SMTP incompleta ou inválida.')
  const transport = createTransport({
    host,
    port,
    secure: port === 465,
    requireTLS: true,
    auth: user && pass ? { user, pass } : undefined,
    connectionTimeout: 10000,
    greetingTimeout: 10000,
    socketTimeout: 15000,
    disableFileAccess: true,
    disableUrlAccess: true,
  })
  return async (to: string, purpose: Purpose, code: string) => {
    const subject =
      purpose === 'portal'
        ? 'Acesse o portal do aluno'
        : purpose === 'verify'
          ? 'Confirme seu e-mail'
          : 'Recupere o acesso'
    const result = await transport.sendMail({
      from,
      to,
      subject: subject + ' · PersonalMax',
      text:
        subject +
        ' no PersonalMax com o código ' +
        code +
        '. Ele vale por 15 minutos e só pode ser usado uma vez.\n\nNão compartilhe este código. Se não fez o pedido, ignore esta mensagem.',
    })
    if (!result.accepted.length) throw Error('Falha ao entregar mensagem.')
  }
}
export function mailService(
  app: Express,
  db: DatabaseSync,
  { requireOwner, fail: reject, limit, hashPassword, reset }: Options,
) {
  db.exec(
    'CREATE TABLE IF NOT EXISTS verified_email(owner TEXT PRIMARY KEY REFERENCES owners(id) ON DELETE CASCADE,email TEXT NOT NULL,created TEXT NOT NULL)',
  )
  const send = sender()
  const fail: Fail = reject
  // Short-lived codes are deliberately lost on process restart. Never store or log plaintext.
  type Challenge = { digest: Buffer; created: number; remaining: number }
  const secret = randomBytes(32)
  const pending = new Map<string, Challenge>()
  const digest = (key: string, code: string) =>
    createHmac('sha256', secret)
      .update(key + '/' + code)
      .digest()
  const ttl = 15 * 60000
  const clear = (uid: string) => {
    pending.delete('verify/' + uid)
    pending.delete('recover/' + uid)
  }
  const disabled = 'Envio por e-mail indisponível nesta instalação. Use o código de recuperação.'
  const invalid = 'Código inválido ou vencido. Solicite outro se necessário.'
  const verified = (uid: string) =>
    String(
      db
        .prepare(
          'SELECT v.created FROM verified_email v JOIN owners o ON o.id=v.owner AND o.email=v.email WHERE v.owner=?',
        )
        .get(uid)?.created || '',
    )
  async function issue(uid: string, email: string, purpose: Purpose) {
    if (!send) fail(503, disabled)
    const key = purpose + '/' + uid
    const now = Date.now()
    for (const [k, item] of pending) if (item.created + ttl <= now) pending.delete(k)
    if (now - (pending.get(key)?.created || 0) < 60000) {
      if (purpose === 'verify') fail(429, 'Aguarde um minuto para solicitar outro código.')
      return
    }
    const code = String(randomInt(100000000)).padStart(8, '0')
    const entry = { created: now, remaining: 5, digest: digest(key, code) }
    pending.set(key, entry)
    try {
      await send(email, purpose, code)
    } catch {
      if (pending.get(key) === entry) pending.delete(key)
      if (purpose === 'verify') fail(503, 'Falha no envio. Tente de novo mais tarde.')
      console.warn('PersonalMax: falha no transporte de e-mail de acesso.')
    }
  }
  function consume(uid: string, purpose: Purpose, code: string) {
    const key = purpose + '/' + uid
    const entry = pending.get(key)
    if (!entry || entry.created + ttl <= Date.now() || entry.remaining <= 0) fail(400, invalid)
    entry.remaining--
    if (!timingSafeEqual(digest(key, code), entry.digest)) fail(400, invalid)
    pending.delete(key)
  }
  const code = z
    .string()
    .trim()
    .regex(/^\d{8}$/)
  const email = account.shape.email
  app.post('/api/mail/verify', async (req, res) => {
    const user = requireOwner(req)
    const data = z.strictObject({ workspaceId: z.uuid(), code: code.optional() }).parse(req.body)
    if (!user.email || data.workspaceId !== user.id) fail(403, 'Entre na conta correspondente.')
    if (!send) fail(503, disabled)
    if (verified(user.id)) fail(409, 'E-mail já confirmado.')
    limit('verify:' + user.id)
    if (data.code) {
      consume(user.id, 'verify', data.code)
      db.prepare('INSERT INTO verified_email VALUES(?,?,?)').run(
        user.id,
        user.email,
        new Date().toISOString(),
      )
    } else await issue(user.id, user.email, 'verify')
    res.json({ verified: verified(user.id) })
  })
  const lookup = db.prepare(
    'SELECT o.id FROM owners o JOIN verified_email v ON o.id=v.owner AND o.email=v.email WHERE o.email=?',
  )
  app.post('/api/mail/request', (req, res) => {
    const input = z.strictObject({ email }).parse(req.body)
    if (!send) fail(503, disabled)
    limit('mail:' + input.email)
    const user = lookup.get(input.email)
    // Match both the response and its timing for known and unknown addresses.
    res.json({ ok: true })
    if (user) void issue(String(user.id), input.email, 'recover').catch(() => {})
  })
  app.post('/api/mail/recover', async (req, res) => {
    const input = z.strictObject({ email, password: account.shape.password, code }).parse(req.body)
    if (!send) fail(503, disabled)
    limit('reset:' + input.email)
    const salt = randomBytes(24).toString('base64url')
    const hash = await hashPassword(input.password, salt)
    const user = lookup.get(input.email)
    if (!user) fail(400, invalid)
    const uid = String(user.id)
    consume(uid, 'recover', input.code)
    reset(uid, res, hash, salt)
  })
  return {
    enabled: !!send,
    verified,
    clear,
    sendPortal: (binding: string, email: string) => issue(binding, email, 'portal'),
    confirmPortal: (binding: string, code: string) => consume(binding, 'portal', code),
    cancelPortal: (binding: string) => pending.delete('portal/' + binding),
  }
}
