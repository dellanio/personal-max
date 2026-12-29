import { useCallback, useEffect, useRef, useState } from 'react'
import { Download, RefreshCw, ShieldCheck, Upload } from 'lucide-react'
import { api, errorMessage, HttpError, Modal } from './common'
import { formatDate } from './model'
import { isBinding } from './portalModel'
import type {
  NutritionArea,
  NutritionAuthor,
  NutritionDesk,
  NutritionGrant,
  NutritionPreview,
} from './nutritionModel'
import './nutrition.css'

const incomplete = 'A resposta chegou incompleta. Atualize para conferir os dados.'
const utcDay = () => new Date().toISOString().slice(0, 10)
type Action<T> = (signal: AbortSignal) => Promise<((fresh: T) => void) | void>
function validProfile(value: NutritionAuthor) {
  return (
    !!value &&
    [value.name, value.registration, value.verifiedOn, value.validUntil].every(
      (field) => typeof field === 'string' && !!field,
    )
  )
}
function validGrant(value: NutritionGrant) {
  return (
    isBinding(value?.id) &&
    typeof value.reference === 'string' &&
    Number.isSafeInteger(value.revision) &&
    typeof value.validUntil === 'string' &&
    (value.plan === null ||
      (Number.isSafeInteger(value.plan?.version) &&
        typeof value.plan.from === 'string' &&
        typeof value.plan.until === 'string' &&
        Object.hasOwn(status, value.plan.status)))
  )
}
function validArea(value: NutritionArea | NutritionDesk, id: string, portal: boolean) {
  if (!value || typeof value !== 'object') return false
  if ('binding' in value)
    return (
      portal &&
      value.binding === id &&
      typeof value.enabled === 'boolean' &&
      (value.grant === null || (validGrant(value.grant) && validProfile(value.grant.author)))
    )
  return (
    !portal &&
    value.workspace === id &&
    validProfile(value.author) &&
    Array.isArray(value.grants) &&
    value.grants.every(validGrant)
  )
}

// Keep responses in memory only. A write or a private download is completed in
// the UI only after reading the same account or portal binding again.
function useArea<T extends NutritionArea | NutritionDesk>(path: string, id: string) {
  const [data, setData] = useState<T>()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [readError, setReadError] = useState('')
  const [notice, setNotice] = useState('')
  const authorized = useRef(false)
  const active = useRef<{ request: AbortController; silent: boolean } | null>(null)
  const run = useCallback(
    async (action?: Action<T>, silent = false) => {
      if (action && !authorized.current) return
      // A background read must neither swallow a click nor overwrite its result.
      if (active.current) {
        if (silent || !active.current.silent) return
        active.current.request.abort()
      }
      const request = new AbortController()
      active.current = { request, silent }
      const timer = setTimeout(() => request.abort(), 30000)
      if (!silent) {
        setBusy(true)
        setError('')
        setNotice('')
      }
      let refreshed = false
      try {
        const commit = await action?.(request.signal)
        request.signal.throwIfAborted()
        const next = await api<T>(path, undefined, 'GET', request.signal)
        request.signal.throwIfAborted()
        // The shared API returns an empty object when JSON cannot be read after the headers.
        // Keep the draft hidden until this same grant is verified. A mismatched account or
        // an access denial must still destroy it.
        if (next && typeof next === 'object' && Object.keys(next).length === 0)
          throw new HttpError(0, incomplete)
        if (!validArea(next, id, path.startsWith('portal/'))) throw Error(incomplete)
        authorized.current = true
        setReadError('')
        setData(next)
        refreshed = true
        commit?.(next)
      } catch (e) {
        if (active.current?.request !== request) return
        const transient =
          !action &&
          (request.signal.aborted ||
            (e instanceof HttpError && ([0, 408, 429].includes(e.status) || e.status >= 500)))
        const rejected = action && e instanceof HttpError && [400, 410, 422, 429, 503].includes(e.status)
        if (!refreshed && !rejected) {
          authorized.current = false
          if (!transient) setData(undefined)
        }
        const message = request.signal.aborted
          ? 'A consulta demorou demais. Atualize para tentar novamente.'
          : errorMessage(e)
        if (action) setError(message)
        else {
          setError('')
          setNotice('')
          setReadError(message)
        }
      } finally {
        clearTimeout(timer)
        if (active.current?.request === request) {
          active.current = null
          setBusy(false)
        }
      }
    },
    [id, path],
  )
  useEffect(() => {
    run()
    const refresh = () => {
      if (!document.hidden) run(undefined, true)
    }
    const hide = () => {
      authorized.current = false
      active.current?.request.abort()
      active.current = null
      setData(undefined)
    }
    const timer = setInterval(refresh, 15000)
    window.addEventListener('pagehide', hide)
    window.addEventListener('pageshow', refresh)
    document.addEventListener('visibilitychange', refresh)
    return () => {
      clearInterval(timer)
      authorized.current = false
      active.current?.request.abort()
      active.current = null
      window.removeEventListener('pagehide', hide)
      window.removeEventListener('pageshow', refresh)
      document.removeEventListener('visibilitychange', refresh)
    }
  }, [run])
  const feedback = (
    <>
      {busy && <p role="status">Consultando a área privada…</p>}
      {(readError || error) && <p role="alert">{readError || error}</p>}
      {notice && <p role="status">{notice}</p>}
    </>
  )
  // Retained data may only keep draft state alive. Private controls require a fresh, validated read.
  return { data: readError ? undefined : data, retained: data, busy, feedback, run, setNotice }
}

