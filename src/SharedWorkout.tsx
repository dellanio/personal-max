import { summaryFor, techniqueIssue } from './techniques'
import { RestrictionReview } from './RestrictionDialog'
import { conflicts } from './restrictions'
import { TechniqueGuide } from './TechniqueGuide'
import { useEffect, useRef, useState } from 'react'
import { ArrowRight, Plus, Save, Send, Trash2, Lock, Check } from 'lucide-react'
import { type SharedPlan, roleNames } from './studios'
import {
  block,
  week,
  exerciseRow,
  label,
  cloneBlock,
  type Block,
  type Row,
  type Exercise,
  type Week,
} from './model'
import { Modal, api, HttpError, Media, SearchBox, errorMessage, clean, Thumb } from './common'
import { CopyCode } from './Account'
import { Field, Form, val } from './Forms'
import Editor from './Editor'
import { archived, catalog } from './catalog'

type Panel =
  'discard' | 'add' | 'publish' | 'delete' | { url: string } | { row: Row } | { exercise: Exercise }
export function SharedWorkout({
  studio,
  path,
  close,
}: {
  studio: string
  path: string
  close: () => void
}) {
  const [plan, set] = useState<SharedPlan>(),
    [error, fail] = useState(''),
    [busy, lock] = useState(false)
  const [draft, edit] = useState<Week[]>(),
    [wi, selectWeek] = useState(0),
    [bi, selectBlock] = useState(0)
  const [panel, open] = useState<Panel>(),
    [q, search] = useState('')
  const run = useRef(0)
  function onError(e: unknown) {
    if (e instanceof HttpError && (e.status === 401 || e.status === 403)) {
      set(undefined)
      edit(undefined)
    }
    open(undefined)
    fail(errorMessage(e))
  }
  useEffect(() => {
    let active = true
    const load = async () => {
      if (busy) return
      const n = ++run.current
      try {
        const result = await api<SharedPlan>(path)
        if (!active || run.current !== n) return
        const changed = plan && result.stamp !== plan.stamp
        const publicationChanged = plan && JSON.stringify(result.links) !== JSON.stringify(plan.links)
        if (panel === 'publish' && (changed || publicationChanged || result.role !== 'publish')) {
          open(undefined)
          fail('A ficha ou a permissão mudou. Revise antes de publicar.')
        } else if (changed && !draft) open(undefined)
        if (draft && changed) {
          fail('Outro professor alterou esta ficha. Reabra o aluno para atualizar.')
          if (result.role === 'view') {
            edit(undefined)
            open(undefined)
            set(result)
          }
          return
        }
        if (result.role === 'view' && plan?.role !== 'view') {
          edit(undefined)
          open(undefined)
        }
        set(result)
      } catch (e) {
        if (active && run.current === n) onError(e)
      }
    }
    const warn = (e: BeforeUnloadEvent) => {
      if (draft) {
        e.preventDefault()
        e.returnValue = true
      }
    }
    if (!plan && !error) load()
    window.addEventListener('focus', load)
    window.addEventListener('beforeunload', warn)
    return () => {
      active = false
      window.removeEventListener('focus', load)
      window.removeEventListener('beforeunload', warn)
    }
  }, [plan, draft, busy, error, path, panel])
  if (!plan)
    return (
      <Modal title={studio} close={close}>
        {error ? (
          <p role="alert" className="danger">
            {error}
          </p>
        ) : (
          <p>Carregando ficha…</p>
        )}
      </Modal>
    )
  const weeks = draft || plan.weeks,
    w = weeks[wi] || weeks[0],
    b = w.blocks[bi] || w.blocks[0]
  const blocked = new Set(plan.blocked)
  const pending = !!conflicts(b, blocked).length
  const library = [...plan.custom, ...catalog, ...archived]
  const available = library.filter((e) => !e.suspended && !blocked.has(e.id))
  const editable = plan.role !== 'view'
  const previous = plan.links.find((l) => l.block === b.id)?.version || 0
  function leave() {
    if (!busy) {
      if (draft) open('discard')
      else close()
    }
  }
  function hide() {
    if (!busy) open(undefined)
  }
  function blocks(next: Block[]) {
    edit(weeks.map((x) => (x === w ? { ...w, blocks: next } : x)))
  }
  function update(next: Block) {
    blocks(w.blocks.map((x) => (x === b ? next : x)))
  }
  function append(next: Block) {
    blocks([...w.blocks, next])
    selectBlock(w.blocks.length)
  }
  async function save() {
    if (!draft || busy) return
    ++run.current
    lock(true)
    fail('')
    try {
      const fresh = await api<SharedPlan>(path, { stamp: plan!.stamp, weeks: draft }, 'PUT')
      set(fresh)
      edit(undefined)
    } catch (e) {
      onError(e)
    } finally {
      lock(false)
    }
  }
  async function publish() {
    if (!plan || draft || busy || pending) return
    ++run.current
    lock(true)
    fail('')
    try {
      const { token, slug, version } = await api(path + '/publish', {
        stamp: plan.stamp,
        block: b.id,
        previous,
      })
      set({ ...plan, links: [...plan.links.filter((l) => l.block !== b.id), { block: b.id, version }] })
      open({ url: location.origin + '/t/' + (slug ? slug + '/' : '') + token })
    } catch (e) {
      onError(e)
    } finally {
      lock(false)
    }
  }
  const filtered = available.filter((e) =>
    clean([e.name, e.muscle, e.equipment, e.kind, e.aliases].join(' ')).includes(clean(q)),
  )
  return (
    <Modal title={studio} close={leave} cls="sharedPlan">
      <div className="stack">
        <div className="between sharedName">
          <div>
            <h2>{plan.name}</h2>
            <p className="muted">
              {plan.goal} · {plan.level}
            </p>
          </div>
          <span className="teamTag">{roleNames[plan.role]}</span>
        </div>
        <div className="inline planTabs">
          <select
            aria-label="Semana"
            value={weeks.indexOf(w)}
            onChange={(e) => {
              selectWeek(+e.target.value)
              selectBlock(0)
            }}
          >
            {weeks.map((x, i) => (
              <option value={i} key={x.id}>
                Semana {i + 1}
              </option>
            ))}
          </select>
          {w.blocks.map((x, i) => (
            <button key={x.id} className="btn" aria-pressed={x === b} onClick={() => selectBlock(i)}>
              {label(i)}
            </button>
          ))}
          {editable && (
            <>
              <button className="textBtn" onClick={() => append(block())}>
                <Plus size={16} />
                Treino
              </button>
              <button
                className="textBtn"
                onClick={() => {
                  selectWeek(weeks.length)
                  selectBlock(0)
                  edit([...weeks, week()])
                }}
              >
                <Plus size={16} />
                Semana
              </button>
            </>
          )}
        </div>
        {plan.links.some((l) => l.block === b.id && l.suspended) && (
          <p className="notice">Link suspenso. Revise a ficha com o responsável antes de publicar.</p>
        )}
        <RestrictionReview
          block={b}
          library={library}
          blocked={blocked}
          update={editable && !busy ? update : undefined}
        />
        {editable ? (
          <div className="stack" inert={busy}>
            <Editor
              blocked={blocked}
              key={b.id}
              shared
              b={b}
              library={library}
              update={update}
              rowDetail={(row) => open({ row })}
              view={(exercise) => open({ exercise })}
              dup={() => append(cloneBlock(b))}
              add={() => {
                search('')
                open('add')
              }}
            />
            {!previous && (w.blocks.length > 1 || weeks.length > 1) && (
              <button className="textBtn danger" onClick={() => open('delete')}>
                <Trash2 size={15} />
                Excluir {w.blocks.length > 1 ? 'treino' : 'semana'}
              </button>
            )}
          </div>
        ) : (
          <div className="card studioCard readWorkout">
            <div className="studioHeading">
              <h3>{b.title}</h3>
            </div>
            {b.rows.map((r) => {
              const ex = library.find((x) => x.id === r.exercise)!
              return (
                <button
                  className="studioRow studentAccess"
                  key={r.id}
                  onClick={() => open({ exercise: ex })}
                >
                  <Thumb e={ex} />
                  <span className="stackName">
                    <strong>{ex.name}</strong>
                    <small>
                      {r.sets} × {r.reps} · {r.load ? r.load + ' kg · ' : ''}
                      {summaryFor(b, r.id) ?? r.rest + ' s de descanso'}
                    </small>
                    {r.tempo && <small>Cadência {r.tempo}</small>}
                    {r.note && <p>{r.note}</p>}
                  </span>
                  <ArrowRight />
                </button>
              )
            })}
            {!b.rows.length && <p className="empty">Nenhum exercício nesta ficha.</p>}
            {b.note && <p className="studioRow">{b.note}</p>}
          </div>
        )}
        <div className="planFooter">
          {error && (
            <p role="alert" className="danger">
              {error}
            </p>
          )}
          <div className="between">
            {!editable ? (
              <small className="inline">
                <Lock size={15} />
                Somente consulta
              </small>
            ) : (
              <small className="inline">
                {draft ? (
                  'Alterações não salvas'
                ) : (
                  <>
                    <Check size={15} />
                    Ficha salva
                  </>
                )}
              </small>
            )}
            <div className="inline">
              {editable && (
                <button className={draft ? 'primary' : 'btn'} disabled={!draft || busy} onClick={save}>
                  <Save />
                  Salvar ficha
                </button>
              )}
              {plan.role === 'publish' && (
                <button
                  disabled={!!draft || !b.rows.length || busy || pending}
                  className="primary"
                  onClick={() => open('publish')}
                >
                  <Send />
                  Publicar
                </button>
              )}
              {!editable && (
                <button className="btn" onClick={leave}>
                  Fechar ficha
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
      {panel === 'discard' && (
        <Modal title="Descartar alterações?" close={hide}>
          <p>As alterações nesta ficha ainda não foram salvas.</p>
          <div className="actions">
            <button className="btn" onClick={hide}>
              Continuar editando
            </button>
            <button className="primary destructive" onClick={close}>
              Descartar
            </button>
          </div>
        </Modal>
      )}
      {panel === 'delete' && (
        <Modal title="Excluir treino?" close={hide}>
          <p>
            Remover “{b.title}”{w.blocks.length === 1 ? ' e sua semana' : ''} da ficha de {plan.name}?
          </p>
          <div className="actions">
            <button className="btn" onClick={hide}>
              Cancelar
            </button>
            <button
              className="primary destructive"
              onClick={() => {
                if (w.blocks.length === 1) {
                  edit(weeks.filter((x) => x !== w))
                  selectWeek(0)
                } else blocks(w.blocks.filter((x) => x !== b))
                selectBlock(0)
                hide()
              }}
            >
              Excluir
            </button>
          </div>
        </Modal>
      )}
      {panel === 'publish' && (
        <Modal title="Publicar treino" close={hide}>
          <div className="stack">
            <p>
              Publicar <strong>{b.title}</strong> para <strong>{plan.name}</strong> em nome do responsável
              por {studio}?
            </p>
            <p className="notice">
              {previous
                ? 'O link atual passará a exibir esta versão.'
                : 'Qualquer pessoa com o link poderá abrir a ficha e registrar treinos.'}
            </p>
            <div className="actions">
              <button className="btn" disabled={busy} onClick={hide}>
                Cancelar
              </button>
              <button className="primary" disabled={busy} onClick={publish}>
                Confirmar publicação
              </button>
            </div>
          </div>
        </Modal>
      )}
      {panel === 'add' && (
        <Modal title="Adicionar exercício" close={hide} cls="exercisePicker">
          <SearchBox placeholder="Buscar exercício" value={q} onChange={search} />
          <div className="scroll">
            {filtered.map((ex) => (
              <button
                className="studioRow studentAccess"
                key={ex.id}
                onClick={() => {
                  const next = { ...b, rows: [...b.rows, exerciseRow(ex)] }
                  const issue = techniqueIssue(next)
                  if (issue) fail(issue)
                  else update(next)
                  hide()
                }}
              >
                <Thumb e={ex} />
                <span className="stackName">
                  <strong>{ex.name}</strong>
                  <small>
                    {ex.muscle} · {ex.equipment}
                  </small>
                </span>
                <Plus />
              </button>
            ))}
            {!filtered.length && <p className="empty">Nenhum exercício encontrado.</p>}
          </div>
        </Modal>
      )}
      {typeof panel === 'object' &&
        ('url' in panel ? (
          <Modal title="Treino publicado" close={hide}>
            <CopyCode code={panel.url} label={'Link de ' + plan.name} />
          </Modal>
        ) : 'exercise' in panel ? (
          <Modal title={panel.exercise.name} close={hide}>
            <Media e={panel.exercise} />
            <TechniqueGuide e={panel.exercise} />
            <p>
              {panel.exercise.muscle} · {panel.exercise.equipment}
            </p>
          </Modal>
        ) : (
          <Modal title={library.find((x) => x.id === panel.row.exercise)!.name} close={hide}>
            <Form
              close={hide}
              save="Salvar detalhes"
              submit={(f) =>
                update({
                  ...b,
                  rows: b.rows.map((r) =>
                    r.id === panel.row.id ? { ...r, note: val(f, 'note'), tempo: val(f, 'tempo') } : r,
                  ),
                })
              }
            >
              <Field label="Cadência" name="tempo" required={false} max={30} value={panel.row.tempo} />
              <label className="formLabel">
                Observações do exercício
                <textarea name="note" rows={4} defaultValue={panel.row.note} maxLength={1200} />
              </label>
            </Form>
          </Modal>
        ))}
    </Modal>
  )
}
