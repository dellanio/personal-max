import { useState } from 'react'
import { Check, Copy, KeyRound, ShieldCheck } from 'lucide-react'
import { api, Modal } from './common'
import { Form, Field, val } from './Forms'

export function CopyCode({ code, label }: { code: string; label: string }) {
  const [status, set] = useState('')
  return (
    <div className="stack">
      <label className="formLabel">
        {label}
        <input
          readOnly
          value={code}
          onFocus={(e) => e.target.select()}
          onClick={(e) => e.currentTarget.select()}
          spellCheck={false}
          autoComplete="off"
        />
      </label>
      <button
        className="btn"
        type="button"
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(code)
            set('Copiado')
          } catch {
            set('Selecione o texto acima para copiar.')
          }
        }}
      >
        {status === 'Copiado' ? <Check /> : <Copy />}
        {status || 'Copiar'}
      </button>
    </div>
  )
}
const screens = {
  login: ['Entrar no PersonalMax', 'Entrar'],
  register: ['Criar conta gratuita', 'Criar conta gratuita'],
  byEmail: ['Recuperar por e-mail', 'Enviar código'],
  recover: ['Recuperar acesso', 'Redefinir senha'],
  security: ['Segurança da conta', 'Gerar novo código'],
  password: ['Alterar senha', 'Alterar senha'],
}
export function Account({
  page,
  mailEnabled,
  email,
  open,
  close,
  flush,
}: {
  mailEnabled: boolean
  page: keyof typeof screens
  email: string
  open: (s: string) => void
  close: () => void
  flush: () => Promise<number>
}) {
  const [code, show] = useState(''),
    [sending, lock] = useState(false)
  const [address, remember] = useState('')
  const byEmail = page === 'byEmail'
  const security = page === 'security' || page === 'password'
  const replacing = (byEmail && !!address) || page === 'recover' || page === 'password'
  const leave = () => {
    if (!sending) {
      if (code) location.reload()
      else close()
    }
  }
  return (
    <Modal title={code ? 'Guarde seu código' : screens[page][0]} close={leave}>
      {code ? (
        <div className="stack">
          <p className="inline">
            <ShieldCheck color="var(--deep)" />
            {page === 'register'
              ? 'Conta criada.'
              : page === 'security'
                ? 'Código renovado. Outras sessões encerradas.'
                : 'Senha alterada. Outras sessões encerradas.'}
          </p>
          <p>
            Salve este código em um gerenciador de senhas. Ele aparece uma única vez e permite redefinir a
            senha com seu e-mail.
          </p>
          <CopyCode code={code} label="Código de recuperação" />
          <p className="notice">
            Não compartilhe este código. Você pode gerar outro em Minha conta → Segurança.
          </p>
          <button className="primary" onClick={leave}>
            Já guardei o código
          </button>
        </div>
      ) : (
        <Form
          key={address}
          close={leave}
          keepOpen
          save={address ? 'Redefinir senha' : screens[page][1]}
          submit={async (f) => {
            if (replacing && f.get('password') !== f.get('confirm'))
              throw new Error('As senhas não coincidem.')
            lock(true)
            try {
              await flush()
              if (byEmail && !address) {
                const target = val(f, 'email')
                await api('mail/request', { email: target })
                remember(target)
                return
              }
              const result = await api<{ code?: string }>(
                byEmail ? 'mail/recover' : security ? 'security' : page,
                {
                  name: page === 'register' ? val(f, 'name') : undefined,
                  email: security ? undefined : address || val(f, 'email'),
                  code: byEmail || page === 'recover' ? val(f, 'code') : undefined,
                  current: security ? f.get('current') : undefined,
                  password: page === 'security' ? undefined : f.get('password'),
                },
              )
              if (!security) sessionStorage.clear()
              if (result.code) show(result.code)
              else location.reload()
            } finally {
              lock(false)
            }
          }}
        >
          {page === 'register' && (
            <>
              <p className="notice">
                A nova conta começa vazia. Os dados da demonstração ficam fora da conta.
              </p>
              <Field label="Seu nome" name="name" />
            </>
          )}
          {byEmail && (
            <p className="notice">
              {address
                ? 'Se o endereço ' +
                  address +
                  ' estiver confirmado, você receberá um código válido por 15 minutos. Confira o spam.'
                : 'Use um e-mail já confirmado em Privacidade e dados.'}
            </p>
          )}
          {address ? (
            <>
              <label className="formLabel">
                Código recebido por e-mail
                <input
                  name="code"
                  required
                  pattern="[0-9]{8}"
                  maxLength={8}
                  autoComplete="one-time-code"
                  inputMode="numeric"
                />
              </label>
              <button type="button" className="textBtn" disabled={sending} onClick={() => remember('')}>
                Solicitar outro código
              </button>
            </>
          ) : security ? (
            <>
              <p className="inline">
                <KeyRound />
                {email}
              </p>
              <p className="notice">
                Ao confirmar, você receberá um novo código de recuperação. O código anterior perderá a
                validade e os outros dispositivos sairão da conta.
              </p>
              <Field label="Senha atual" name="current" type="password" max={128} />
            </>
          ) : (
            <Field label="E-mail" name="email" type="email" max={254} />
          )}
          {page === 'recover' && (
            <>
              <Field label="Código de recuperação" name="code" max={80} placeholder="PM-…" />
              <small>
                Use o código que você guardou ao criar a conta ou em Segurança. Se ainda tiver a senha,
                entre para gerar outro.
              </small>
            </>
          )}
          {page !== 'security' && (!byEmail || address) && (
            <Field
              label={replacing ? 'Nova senha' : 'Senha'}
              name="password"
              type="password"
              max={128}
              placeholder="Pelo menos 8 caracteres"
            />
          )}
          {replacing && <Field label="Confirme a nova senha" name="confirm" type="password" max={128} />}
          {mailEnabled && page === 'recover' && (
            <button className="textBtn" type="button" disabled={sending} onClick={() => open('byEmail')}>
              Recuperar por e-mail
            </button>
          )}
          {page === 'login' && (
            <button type="button" disabled={sending} className="textBtn" onClick={() => open('recover')}>
              Esqueci minha senha
            </button>
          )}
          <button
            type="button"
            className="textBtn"
            disabled={sending}
            onClick={() =>
              open(
                security
                  ? page === 'password'
                    ? 'security'
                    : 'password'
                  : page === 'login'
                    ? 'register'
                    : 'login',
              )
            }
          >
            {security
              ? page === 'password'
                ? 'Voltar para segurança'
                : 'Alterar senha'
              : page === 'login'
                ? 'Criar conta gratuita'
                : page === 'register'
                  ? 'Já tenho uma conta'
                  : 'Voltar para entrar'}
          </button>
        </Form>
      )}
    </Modal>
  )
}