function Identity({ author }: { author: NutritionAuthor }) {
  return (
    <div className="nutritionIdentity">
      <ShieldCheck aria-hidden="true" />
      <div>
        <strong>{author.name}</strong>
        <span>{author.registration}</span>
        <small>
          Registro verificado em {formatDate(author.verifiedOn)} · válido até{' '}
          {formatDate(author.validUntil)}
        </small>
      </div>
    </div>
  )
}
const status = {
  current: 'Vigente',
  scheduled: 'Agendado',
  expired: 'Vencido',
  withdrawn: 'Retirado',
  replaced: 'Substituído',
  revoked: 'Revogado',
}
function Details({ grant }: { grant: NutritionGrant }) {
  const { plan } = grant
  return (
    <>
      <p>
        Referência <b>{grant.reference}</b> · Autorização até {formatDate(grant.validUntil)}
      </p>
      {plan ? (
        <div className="nutritionVersion">
          <strong>
            Versão {plan.version} · {status[plan.status]}
          </strong>
          <span>
            {formatDate(plan.from)} a {formatDate(plan.until)} (UTC)
          </span>
        </div>
      ) : (
        <p>Ainda não há plano alimentar para esta autorização.</p>
      )}
    </>
  )
}

function reference(grant: NutritionGrant | null) {
  return { grant: grant?.id ?? null, previous: grant?.revision ?? 0 }
}
async function download(path: string, area: NutritionArea, archive: boolean, signal: AbortSignal) {
  const { grant } = area
  const type = archive ? 'zip' : 'pdf'
  const response = await fetch('/api/' + path + (archive ? '/export' : '/document'), {
    method: 'POST',
    cache: 'no-store',
    signal,
    headers: { 'Content-Type': 'application/json', 'X-Personal-Max': '1' },
    body: JSON.stringify(reference(grant)),
  })
  if (!response.ok) {
    const result = await response.json().catch(() => null)
    throw new HttpError(
      response.status,
      result?.message || 'Não foi possível baixar. Atualize a área alimentar.',
    )
  }
  if (response.headers.get('Content-Type') !== 'application/' + type) throw Error(incomplete)
  const file = await response.blob()
  return (fresh: NutritionArea) => {
    if (
      !file.size ||
      fresh.enabled !== area.enabled ||
      fresh.grant?.id !== grant?.id ||
      fresh.grant?.revision !== grant?.revision ||
      fresh.grant?.plan?.status !== grant?.plan?.status
    )
      throw Error('A autorização ou a vigência mudou. Confira o plano antes de baixar.')
    const url = URL.createObjectURL(file)
    const link = document.createElement('a')
    link.href = url
    link.download = archive ? 'alimentacao.zip' : 'plano.pdf'
    link.click()
    setTimeout(() => URL.revokeObjectURL(url), 0)
  }
}

