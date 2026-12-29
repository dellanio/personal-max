import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { WorkspaceChanged } from './useWorkspace'
import { AlertCircle, LockKeyhole, Pencil, ShieldCheck, Trash2 } from 'lucide-react'
import { api, errorMessage, HttpError, Modal } from './common'
import { formatDate, rowExercises, type Block, type Exercise, type Student } from './model'
import {
  activeRule,
  conflicts,
  compatibleChoice,
  equipmentOf,
  type Restriction,
  type RestrictionList,
} from './restrictions'
import { technique } from './technique'
import { techniqueFor } from './techniques'
import { restrictionList } from './restrictionSchema'
import './restrictions.css'

function readList(value: unknown) {
  const result = restrictionList.safeParse(value)
  if (!result.success) throw new Error('Não foi possível ler as restrições. Tente novamente.')
  return result.data
}

const names = { exercise: 'Exercício', equipment: 'Equipamento', movement: 'Família de movimento' }
const fields = {
  exercise: 'Exercício excluído',
  equipment: 'Equipamento excluído',
  movement: 'Exercício da família',
}
function emptyRule(): Restriction {
  return {
    kind: 'exercise',
    target: '',
    reason: '',
    until: '',
    timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
  }
}
type Props = {
  student: Student
  workspace: string
  library: Exercise[]
  close: () => void
  flush: () => Promise<number>
  refresh: () => Promise<void>
}
export function Restrictions({ student, workspace, library, close, flush, refresh }: Props) {
  const [list, setList] = useState<RestrictionList>()
  const [draft, setDraft] = useState(emptyRule)
  const [editing, edit] = useState(-1)
  const [removing, remove] = useState(-1)
  const [busy, wait] = useState(false)
  const [error, fail] = useState('')
  const [stale, conflict] = useState(false)
  const [reload, requireReload] = useState(false)
  const returnToNotice = useRef(false)
  const [message, notify] = useState('')
  const field = useRef<HTMLSelectElement>(null)
  const feedback = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    if (!busy && returnToNotice.current) {
      returnToNotice.current = false
      feedback.current?.focus()
    }
  }, [busy])
  const path = 'restrictions/' + workspace + '/' + student.id
  const exercises = useMemo(
    () => [...library].sort((a, b) => a.name.localeCompare(b.name, 'pt-BR')),
    [library],
  )
  const equipment = useMemo(
    () => [...new Set(library.flatMap(equipmentOf))].sort((a, b) => a.localeCompare(b, 'pt-BR')),
    [library],
  )
  const family = draft.kind === 'movement' ? technique(draft.target)?.family : undefined
  const members = family ? exercises.filter((e) => technique(e.id)?.family === family) : []
  const title = (rule: Restriction) =>
    rule.kind === 'equipment'
      ? rule.target
      : (library.find((e) => e.id === rule.target)?.name ?? 'Exercício indisponível')
  function reset() {
    setDraft(emptyRule())
    edit(-1)
    remove(-1)
    notify('')
    fail('')
  }
  async function load() {
    wait(true)
    reset()
    try {
      await flush()
      const updated = readList(await api(path))
      await refresh()
      setList(updated)
      conflict(false)
    } catch (e) {
      setList(undefined)
      if (e instanceof WorkspaceChanged) {
        conflict(true)
        requireReload(true)
      }
      fail(errorMessage(e))
    } finally {
      wait(false)
    }
  }
  useEffect(() => {
    void load()
  }, [])
  async function save(rules: Restriction[]) {
    if (!list || busy || stale) return
    fail('')
    wait(true)
    notify('')
    let saved = false
    try {
      const updated = readList(await api(path, { revision: list.revision, rules }, 'PUT'))
      saved = true
      setList(updated)
      reset()
      const offline = !updated.suspended && updated.rules.some((r) => activeRule(r))
      notify(
        offline
          ? 'Restrições atualizadas. Avise o aluno diretamente se ele tiver uma cópia offline anterior.'
          : 'Restrições atualizadas.',
      )
      await refresh()
    } catch (e) {
      // The server may have committed even when the PUT response was lost. Never resend it
      // or expose the old search, PDF and links before both reads succeed.
      if (e instanceof WorkspaceChanged) {
        conflict(true)
        requireReload(true)
        notify('')
        fail(e.message)
        return
      }
      if (saved || !(e instanceof HttpError) || e.status === 0 || e.status >= 500) {
        conflict(true)
        notify('')
        fail(
          saved
            ? 'Restrições salvas. Recarregue as restrições para atualizar a ficha antes de continuar.'
            : 'Não foi possível confirmar a gravação. Recarregue as restrições para conferir a ficha antes de continuar.',
        )
        return
      }
      if (e.status === 409) conflict(true)
      if ([401, 403, 404].includes(e.status)) {
        reset()
        setList(undefined)
      }
      fail(errorMessage(e))
    } finally {
      returnToNotice.current = true
      wait(false)
    }
  }
  return (
    <Modal
      title="Restrições do aluno"
      cls="restrictionDialog"
      close={() => {
        if (!busy && !stale) close()
      }}
    >
      <div className="stack">
        <div className="inline">
          <LockKeyhole size={18} />
          <b>{student.name}</b>
        </div>
        <div ref={feedback} tabIndex={-1} className="restrictionStatus">
          {error && (
            <p role="alert" className="notice danger">
              {error}
            </p>
          )}
          {reload && (
            <button className="btn" disabled={busy} onClick={() => window.location.reload()}>
              Recarregar página
            </button>
          )}
          {!reload && (stale || (!list && error)) && (
            <button className="btn" disabled={busy} onClick={load}>
              Recarregar restrições
            </button>
          )}
          {message && <p role="status">{message}</p>}
          {!!list?.suspended && (
            <p className="notice danger">
              {list.suspended === 1 ? 'Um link suspenso.' : list.suspended + ' links suspensos.'} Avise o
              aluno diretamente. Uma cópia offline pode continuar aberta. Revise e publique novamente para
              liberar o acesso.
            </p>
          )}
        </div>
        {!list && busy && <p role="status">Carregando restrições…</p>}
        {list && !stale && (
          <>
            <section className="restrictionList" aria-label="Exclusões cadastradas">
              {!list.rules.length ? (
                <p className="notice">Nenhuma exclusão cadastrada para este aluno.</p>
              ) : (
                list.rules.map((rule, i) => (
                  <div className="restrictionItem" key={i}>
                    <div>
                      <small>
                        {names[rule.kind]} · {activeRule(rule) ? 'Ativa' : 'Expirada'}
                      </small>
                      <strong>{title(rule)}</strong>
                      <small>
                        {rule.until
                          ? 'Até ' + formatDate(rule.until) + ' · ' + rule.timeZone
                          : 'Sem data de término'}
                      </small>
                    </div>
                    {removing === i ? (
                      <div className="actions">
                        <button className="btn" onClick={() => remove(-1)} disabled={busy}>
                          Cancelar
                        </button>
                        <button
                          className="btn danger"
                          disabled={busy || stale}
                          onClick={() => save(list.rules.filter((_, j) => j !== i))}
                        >
                          Confirmar remoção
                        </button>
                      </div>
                    ) : (
                      <div className="inline">
                        <button
                          className="icon"
                          disabled={busy || stale}
                          aria-label={'Editar ' + title(rule)}
                          onClick={() => {
                            reset()
                            edit(i)
                            setDraft(rule)
                            requestAnimationFrame(() => field.current?.focus())
                          }}
                        >
                          <Pencil size={17} />
                        </button>
                        <button
                          className="icon danger"
                          disabled={busy || stale}
                          aria-label={'Remover ' + title(rule)}
                          onClick={() => remove(i)}
                        >
                          <Trash2 size={17} />
                        </button>
                      </div>
                    )}
                  </div>
                ))
              )}
            </section>
            <form
              className="stack"
              autoComplete="off"
              onSubmit={(e) => {
                e.preventDefault()
                const next = [...list.rules]
                if (editing < 0) next.push(draft)
                else next[editing] = draft
                void save(next)
              }}
            >
              <h3>{editing < 0 ? 'Nova exclusão' : 'Revisar exclusão'}</h3>
              <label className="formLabel">
                Tipo de exclusão
                <select
                  ref={field}
                  value={draft.kind}
                  onChange={(e) =>
                    setDraft({ ...draft, kind: e.target.value as Restriction['kind'], target: '' })
                  }
                >
                  {Object.entries(names).map(([kind, name]) => (
                    <option key={kind} value={kind}>
                      {name}
                    </option>
                  ))}
                </select>
              </label>
              <label className="formLabel">
                {fields[draft.kind]}
                <select
                  required
                  value={draft.target}
                  onChange={(e) => setDraft({ ...draft, target: e.target.value })}
                >
                  <option value="">Selecione uma opção</option>
                  {draft.kind === 'equipment'
                    ? equipment.map((item) => <option key={item}>{item}</option>)
                    : exercises
                        .filter((e) => draft.kind === 'exercise' || technique(e.id))
                        .map((e) => (
                          <option key={e.id} value={e.id}>
                            {e.name} · {e.equipment}
                          </option>
                        ))}
                </select>
              </label>
              {members.length > 0 && (
                <details className="notice">
                  <summary>
                    Ver família · {members.length} {members.length === 1 ? 'exercício' : 'exercícios'}
                  </summary>
                  {members.map((e) => (
                    <p key={e.id}>{e.name}</p>
                  ))}
                  <p>Exercícios próprios sem família também ficam pendentes de revisão.</p>
                </details>
              )}
              <label className="formLabel">
                Validade (opcional)
                <input
                  type="date"
                  value={draft.until}
                  onChange={(e) => setDraft({ ...draft, until: e.target.value })}
                />
                <small>
                  {activeRule(draft)
                    ? 'Válida até o fim do dia escolhido'
                    : 'Data já vencida. Esta exclusão ficará inativa'}{' '}
                  · {draft.timeZone}
                </small>
              </label>
              <label className="formLabel">
                Motivo privado (opcional)
                <textarea
                  rows={2}
                  maxLength={600}
                  value={draft.reason}
                  onChange={(e) => setDraft({ ...draft, reason: e.target.value })}
                  placeholder="Somente o titular pode consultar este campo"
                />
              </label>
              <p className="notice">
                Ao salvar, fichas com exercícios ou alternativas incompatíveis serão suspensas. O motivo
                fica fora da ficha e do PDF. Registre apenas o necessário e com autorização.
              </p>
              <div className="actions">
                <button type="button" className="btn" disabled={busy} onClick={editing < 0 ? close : reset}>
                  {editing < 0 ? 'Concluir' : 'Cancelar'}
                </button>
                <button className="primary" disabled={busy || stale || !draft.target || removing >= 0}>
                  <ShieldCheck size={17} />
                  {busy ? 'Salvando…' : editing < 0 ? 'Salvar exclusão' : 'Salvar alterações'}
                </button>
              </div>
            </form>
          </>
        )}
      </div>
    </Modal>
  )
}

