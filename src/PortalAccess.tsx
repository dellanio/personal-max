import { useEffect, useRef, useState } from 'react'
import { Copy, Link2, ShieldCheck, ShieldOff } from 'lucide-react'
import type { Home, Student } from './model'
import { isBinding, type Access } from './portalModel'
import { api, errorMessage, Modal } from './common'
import './portalAccess.css'

type Props = { home: Home; student: Student; flush: () => Promise<number>; close: () => void }
function validAccess(access: Access | null): access is Access {
  return (
    !!access &&
    isBinding(access.id) &&
    typeof access.email === 'string' &&
    !!access.email &&
    Number.isSafeInteger(access.expires) &&
    ['pending', 'expired', 'active'].includes(access.status)
  )
}
export function PortalAccess({ home, student, flush, close }: Props) {
  const path = 'student-access/' + home.workspaceId + '/' + student.id
  const [access, setAccess] = useState<Access | null>()
  const [refresh, setRefresh] = useState(0)
  const [email, setEmail] = useState('')
  const [busy, setBusy] = useState(false)
  const [notice, setNotice] = useState('')
  const [error, setError] = useState('')
  const [action, ask] = useState<'revoke' | 'replace'>()
  const input = useRef<HTMLInputElement>(null)
  const sync = useRef(flush)
  useEffect(() => {
    let live = true
    setError('')
    setAccess(undefined)
    if (home.email)
      sync
        .current()
        .then(() => api<Access | null>(path))
        .then((result) => {
          if (live) {
            if (result !== null && (!validAccess(result) || result.invite !== undefined))
              throw new Error('A consulta do acesso chegou incompleta.')
            setAccess(result)
            setEmail(result?.email || '')
          }
        })
        .catch((e) => {
          if (live) setError(errorMessage(e))
        })
    return () => {
      live = false
    }
  }, [path, home.email, refresh])
  const url = access?.invite
    ? location.origin + '/portal#convite=' + access.invite
    : access?.status === 'active'
      ? location.origin + '/portal#vinculo=' + access.id
      : ''
  const linkLabel = access?.invite ? 'Link de convite' : 'Link de acesso'
  async function change(revoke = false) {
    if (busy) return
    setBusy(true)
    setNotice('')
    setError('')
    try {
      const previous = access?.id ?? null
      if (revoke) {
        const result = await api<{ revoked: boolean }>(path, { previous }, 'DELETE')
        if (result?.revoked !== true) throw new Error('Não foi possível confirmar a revogação.')
        setAccess(null)
        setEmail('')
        setNotice('Acesso revogado.')
      } else {
        const next = await api<Access>(path, { email, previous })
        if (
          !validAccess(next) ||
          next.status !== 'pending' ||
          next.email !== email.toLowerCase() ||
          typeof next.invite !== 'string' ||
          !/^[\w-]{43}$/.test(next.invite)
        )
          throw new Error('O link não chegou completo. Consulte o acesso e gere outro convite.')
        setEmail(next.email)
        setAccess(next)
        setNotice('Convite criado. Copie o link antes de fechar esta janela.')
      }
    } catch (e) {
      setAccess(undefined)
      setError(errorMessage(e))
    } finally {
      ask(undefined)
      setBusy(false)
    }
  }
  return (
    <Modal
      title="Portal do aluno"
      close={() => {
        if (!busy) close()
      }}
      cls="accessDialog"
    >
      <section className="accessBody">
        <h3>{student.name}</h3>
        {!home.email ? (
          <p>
            Crie sua conta ou entre para convidar alunos. Os links de treino continuam disponíveis na
            demonstração.
          </p>
        ) : (
          <>
            {!home.mailEnabled && (
              <p role="status">
                O envio de códigos por e-mail está desativado. Configure o serviço de e-mail para gerar
                convites.
              </p>
            )}
            {access === undefined && !error && <p role="status">Consultando acesso…</p>}
            {action ? (
              <div className="accessAsk">
                <h3>{action === 'revoke' ? 'Revogar o acesso ao portal?' : 'Substituir o convite?'}</h3>
                <p>
                  O convite anterior e todas as sessões de <b>{access?.email}</b> serão encerrados.{' '}
                  {action === 'replace' && (
                    <>
                      O novo e-mail <b>{email}</b> terá de ser confirmado.
                    </>
                  )}
                </p>
                <p>
                  Essa ação apaga os lembretes, planos alimentares e atividades do relógio que estiverem
                  ligados ao acesso anterior. O aluno pode exportar os dados privados antes da troca ou
                  revogação.
                </p>
                <button
                  autoFocus
                  disabled={busy}
                  className="primary"
                  onClick={() => change(action === 'revoke')}
                >
                  {action === 'revoke' ? 'Confirmar revogação' : 'Confirmar novo convite'}
                </button>
                <button className="btn" disabled={busy} onClick={() => ask(undefined)}>
                  Cancelar
                </button>
              </div>
            ) : (
              access !== undefined && (
                <>
                  {access ? (
                    <div className="accessInfo">
                      <strong>
                        <ShieldCheck size={18} />
                        {access.status === 'active'
                          ? 'Acesso ativo'
                          : access.status === 'pending'
                            ? 'Aguardando confirmação'
                            : 'Convite expirado'}
                      </strong>
                      <span>{access.email}</span>
                      {access.status === 'pending' && (
                        <small>
                          Uso único até{' '}
                          {new Date(access.expires).toLocaleString('pt-BR', {
                            dateStyle: 'short',
                            timeStyle: 'short',
                          })}
                          .{' '}
                          {url
                            ? 'Envie o link diretamente ao aluno.'
                            : 'Gere outro convite se perdeu o link.'}
                        </small>
                      )}
                      {access.status === 'expired' && (
                        <small>Gere um novo convite para confirmar este endereço.</small>
                      )}
                      {access.status === 'active' && (
                        <small>
                          O aluno pode usar o link abaixo e pedir outro código para entrar em um novo
                          aparelho.
                        </small>
                      )}
                      {url && (
                        <div className="accessCopy">
                          <input
                            ref={input}
                            aria-label={linkLabel}
                            readOnly
                            value={url}
                            onFocus={(e) => e.target.select()}
                          />
                          <button
                            className="btn"
                            aria-label={'Copiar ' + linkLabel.toLowerCase()}
                            onClick={async () => {
                              try {
                                await navigator.clipboard.writeText(url)
                                setNotice('Link copiado.')
                              } catch {
                                input.current?.select()
                                setNotice('Selecione e copie o link acima.')
                              }
                            }}
                          >
                            <Copy size={17} />
                          </button>
                        </div>
                      )}
                    </div>
                  ) : (
                    <p>
                      Reúna as fichas publicadas e a evolução de {student.name.split(' ')[0]}. O aluno
                      precisa confirmar o e-mail com um código para entrar.
                    </p>
                  )}
                  {home.mailEnabled && (
                    <form
                      onSubmit={(e) => {
                        e.preventDefault()
                        if (access) {
                          setNotice('')
                          ask('replace')
                        } else change()
                      }}
                    >
                      <label>
                        E-mail do aluno
                        <input
                          required
                          autoComplete="off"
                          type="email"
                          maxLength={254}
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
                          placeholder="aluno@exemplo.com.br"
                        />
                      </label>
                      {!access && (
                        <small>
                          Compartilhe o convite em particular. O link vale por 24 horas e só pode ser usado
                          uma vez.
                        </small>
                      )}
                      <button className={access ? 'btn' : 'primary'} disabled={busy}>
                        <Link2 size={18} />
                        {access ? 'Gerar novo convite' : 'Gerar convite'}
                      </button>
                    </form>
                  )}
                  {access && (
                    <button
                      disabled={busy}
                      className="accessRevoke"
                      onClick={() => {
                        setNotice('')
                        ask('revoke')
                      }}
                    >
                      <ShieldOff size={16} /> Revogar acesso
                    </button>
                  )}
                </>
              )
            )}
            {error && <p role="alert">{error}</p>}
            {error && access === undefined && (
              <button className="btn" onClick={() => setRefresh((n) => n + 1)}>
                Consultar acesso novamente
              </button>
            )}
            {notice && <p role="status">{notice}</p>}
            <small>
              Revogar o portal mantém os links individuais. Para retirar uma ficha, revogue seu link. Cópias
              offline podem permanecer no aparelho até a reconexão.
            </small>
          </>
        )}
      </section>
    </Modal>
  )
}