export function Nutrition({ binding }: { binding: string }) {
  const path = 'portal/nutrition/' + binding
  const { data, retained, busy, feedback, run, setNotice } = useArea<NutritionArea>(path, binding)
  const [code, setCode] = useState('')
  const [preview, setPreview] = useState<NutritionPreview>()
  const [confirm, setConfirm] = useState(false)
  const grant = data?.grant
  useEffect(() => {
    if (!retained?.enabled || retained.grant) {
      setCode('')
      setPreview(undefined)
    }
  }, [retained])
  useEffect(() => {
    setConfirm(false)
    setPreview(undefined)
  }, [grant?.id])
  const decision = (accept: boolean) =>
    run(async (signal) => {
      const result = await api(
        path + '/decision',
        { invitation: preview?.invitation, accept },
        'POST',
        signal,
      )
      if (!result?.ok || result.binding !== binding) throw Error(incomplete)
      return () => {
        setPreview(undefined)
        setNotice(accept ? 'Autorização registrada.' : 'Vínculo recusado.')
      }
    })
  return (
    <section className="nutrition" aria-label="Plano alimentar">
      <div className="nutritionHead">
        <h2>Plano alimentar</h2>
        <button className="btn" disabled={busy} onClick={() => run()}>
          <RefreshCw />
          Atualizar alimentação
        </button>
      </div>
      {feedback}
      {data &&
        (grant ? (
          <article>
            <Identity author={grant.author} />
            <Details grant={grant} />
            {!data.enabled && (
              <p role="alert">
                Entrega suspensa. Você pode revogar o vínculo e exportar o histórico sem o PDF.
              </p>
            )}
            {data.enabled && grant.plan?.status === 'current' && (
              <button
                className="primary"
                disabled={busy}
                onClick={() => run((signal) => download(path, data, false, signal))}
              >
                <Download />
                Baixar plano (PDF)
              </button>
            )}
            {confirm ? (
              <div className="nutritionConfirm">
                <p>Revogar apaga o PDF agora. Um novo envio exigirá outra autorização.</p>
                <button className="btn" onClick={() => setConfirm(false)}>
                  Cancelar
                </button>
                <button
                  className="btn danger"
                  disabled={busy}
                  onClick={() =>
                    run(async (signal) => {
                      const result = await api(path + '/revoke', { grant: grant.id }, 'POST', signal)
                      if (!result?.ok || result.binding !== binding) throw Error(incomplete)
                      return () => setNotice('Autorização revogada.')
                    })
                  }
                >
                  Confirmar revogação
                </button>
              </div>
            ) : (
              <button className="btn danger" disabled={busy} onClick={() => setConfirm(true)}>
                Revogar autorização
              </button>
            )}
          </article>
        ) : data.enabled ? (
          <article>
            {preview ? (
              <>
                <Identity author={preview.author} />
                <p>
                  Compare a referência <b>{preview.reference}</b> com a que você recebeu.
                </p>
                <p>
                  Ao autorizar, você permite que este profissional envie, substitua e retire seu plano por
                  até 90 dias. Só você pode baixar o PDF aqui. Seu personal não recebe o arquivo.
                </p>
                <p>
                  Você pode revogar a qualquer momento. O PDF é apagado ao vencer, ser substituído ou
                  retirado, ou quando a autorização termina. O histórico fica disponível por até 30 dias
                  após o encerramento.
                </p>
                <div className="nutritionRow">
                  <button className="btn" disabled={busy} onClick={() => decision(false)}>
                    Recusar vínculo
                  </button>
                  <button className="primary" disabled={busy} onClick={() => decision(true)}>
                    Autorizar profissional
                  </button>
                </div>
                <button className="btn" disabled={busy} onClick={() => setPreview(undefined)}>
                  Usar outro código
                </button>
              </>
            ) : (
              <form
                onSubmit={(e) => {
                  e.preventDefault()
                  run(async (signal) => {
                    const view = await api<NutritionPreview>(path + '/inspect', { code }, 'POST', signal)
                    if (
                      view?.binding !== binding ||
                      !isBinding(view.invitation) ||
                      !validProfile(view.author) ||
                      !view.reference
                    )
                      throw Error(incomplete)
                    return (fresh) => {
                      setCode('')
                      if (!fresh.grant) setPreview(view)
                    }
                  })
                }}
              >
                <p>
                  Use o código enviado pelo profissional de nutrição para conferir o registro e decidir se
                  quer autorizar o vínculo.
                </p>
                <label>
                  Código do profissional
                  <input
                    name="code"
                    value={code}
                    onChange={(e) => setCode(e.target.value)}
                    required
                    maxLength={20}
                    pattern="[0-9a-fA-F]{20}"
                    title="20 letras de A a F ou números"
                    autoComplete="off"
                    spellCheck={false}
                  />
                </label>
                <button className="primary" disabled={busy}>
                  Conferir profissional
                </button>
              </form>
            )}
          </article>
        ) : (
          <p>Novas autorizações estão suspensas. Você ainda pode exportar os registros disponíveis.</p>
        ))}
      {data && (
        <article>
          <h3>Seus dados</h3>
          <p>
            O ZIP contém autorizações, histórico de versões e acessos, além do PDF vigente, se houver.
            Guarde os arquivos baixados em local seguro. Eles ficam sem criptografia no aparelho.
          </p>
          <button
            className="btn"
            disabled={busy}
            onClick={() => run((signal) => download(path, data, true, signal))}
          >
            <Download />
            Exportar alimentação
          </button>
        </article>
      )}
    </section>
  )
}

