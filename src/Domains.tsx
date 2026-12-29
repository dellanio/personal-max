import { useEffect, useRef, useState } from 'react'
import { Globe2, RefreshCw } from 'lucide-react'
import { api, errorMessage } from './common'
import { domainStates, type DomainSettings, type Registration } from './domains'
import './domains.css'

const format = (v: number) =>
  new Date(v).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' })
function useDomain(workspace: string) {
  const [config, replace] = useState<DomainSettings>()
  const [error, fail] = useState('')
  const path = 'domains/' + workspace
  const [refresh, check] = useState(0)
  useEffect(() => {
    const controller = new AbortController()
    fail('')
    api<DomainSettings>(path, undefined, 'GET', controller.signal)
      .then((value) => {
        if (typeof value?.enabled !== 'boolean') throw Error('Confira a conexão e tente novamente.')
        if (!controller.signal.aborted) replace(value)
      })
      .catch((e) => {
        if (!controller.signal.aborted) fail(errorMessage(e))
      })
    return () => controller.abort()
  }, [path, refresh])
  return { config, replace, error, fail, path, retry: () => check((n) => n + 1) }
}
export function DomainPanel({ workspace }: { workspace: string }) {
  const { config, replace, error, fail, path, retry } = useDomain(workspace)
  const [subdomain, setHost] = useState('')
  const [busy, lock] = useState(false)
  const [confirm, ask] = useState(false)
  const status = useRef<HTMLParagraphElement>(null)
  const input = useRef<HTMLInputElement>(null)
  const [message, announce] = useState('')
  const d = config?.domain
  const restoreFocus = useRef(false)
  useEffect(() => {
    if (!restoreFocus.current || busy) return
    restoreFocus.current = false
    if (d) status.current?.focus()
    else input.current?.focus()
  }, [config, busy, d])
  async function save(action: '' | '/revoke' | '/verify') {
    if (!config || busy) return
    lock(true)
    fail('')
    announce('')
    try {
      const next = await api<Registration>(
        path + action,
        action ? { id: d?.id } : { host: subdomain.trim() },
      )
      if (!next?.id || !next?.status || !Object.hasOwn(domainStates, next.status))
        throw Error('Atualize para confirmar o resultado da operação.')
      const removed = next.status === 'revoked'
      restoreFocus.current = true
      replace({ ...config, domain: removed ? null : next })
      if (removed) {
        setHost('')
        announce('Domínio revogado. Os links oficiais continuam disponíveis.')
      }
      ask(false)
    } catch (e) {
      fail(errorMessage(e))
    } finally {
      lock(false)
    }
  }
  if (config && !config.enabled && !d) return null
  if (!config && !error) return null
  return (
    <section className="card domainCard" aria-label="Domínio próprio">
      <div className="domainTitle">
        <Globe2 size={20} />
        <h3>Domínio próprio</h3>
      </div>
      <p>
        Crie um endereço curto com a sua marca. Ele abre a ficha no PersonalMax, onde o aluno pode treinar
        offline.
      </p>
      {!d && config?.enabled && (
        <form
          onSubmit={(e) => {
            e.preventDefault()
            save('')
          }}
        >
          <label>
            Subdomínio
            <input
              ref={input}
              required
              autoComplete="off"
              spellCheck={false}
              autoCapitalize="none"
              maxLength={253}
              placeholder="treino.seuestudio.com.br"
              value={subdomain}
              onChange={(e) => setHost(e.target.value)}
            />
          </label>
          <button className="primary" disabled={busy}>
            Iniciar configuração
          </button>
        </form>
      )}
      {d && (
        <>
          <p className="domainHost" ref={status} tabIndex={-1}>
            <b>{d.host}</b>
            <span className={d.status}>{domainStates[d.status]}</span>
          </p>
          {config.enabled ? (
            <>
              <p>
                Cadastre os dois registros no provedor de DNS. Mantenha ambos para conservar o acesso e
                solicite o certificado TLS ao responsável pelo proxy.
              </p>
              <dl>
                <dt>Nome do TXT</dt>
                <dd>_personal-max.{d.host}</dd>
                <dt>Valor do TXT</dt>
                <dd>{d.challenge}</dd>
                <dt>Nome do CNAME</dt>
                <dd>{d.host}</dd>
                <dt>Destino do CNAME</dt>
                <dd>{config.target}</dd>
              </dl>
              {d.status === 'active' ? (
                <p>
                  Certificado válido até {format(d.validUntil)}. Escolha o endereço personalizado ao
                  compartilhar o treino.
                </p>
              ) : (
                d.status !== 'suspended' && (
                  <p>
                    Conclua até {format(d.expires)}. Após o vencimento, inicie a configuração novamente.
                  </p>
                )
              )}
              {d.reason && <p role="status">{d.reason}</p>}
            </>
          ) : (
            <p>Os atalhos estão desativados nesta instalação.</p>
          )}
          {confirm ? (
            <>
              <p>Revogar todos os atalhos deste domínio? O aluno ainda poderá usar o endereço oficial.</p>
              <div className="domainActions">
                <button className="btn" disabled={busy} onClick={() => ask(false)}>
                  Voltar
                </button>
                <button className="btn domainRemove" disabled={busy} onClick={() => save('/revoke')}>
                  Confirmar revogação
                </button>
              </div>
            </>
          ) : (
            <div className="domainActions">
              {config.enabled && (
                <button className="primary" disabled={busy} onClick={() => save('/verify')}>
                  <RefreshCw size={16} />
                  Verificar DNS e TLS
                </button>
              )}
              <button className="btn domainRemove" disabled={busy} onClick={() => ask(true)}>
                Revogar domínio
              </button>
            </div>
          )}
        </>
      )}
      {busy && <p role="status">Consultando domínio…</p>}
      {message && <p role="status">{message}</p>}
      {error && (
        <>
          <p role="alert">{error}</p>
          <button
            className="btn"
            onClick={() => {
              ask(false)
              retry()
            }}
          >
            Atualizar domínio
          </button>
        </>
      )}
    </section>
  )
}
export function DeliveryLink({
  workspace,
  canonical,
  current,
  choose,
}: {
  workspace: string
  canonical: string
  current: string
  choose: (url: string) => void
}) {
  const { config, path, error, fail } = useDomain(workspace)
  const active = config?.domain
  const [busy, lock] = useState(false)
  const controller = useRef<AbortController | null>(null)
  useEffect(() => () => controller.current?.abort(), [canonical])
  if (!config?.enabled || active?.status !== 'active') return null
  const custom = current !== canonical
  async function change() {
    if (custom) {
      choose(canonical)
      fail('')
      return
    }
    if (busy) return
    const req = new AbortController()
    controller.current = req
    lock(true)
    fail('')
    try {
      const result = await api<{ url: string }>(
        path + '/alias',
        { token: canonical.split('/').pop() },
        'POST',
        req.signal,
      )
      if (!result?.url || new URL(result.url).origin !== 'https://' + active?.host)
        throw Error('Use o endereço oficial e verifique o domínio.')
      if (!req.signal.aborted) choose(result.url)
    } catch (e) {
      if (!req.signal.aborted) fail(errorMessage(e))
    } finally {
      if (!req.signal.aborted) lock(false)
    }
  }
  return (
    <div className="domainSwitch">
      <button className="btn" disabled={busy} onClick={change}>
        <Globe2 size={17} />
        {custom ? 'Usar endereço oficial' : 'Usar domínio próprio'}
      </button>
      {error ? (
        <p role="alert">{error}</p>
      ) : (
        <small>{custom ? 'O atalho abre a ficha no PersonalMax.' : active.host}</small>
      )}
    </div>
  )
}
