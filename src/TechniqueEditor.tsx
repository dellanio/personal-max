import { useState } from 'react'
import { ArrowDown, Link2Off, Plus, Trash2 } from 'lucide-react'
import { Modal } from './common'
import type { Block, Exercise } from './model'
import {
  groupSize,
  kinds,
  techniqueIssue,
  techniqueFor,
  type Drop,
  type Kind,
  type Technique,
} from './techniques'
import './techniques.css'

type Props = {
  b: Block
  library: Exercise[]
  start: number
  editing?: Technique
  close: () => void
  save: (next: Block) => void
}
const empty = { load: '', reps: '' }
export function TechniqueEditor({ b, library, start, editing, close, save }: Props) {
  const [at, select] = useState(start)
  const first = b.rows[at]
  const [kind, choose] = useState<Kind>(
    editing?.kind ?? (b.rows[at + 1] && !techniqueFor(b, b.rows[at + 1].id) ? 'Bi-set' : 'Drop-set'),
  )
  const [size, resize] = useState(editing?.rows.length ?? 2)
  const [transition, setTransition] = useState(String(editing?.transition ?? 0))
  const [rest, setRest] = useState(String(editing?.rest ?? first.rest))
  const [rounds, setRounds] = useState(first.sets)
  const [confirmed, confirm] = useState(false)
  const [ladder, setLadder] = useState<Drop[]>([
    { load: first.load, reps: first.reps },
    ...(editing?.drops ?? [empty]),
  ])
  const drop = kind === 'Drop-set'
  const count = kind === 'Circuito' ? size : groupSize(kind)
  const rows = b.rows.slice(at, at + count)
  const name = (exercise: string) => library.find((e) => e.id === exercise)?.name
  function changeStart(index: number) {
    const r = b.rows[index]
    select(index)
    setRest(r.rest)
    setRounds(r.sets)
    setLadder([{ load: r.load, reps: r.reps }, empty])
    confirm(false)
  }
  function changeStep(index: number, patch: Partial<Drop>) {
    setLadder(ladder.map((d, i) => (i === index ? { ...d, ...patch } : d)))
  }
  const group: Technique = {
    kind,
    rows: rows.map((r) => r.id),
    transition: transition === '' ? NaN : +transition,
    rest: rest === '' ? NaN : +rest,
    drops: drop ? ladder.slice(1) : undefined,
  }
  const others = b.techniques?.filter((t) => t !== editing) ?? []
  const next: Block = {
    ...b,
    techniques: [...others, group],
    rows: b.rows.map((r) =>
      rows.includes(r)
        ? {
            ...r,
            sets: rounds,
            rest: r.rest && +r.rest <= 3600 ? r.rest : rest,
            ...(drop ? ladder[0] : {}),
          }
        : r,
    ),
  }
  const mismatch = rows.findIndex((r) => +r.sets !== +first.sets)
  const issue =
    rows.length < count
      ? 'Selecione uma sequência de ' + count + ' exercícios consecutivos.'
      : mismatch >= 0
        ? 'As linhas ' +
          (at + 1) +
          ' e ' +
          (at + mismatch + 1) +
          ' têm séries diferentes. Iguale as séries na ficha antes de agrupar.'
        : techniqueIssue(next)
  const changed = +first.sets !== +rounds
  const reset = () => confirm(false)
  return (
    <Modal
      cls="techniqueDialog"
      title={editing ? 'Editar técnica' : 'Técnicas de intensidade'}
      close={close}
    >
      <div className="stack">
        {!editing && (
          <div className="techChoices">
            {kinds.map((k) => (
              <button
                key={k}
                aria-pressed={k === kind}
                onClick={() => {
                  choose(k)
                  reset()
                }}
              >
                {k}
              </button>
            ))}
          </div>
        )}
        <div className="techDescription">
          <b>{kind}</b>
          <p>
            {drop
              ? 'Reduza a carga após cada etapa e repita a sequência em cada série.'
              : 'Faça os exercícios na ordem abaixo e repita a sequência a cada volta.'}
          </p>
        </div>
        {!editing && (
          <div className={kind === 'Circuito' ? 'pair' : ''}>
            <label className="formLabel">
              {drop ? 'Exercício' : 'Começar pelo exercício'}
              <select value={at} onChange={(e) => changeStart(+e.target.value)}>
                {b.rows.map((r, i) => (
                  <option key={r.id} disabled={!!techniqueFor(b, r.id)} value={i}>
                    {i + 1}. {name(r.exercise)}
                  </option>
                ))}
              </select>
            </label>
            {kind === 'Circuito' && (
              <label className="formLabel">
                Quantidade de exercícios
                <select
                  value={size}
                  onChange={(e) => {
                    resize(+e.target.value)
                    reset()
                  }}
                >
                  {Array.from({ length: 11 }, (_, i) => (
                    <option key={i}>{i + 2}</option>
                  ))}
                </select>
              </label>
            )}
          </div>
        )}
        {!drop ? (
          <div className="techSequence">
            {rows.map((r, i) => (
              <div key={r.id}>
                <b>{i + 1}</b>
                <strong>{name(r.exercise)}</strong>
                <small>
                  {r.sets} × {r.reps}
                </small>
              </div>
            ))}
          </div>
        ) : (
          <div className="techDrops">
            {editing && <strong>{name(first.exercise)}</strong>}
            {ladder.map((d, i) => (
              <div className="techStage" key={i}>
                <strong>
                  {!!i && <ArrowDown size={14} />}Etapa {i + 1}
                </strong>
                <label className="formLabel">
                  Carga (kg)
                  <input
                    aria-label={'Carga da etapa ' + (i + 1)}
                    inputMode="decimal"
                    maxLength={7}
                    value={d.load}
                    onChange={(e) => changeStep(i, { load: e.target.value })}
                  />
                </label>
                <label className="formLabel">
                  Reps
                  <input
                    aria-label={'Repetições da etapa ' + (i + 1)}
                    inputMode="numeric"
                    maxLength={3}
                    value={d.reps}
                    onChange={(e) => changeStep(i, { reps: e.target.value })}
                  />
                </label>
                {!!i && ladder.length > 2 && (
                  <button
                    className="icon"
                    aria-label={'Excluir etapa ' + (i + 1)}
                    onClick={() => setLadder(ladder.filter((_, j) => i !== j))}
                  >
                    <Trash2 size={16} />
                  </button>
                )}
              </div>
            ))}
            {ladder.length < 4 && (
              <button className="textBtn" onClick={() => setLadder([...ladder, empty])}>
                <Plus size={16} />
                Adicionar redução
              </button>
            )}
          </div>
        )}
        <div className="techTiming">
          <label className="formLabel">
            {drop ? 'Séries' : 'Voltas'}
            <input
              inputMode="numeric"
              maxLength={2}
              value={rounds}
              onChange={(e) => {
                if (/^\d*$/.test(e.target.value)) {
                  setRounds(e.target.value)
                  reset()
                }
              }}
            />
          </label>
          <label className="formLabel">
            Transição (s)
            <input
              inputMode="numeric"
              maxLength={4}
              value={transition}
              onChange={(e) => {
                if (/^\d*$/.test(e.target.value)) setTransition(e.target.value)
              }}
            />
          </label>
          <label className="formLabel">
            Descanso (s)
            <input
              inputMode="numeric"
              maxLength={4}
              value={rest}
              onChange={(e) => {
                if (/^\d*$/.test(e.target.value)) setRest(e.target.value)
              }}
            />
          </label>
        </div>
        <small>
          A transição vale entre {drop ? 'etapas' : 'exercícios'}. O descanso vem após cada{' '}
          {drop ? 'série' : 'volta'}, exceto ao terminar o treino.
        </small>
        {issue ? (
          <div role="alert" className="notice danger">
            {issue}
          </div>
        ) : (
          changed && (
            <label className="inline">
              <input type="checkbox" checked={confirmed} onChange={(e) => confirm(e.target.checked)} />
              Confirmo a alteração de {first.sets} para {rounds} séries{' '}
              {drop ? 'neste exercício' : 'em todo o grupo'}.
            </label>
          )
        )}
        {editing && (
          <small>
            Para mover ou excluir um exercício, desfaça o vínculo. As linhas e as séries serão mantidas.
          </small>
        )}
        <div className="actions">
          {editing ? (
            <button
              className="textBtn danger"
              onClick={() => save({ ...b, techniques: others.length ? others : undefined })}
            >
              <Link2Off size={15} />
              Desfazer vínculo
            </button>
          ) : (
            <button className="btn" onClick={close}>
              Cancelar
            </button>
          )}
          <button
            className="primary"
            disabled={!!issue || (changed && !confirmed)}
            onClick={() => save(next)}
          >
            {editing ? 'Salvar técnica' : 'Aplicar técnica'}
          </button>
        </div>
      </div>
    </Modal>
  )
}