function Submission({
  grant,
  visible,
  busy,
  send,
}: {
  grant: NutritionGrant
  visible: boolean
  busy: boolean
  send: (form?: FormData) => void
}) {
  const [confirm, setConfirm] = useState(false)
  const [files, setFiles] = useState<FileList | null>(null)
  const filename = files?.[0]?.name
  const restore = useCallback(
    (el: HTMLInputElement | null) => {
      if (el && files && !el.files?.length) el.files = files
    },
    [files],
  )
  const [from, setFrom] = useState(utcDay)
  const [until, setUntil] = useState('')
  useEffect(() => {
    if (!visible) setConfirm(false)
  }, [visible])
  if (!visible) return null
  const replacing = grant.plan?.status === 'current' || grant.plan?.status === 'scheduled'
  return (
    <article>
      <Details grant={grant} />
      <form
        onSubmit={(e) => {
          e.preventDefault()
          const form = new FormData(e.currentTarget)
          form.set('grant', grant.id)
          form.set('previous', String(grant.revision))
          send(form)
        }}
      >
        <label className="upload">
          <Upload aria-hidden="true" size={20} />
          <span className="twoLines">
            <strong>PDF do plano</strong>
            <small title={filename || undefined}>{filename || 'Escolher PDF'}</small>
          </span>
          <input
            ref={restore}
            type="file"
            name="pdf"
            aria-label="PDF do plano"
            accept="application/pdf"
            onChange={(e) => setFiles(e.target.files)}
            required
          />
        </label>
        <div className="nutritionRow">
          <label>
            Válido de
            <input
              name="from"
              type="date"
              min={utcDay()}
              max={grant.validUntil}
              value={from}
              onChange={(e) => setFrom(e.target.value)}
              required
            />
          </label>
          <label>
            Válido até
            <input
              name="until"
              type="date"
              min={from > utcDay() ? from : utcDay()}
              max={grant.validUntil}
              value={until}
              onChange={(e) => setUntil(e.target.value)}
              required
            />
          </label>
        </div>
        <small aria-live="polite" className={from && until && until < from ? 'danger' : ''}>
          {from && until
            ? until < from
              ? 'O fim da vigência não pode ser anterior ao início.'
              : `Vigência de ${formatDate(from)} a ${formatDate(until)} (UTC)`
            : 'Confira as datas de início e fim em UTC.'}
        </small>
        <small>
          Até 5 MiB e 30 páginas, sem links, scripts, formulários ou anexos. O envio passa por varredura.
        </small>
        {replacing && (
          <p>Substituir apaga o PDF anterior imediatamente, mesmo se o novo começar a valer depois.</p>
        )}
        <button className="primary" disabled={busy}>
          <Upload />
          {replacing ? 'Substituir plano' : 'Enviar plano'}
        </button>
      </form>
      {replacing &&
        (confirm ? (
          <div className="nutritionConfirm">
            <p>Retirar apaga o PDF atual. A autorização continuará ativa.</p>
            <button className="btn" onClick={() => setConfirm(false)}>
              Cancelar
            </button>
            <button className="btn danger" disabled={busy} onClick={() => send()}>
              Confirmar retirada
            </button>
          </div>
        ) : (
          <button className="btn danger" disabled={busy} onClick={() => setConfirm(true)}>
            Retirar plano
          </button>
        ))}
    </article>
  )
}

