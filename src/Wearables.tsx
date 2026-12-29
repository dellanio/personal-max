import { useCallback, useEffect, useRef, useState } from 'react'
import { Check, Download, RefreshCw, Unlink, Watch } from 'lucide-react'
import { api, errorMessage, HttpError, Modal } from './common'
import { type PortalPage, isBinding } from './portalModel'
import { activityTypes, type WatchActivity, type WatchPage } from './watchModel'
import './wearables.css'

const defaults = Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC'
const zones = Array.from(
  new Set([defaults, 'UTC', ...(Intl.supportedValuesOf?.('timeZone') ?? ['America/Sao_Paulo'])]),
)
const label = (zone: string) => zone.replaceAll('_', ' ')
function date(instant: string | number, zone: string) {
  return new Date(instant).toLocaleString('pt-BR', {
    timeZone: zone,
    dateStyle: 'short',
    timeStyle: 'short',
  })
}
function duration(seconds: number) {
  return seconds < 60
    ? seconds + ' s'
    : Math.floor(seconds / 60) + ' min' + (seconds % 60 ? ' ' + (seconds % 60) + ' s' : '')
}
function validZone(zone: unknown) {
  if (typeof zone !== 'string' || !zone || zone.length > 80) return false
  try {
    new Intl.DateTimeFormat('pt-BR', { timeZone: zone })
    return true
  } catch {
    return false
  }
}
const incomplete = 'A resposta do relógio chegou incompleta. Atualize os dados.'
function checked(info: WatchPage, binding: string) {
  const g = info?.grant
  if (
    !info ||
    info.binding !== binding ||
    typeof info.enabled !== 'boolean' ||
    (g !== null &&
      (!isBinding(g?.id) ||
        !Number.isSafeInteger(g.expires) ||
        !validZone(g.zone) ||
        !Number.isSafeInteger(g.authorized) ||
        typeof g.lost !== 'boolean' ||
        !(g.lastSync === null || Number.isSafeInteger(g.lastSync)))) ||
    !Array.isArray(info.activities) ||
    info.activities.some(
      (a) =>
        !isBinding(a?.id) ||
        !validZone(a.zone) ||
        !Object.hasOwn(activityTypes, a.kind) ||
        !Number.isFinite(Date.parse(a.started)) ||
        !Number.isSafeInteger(a.duration) ||
        !Number.isInteger(a.revision) ||
        !Array.isArray(a.suggestions) ||
        a.suggestions.some(
          (s) => typeof s?.id !== 'string' || typeof s.title !== 'string' || !Number.isFinite(s.duration),
        ),
    )
  )
    throw Error(incomplete)
  return info
}

async function readExport(endpoint: string, signal: AbortSignal) {
  const response = await fetch('/api/' + endpoint + '/export', {
    cache: 'no-store',
    redirect: 'error',
    signal,
    headers: { 'X-Personal-Max': '1' },
  }).catch(() => {
    throw new HttpError(0, 'Não foi possível baixar os dados do relógio. Tente novamente.')
  })
  if (response.status !== 200)
    throw new HttpError(response.status, 'Não foi possível exportar os dados. Atualize o relógio.')
  if (response.headers.get('content-type')?.split(';')[0] !== 'application/json') throw Error(incomplete)
  const data = await response.json().catch(() => null)
  if (
    data?.source !== 'simulator' ||
    !validZone(data.zone) ||
    !Number.isSafeInteger(data.authorized) ||
    !Number.isSafeInteger(data.expires) ||
    !(data.lastSync === null || Number.isSafeInteger(data.lastSync)) ||
    !Array.isArray(data.activities) ||
    data.activities.some(
      (a: Record<string, unknown>) =>
        typeof a?.external !== 'string' ||
        !a.external ||
        !validZone(a.zone) ||
        typeof a.kind !== 'string' ||
        !Object.hasOwn(activityTypes, a.kind) ||
        typeof a.started !== 'string' ||
        !Number.isFinite(Date.parse(a.started)) ||
        !Number.isSafeInteger(a.duration) ||
        typeof a.localDate !== 'string' ||
        typeof a.dismissed !== 'boolean' ||
        !(a.association === null || typeof a.association === 'string'),
    )
  )
    throw Error(incomplete)
  return new Blob([JSON.stringify(data)], { type: 'application/json' })
}