type ReviewProps = {
  block: Block
  library: Exercise[]
  blocked: ReadonlySet<string>
  update?: (block: Block) => void
}
export function RestrictionReview({ block, library, blocked, update }: ReviewProps) {
  const issues = conflicts(block, blocked)
  if (!issues.length) return null
  const allowed = library.filter((e) => !blocked.has(e.id) && !e.suspended)
  return (
    <section className="notice restrictionReview" role="alert">
      <strong className="inline">
        <AlertCircle size={17} />
        Revise antes de publicar
      </strong>
      {issues.map(({ row, id, alternative }) => {
        const original = library.find((e) => e.id === id)!
        const option = compatibleChoice(
          original,
          allowed.filter((e) => !rowExercises(row).includes(e.id)),
        )
        const linked = techniqueFor(block, row.id)
        return (
          <div key={row.id + ':' + id}>
            <b>
              {alternative ? 'Alternativa incompatível' : 'Exercício incompatível'} · {original.name}
            </b>
            {update &&
              (option ? (
                <>
                  <p>
                    {option.exercise.name} · {option.reason}. Confira as repetições e defina a nova carga.
                  </p>
                  {linked ? (
                    <p>Desfaça a técnica antes de trocar o movimento.</p>
                  ) : (
                    <button
                      className="textBtn"
                      onClick={() => {
                        const exercise = option.exercise.id
                        const next = alternative
                          ? {
                              ...row,
                              alternatives: row.alternatives?.map((a) =>
                                a.exercise === id ? { ...a, exercise, load: '' } : a,
                              ),
                            }
                          : { ...row, exercise, load: '' }
                        update({ ...block, rows: block.rows.map((r) => (r.id === row.id ? next : r)) })
                      }}
                    >
                      Trocar por {option.exercise.name}
                    </button>
                  )}
                </>
              ) : (
                <p>Sem opção compatível neste grupo. Revise ou remova o item.</p>
              ))}
          </div>
        )
      })}
    </section>
  )
}