type Invitation = { workspace: string; code: string; reference: string; expires: number }
export function NutritionPanel({ workspace, close }: { workspace: string; close: () => void }) {
  const path = 'nutrition/' + workspace
  const { data, retained, busy, feedback, run, setNotice } = useArea<NutritionDesk>(path, workspace)
  const [invite, setInvite] = useState<Invitation>()
  useEffect(() => {
    if (!invite) return
    if (!data || data.grants.some((grant) => grant.reference === invite.reference)) {
      setInvite(undefined)
      return
    }
    const timer = setTimeout(() => setInvite(undefined), Math.max(0, invite.expires - Date.now()))
    return () => clearTimeout(timer)
  }, [invite, data])
  return (
    <Modal title="Planos alimentares" close={close}>
      <section className="nutrition">
        <button className="btn" disabled={busy} onClick={() => run()}>
          <RefreshCw />
          Atualizar vínculos
        </button>
        {feedback}
        {data && (
          <>
            <Identity author={data.author} />
            <p>
              Entregue o código e a referência em particular. Confira a referência com o aluno antes de
              enviar o PDF.
            </p>
            <button
              className="btn"
              disabled={busy}
              onClick={() =>
                run(async (signal) => {
                  setInvite(undefined)
                  const result = await api<Invitation>(path + '/invite', {}, 'POST', signal)
                  if (
                    result?.workspace !== workspace ||
                    !/^[0-9A-F]{20}$/.test(result.code) ||
                    !result.reference ||
                    !Number.isSafeInteger(result.expires)
                  )
                    throw Error(incomplete)
                  return () => setInvite(result)
                })
              }
            >
              Gerar código de vínculo
            </button>
            {invite && (
              <article>
                <label>
                  Código de vínculo
                  <input
                    readOnly
                    aria-label="Código de vínculo"
                    autoComplete="off"
                    value={invite.code}
                    onFocus={(e) => e.target.select()}
                  />
                </label>
                <p>
                  Referência <strong>{invite.reference}</strong>
                </p>
                <small>Uso único por 15 minutos. Gerar outro código invalida o anterior.</small>
              </article>
            )}
            <h3>Vínculos autorizados</h3>
            {!data.grants.length && (
              <p>Nenhuma autorização ativa. Após a confirmação do aluno, atualize os vínculos.</p>
            )}
          </>
        )}
        {retained?.grants.map((grant) => (
          <Submission
            key={workspace + ':' + grant.id + ':' + grant.revision}
            grant={grant}
            visible={!!data}
            busy={busy}
            send={(form) =>
              run(async (signal) => {
                const result = await api(
                  path + '/document',
                  form ?? reference(grant),
                  form ? 'POST' : 'DELETE',
                  signal,
                )
                if (!result?.ok || result.workspace !== workspace) throw Error(incomplete)
                return () => setNotice(form ? 'Plano recebido.' : 'Plano retirado.')
              })
            }
          />
        ))}
      </section>
    </Modal>
  )
}