function saveExport(file: Blob) {
  const link = document.createElement('a')
  const url = URL.createObjectURL(file)
  link.href = url
  link.download = 'personal-max-relogio.json'
  link.click()
  setTimeout(() => URL.revokeObjectURL(url), 0)
}
type Review = (item: WatchActivity, session: string | null) => void
function Entry({ item, review, busy }: { item: WatchActivity; review: Review; busy: boolean }) {
  const [choice, choose] = useState('')
  const matched = item.suggestions.find((x) => x.id === item.session)
  const selected = item.suggestions.find((x) => x.id === choice)
  const heading = activityTypes[item.kind]
  return (
    <article className="watchItem" aria-label={heading}>
      <div className="watchMeta">
        <h3>{heading}</h3>
        <time dateTime={item.started}>
          {date(item.started, item.zone)} · {label(item.zone)}
        </time>
        <span>{duration(item.duration)}</span>
      </div>
      {matched || item.dismissed ? (
        <div className="watchReview">
          <p>{matched ? 'Associada a ' + matched.title : 'Sem associação'}</p>
          <button className="btn" disabled={busy} onClick={() => review(item, null)}>
            {matched ? 'Desfazer associação' : 'Rever atividade'}
          </button>
        </div>
      ) : (
        <>
          {item.suggestions.length ? (
            <label>
              Treino do dia
              <select value={selected?.id || ''} disabled={busy} onChange={(e) => choose(e.target.value)}>
                <option value="">Escolha o treino correspondente</option>
                {item.suggestions.map((s, i) => (
                  <option key={s.id} value={s.id}>
                    {i + 1} · {s.title}
                    {s.duration ? ' · ' + duration(s.duration) : ''}
                  </option>
                ))}
              </select>
            </label>
          ) : (
            <p>Nenhum treino disponível nesse dia.</p>
          )}
          <div className="watchActions">
            {!!item.suggestions.length && (
              <button
                className="btn"
                disabled={busy || !selected}
                onClick={() => selected && review(item, selected.id)}
              >
                <Check size={17} />
                Confirmar associação
              </button>
            )}
            <button className="btn" disabled={busy} onClick={() => review(item, 'skip')}>
              Manter separada
            </button>
          </div>
        </>
      )}
    </article>
  )
}
type Action = 'authorize' | 'review' | 'sync' | 'disconnect' | 'export'
export function Wearables({ page, expired }: { page: PortalPage; expired: () => void }) {
  const endpoint = 'portal/wearables/' + page.id
  const [info, setInfo] = useState<WatchPage>()
  const [consent, agree] = useState(false)
  const [zone, setZone] = useState(defaults)
  const [confirm, ask] = useState<string>()
  const [pending, setPending] = useState<Action>()
  const [notice, say] = useState('')
  const [error, warn] = useState('')
  const request = useRef<AbortController | null>(null)
  const sync = useRef<HTMLButtonElement>(null)
  const consentInput = useRef<HTMLInputElement>(null)
  const status = useRef<HTMLParagraphElement>(null)
  const focus = useRef<'sync' | 'consent' | 'status' | null>(null)
  const rollBack = useRef(expired)
  rollBack.current = expired
  const run = useCallback(
    async (action?: Action, input?: Record<string, unknown>) => {
      if (request.current && !action) return
      request.current?.abort()
      const controller = new AbortController()
      request.current = controller
      const timer = setTimeout(() => controller.abort(), 20000)
      if (action) setPending(action)
      warn('')
      if (action) say('')
      try {
        const file = action === 'export' ? await readExport(endpoint, controller.signal) : undefined
        const write = action && action !== 'export'
        const result = checked(
          await api<WatchPage>(
            endpoint + (write ? '/' + action : ''),
            write ? input : undefined,
            write ? 'POST' : 'GET',
            controller.signal,
          ),
          page.id,
        )
        if (request.current !== controller) return
        if (controller.signal.aborted) throw Error('A consulta expirou. Atualize o relógio.')
        if (file) {
          // The same binding and grant must still exist, even when import is disabled or expired.
          if (!result.grant || result.grant.id !== input?.grant)
            throw Error('A autorização mudou. Atualize o relógio antes de exportar.')
          saveExport(file)
          say('Exportação do relógio concluída.')
        }
        setInfo(result)
        if (action) {
          agree(false)
          if (action === 'disconnect' || action === 'authorize') ask(undefined)
          focus.current = action === 'authorize' ? 'sync' : action === 'disconnect' ? 'consent' : 'status'
          if (action === 'sync')
            say(
              !result.added
                ? 'Nenhuma atividade nova.'
                : result.added === 1
                  ? 'Uma nova atividade para conferir.'
                  : result.added + ' novas atividades para conferir.',
            )
          if (action === 'review') say('Revisão salva. Os registros de treino permanecem iguais.')
          if (action === 'authorize') say('Permissão de leitura concedida por 30 dias.')
          if (action === 'disconnect')
            say(
              result.revoked === true
                ? 'Vínculo removido e atividades do relógio apagadas.'
                : 'Os dados locais foram apagados. A origem não confirmou a revogação. Confira a permissão no provedor.',
            )
        }
      } catch (e) {
        if (request.current !== controller) return
        setInfo(undefined)
        agree(false)
        ask(undefined)
        say('')
        if (e instanceof HttpError && e.status === 401) rollBack.current()
        warn(errorMessage(e))
      } finally {
        clearTimeout(timer)
        if (request.current === controller) {
          request.current = null
          setPending(undefined)
        }
      }
    },
    [endpoint, page.id],
  )
  useEffect(() => {
    return () => {
      request.current?.abort()
      request.current = null
    }
  }, [run])
  useEffect(() => {
    void run()
  }, [run, page])
  useEffect(() => {
    if (!pending && info && focus.current) {
      const target = focus.current === 'sync' ? sync : focus.current === 'consent' ? consentInput : status
      focus.current = null
      target.current?.focus()
    }
  }, [info, pending])
  const grant = info?.grant
  useEffect(() => {
    agree(false)
    ask(undefined)
  }, [grant?.id, grant?.lost, info?.enabled])
  const busy = !!pending
  const valid = grant && !grant.lost && info?.enabled
  const review: Review = (item, session) =>
    grant && void run('review', { grant: grant.id, activity: item.id, revision: item.revision, session })
  return (
    <section className="watchPanel" aria-label="Atividades do relógio">
      <div className="watchTitle">
        <h2>
          <Watch size={21} />
          Atividades do relógio
        </h2>
        <span>Simulador local</span>
      </div>
      <p>
        Explore atividades fictícias. Só você pode associá-las aos treinos do portal. A associação não cria
        séries nem modifica sua evolução.
      </p>
      {error && (
        <div className="watchFeedback">
          <p role="alert">{error}</p>
          <button className="btn" onClick={() => run()}>
            Atualizar relógio
          </button>
        </div>
      )}
      {((!info && !error) || busy) && (
        <p role="status">{pending === 'sync' ? 'Sincronizando atividades…' : 'Atualizando relógio…'}</p>
      )}
      {notice && (
        <p ref={status} tabIndex={-1} role="status" className="watchStatus">
          {notice}
        </p>
      )}
      {info && !info.enabled && (
        <p>O simulador está desligado. Os dados já importados podem ser exportados e removidos.</p>
      )}
      {info?.enabled && (!grant || grant.lost) && (
        <div className="card watchConsent">
          <h3>{grant ? 'Renovar permissão' : 'Conectar ao simulador'}</h3>
          <p>
            O portal lê o identificador, o início, a duração e o tipo de atividade. A permissão vale por 30
            dias. Você pode desvincular e excluir os dados a qualquer momento.
          </p>
          <label>
            Fuso das atividades
            <select value={zone} onChange={(e) => setZone(e.target.value)} disabled={busy}>
              {zones.map((t) => (
                <option value={t} key={t}>
                  {label(t)}
                </option>
              ))}
            </select>
          </label>
          <label className="watchConsentCheck">
            <input
              ref={consentInput}
              type="checkbox"
              checked={consent}
              onChange={(e) => agree(e.target.checked)}
              disabled={busy}
            />
            Autorizo a leitura das atividades do simulador.
          </label>
          <button
            disabled={!consent || busy}
            className="primary"
            onClick={() =>
              run('authorize', {
                source: 'simulator',
                zone,
                authorized: consent,
                previous: grant?.id ?? null,
              })
            }
          >
            Autorizar simulador
          </button>
        </div>
      )}
      {grant && info && (
        <>
          <div className="card watchSource">
            <div>
              <h3>{grant.lost ? 'Permissão encerrada' : 'Leitura autorizada'}</h3>
              <p>
                {label(grant.zone)} · {grant.lost ? 'Fim em ' : 'Até '}
                {date(grant.expires, grant.zone)}
              </p>
              {grant.lastSync && <small>Última sincronização em {date(grant.lastSync, grant.zone)}</small>}
            </div>
            {valid && (
              <button
                ref={sync}
                className="primary"
                disabled={busy}
                onClick={() => run('sync', { grant: grant.id })}
              >
                <RefreshCw size={17} />
                Sincronizar atividades
              </button>
            )}
          </div>
          {!info.activities.length ? (
            <p>Nenhuma atividade importada.</p>
          ) : (
            <>
              <div className="watchIntro">
                <h3>Revisar atividades</h3>
                <p>
                  Confira o horário e o fuso de cada importação. Escolha um treino do mesmo dia apenas se os
                  dois registros forem da mesma sessão.
                </p>
              </div>
              {info.activities.map((item) => (
                <Entry key={item.id + '-' + item.revision} item={item} busy={busy} review={review} />
              ))}
            </>
          )}
          <div className="watchActions">
            <button className="btn" disabled={busy} onClick={() => run('export', { grant: grant.id })}>
              <Download size={17} />
              Exportar dados do relógio
            </button>
            <button
              className="btn"
              disabled={busy && pending !== 'sync' && pending !== 'export'}
              onClick={() => ask(grant.id)}
            >
              <Unlink size={17} />
              Desvincular relógio
            </button>
          </div>
          {confirm === grant.id && (
            <Modal title="Desvincular o relógio?" close={() => ask(undefined)}>
              <div className="watchConfirm">
                <p>
                  Isso encerra a permissão e apaga as atividades importadas e suas associações. Os treinos
                  do PersonalMax ficam preservados.
                </p>
                <div className="watchActions">
                  <button className="btn" onClick={() => ask(undefined)}>
                    Voltar
                  </button>
                  <button
                    className="primary"
                    disabled={pending === 'disconnect'}
                    onClick={() => run('disconnect', { grant: confirm })}
                  >
                    Desvincular e apagar
                  </button>
                </div>
              </div>
            </Modal>
          )}
        </>
      )}
    </section>
  )
}
