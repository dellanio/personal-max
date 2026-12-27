import { useState, type KeyboardEvent, type DragEvent } from 'react'
import {
  GripVertical,
  Ellipsis,
  ArrowUp,
  ArrowDown,
  Copy,
  Trash2,
  MessageSquareText,
  PlayCircle,
  Plus,
  Pencil,
  Timer,
  Dumbbell,
  Layers3,
  Save,
  FolderOpen,
  FileDown,
  History,
  PanelTopOpen,
  StickyNote,
  Check,
  CloudCheck,
  Undo2,
  Redo2,
} from 'lucide-react'
import { exerciseRow, stats, id, type Block, type Row, type Exercise } from './model'
import { Menu } from './common'

type Props = {
  b: Block
  library: Exercise[]
  update: (b: Block, key?: string) => void
  rowDetail: (r: Row) => void
  add: () => void
  view: (e: Exercise) => void
} & (
  | { shared: true; dup?: () => void }
  | {
      shared?: false
      dup: () => void
      open: (name: string) => void
      pdf: () => void
      linked: boolean
      status: string
      travel: (redo?: boolean) => void
      canUndo: boolean
      canRedo: boolean
    }
)
export default function Editor(props: Props) {
  const { b, library, update, rowDetail, dup, add, view, shared } = props
  const full = b.rows.length >= 120
  const [editing, edit] = useState(false),
    [over, dropOver] = useState(-1)
  const { sets, minutes } = stats(b)
  function changeRow(index: number, patch: Partial<Row>, key?: string) {
    update({ ...b, rows: b.rows.map((r, i) => (i === index ? { ...r, ...patch } : r)) }, key)
  }
  function move(from: number, to: number) {
    const rows = b.rows.slice()
    rows.splice(to, 0, ...rows.splice(from, 1))
    update({ ...b, rows })
  }
  function duplicate(index: number) {
    if (full) return
    const rows = b.rows.slice()
    rows.splice(index + 1, 0, { ...rows[index], id: id() })
    update({ ...b, rows })
  }
  function drop(e: DragEvent, index: number) {
    e.preventDefault()
    e.stopPropagation()
    dropOver(-1)
    const exerciseId = e.dataTransfer.getData('exercise')
    const exercise = library.find((i) => i.id === exerciseId)
    if (!full && exercise) {
      const rows = b.rows.slice()
      rows.splice(index, 0, exerciseRow(exercise))
      update({ ...b, rows })
      return
    }
    const row = e.dataTransfer.getData('row'),
      i = b.rows.findIndex((r) => r.id === row)
    if (i >= 0) move(i, index)
  }
  function keypress(e: KeyboardEvent, index: number) {
    if (e.key === 'Enter') {
      e.preventDefault()
      if (!full) add()
    }
    if (e.key === 'Tab') {
      const input = e.target as HTMLInputElement
      const row = input.closest('.row')
      const next =
        e.shiftKey && input.closest('.sets')
          ? row?.previousElementSibling?.querySelector<HTMLInputElement>('.rest input')
          : !e.shiftKey && input.closest('.rest')
            ? row?.nextElementSibling?.querySelector<HTMLInputElement>('.sets input')
            : null
      if (next) {
        e.preventDefault()
        next.focus()
      }
    }
    if (e.altKey && e.key.toLowerCase() === 'd') {
      e.preventDefault()
      duplicate(index)
    }
    if (e.altKey && e.key === 'ArrowDown' && index < b.rows.length - 1) {
      e.preventDefault()
      move(index, index + 1)
    }
    if (e.altKey && e.key === 'ArrowUp' && index) {
      e.preventDefault()
      move(index, index - 1)
    }
  }
  const fields = [
    ['sets', 'Séries'],
    ['reps', 'Reps'],
    ['load', 'Carga (kg)'],
    ['rest', 'Descanso'],
  ] as const
  return (
    <>
      <section
        className="card workout"
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => drop(e, b.rows.length)}
        onDragLeave={(e) => {
          if (!e.currentTarget.contains(e.relatedTarget as Node)) dropOver(-1)
        }}
      >
        <div className="blockTitle between">
          <div className="nameBox">
            {editing ? (
              <form
                onSubmit={(e) => {
                  e.preventDefault()
                  ;(e.currentTarget.elements[0] as HTMLInputElement).blur()
                }}
              >
                <input
                  autoFocus
                  aria-label="Nome do treino"
                  maxLength={90}
                  defaultValue={b.title}
                  onFocus={(e) => e.target.select()}
                  onKeyDown={(e) => {
                    if (e.key === 'Escape') {
                      e.currentTarget.value = b.title
                      e.currentTarget.blur()
                    }
                  }}
                  onBlur={(e) => {
                    if (e.target.value.trim()) update({ ...b, title: e.target.value.trim() })
                    edit(false)
                  }}
                />
                <button className="icon" type="submit" title="Salvar nome">
                  <Check />
                </button>
              </form>
            ) : (
              <button onClick={() => edit(true)} className="editTitle" title="Editar nome do treino">
                <h2>{b.title}</h2>
                <Pencil size={15} />
              </button>
            )}
            <div className="stats">
              <span>
                <Dumbbell size={15} />
                {b.rows.length} {b.rows.length === 1 ? 'exercício' : 'exercícios'}
              </span>
              <span>
                <Layers3 size={15} />
                {sets} {sets === 1 ? 'série' : 'séries'}
              </span>
              <span title="Duração estimada">
                <Timer size={15} />~{minutes} min
              </span>
            </div>
          </div>
          <div className="inline blockTools">
            {dup && (
              <button className="icon" onClick={dup} title="Duplicar treino" aria-label="Duplicar treino">
                <Copy />
              </button>
            )}
            {!shared && (
              <>
                {' '}
                <button
                  className="icon"
                  title="Baixar PDF"
                  aria-label="Baixar PDF"
                  onClick={props.pdf}
                  disabled={!b.rows.length}
                >
                  <FileDown size={19} />
                </button>
                <Menu
                  title="Mais opções de treino"
                  items={[
                    { label: 'Renomear', icon: <Pencil />, action: () => edit(true) },
                    { label: 'Aplicar modelo', icon: <FolderOpen />, action: () => props.open('models') },
                    {
                      label: 'Salvar como modelo',
                      icon: <Save />,
                      action: () => props.open('saveModel'),
                      disabled: !b.rows.length,
                    },
                    { label: 'Duplicar treino', icon: <Copy />, action: dup },
                    {
                      label: 'Baixar PDF',
                      icon: <FileDown />,
                      action: props.pdf,
                      disabled: !b.rows.length,
                    },
                    { label: 'Histórico', icon: <History />, action: () => props.open('history') },
                    {
                      label: 'Excluir treino',
                      icon: <Trash2 />,
                      danger: true,
                      line: true,
                      action: () => props.open('deleteBlock'),
                      disabled: props.linked,
                    },
                  ]}
                >
                  <Ellipsis size={21} />
                </Menu>
              </>
            )}{' '}
          </div>
        </div>
        <div className="tableHead gridRow">
          <span>Exercício</span>
          {fields.map(([, s]) => (
            <span key={s}>{s}</span>
          ))}
          <span />
        </div>
        <div className="rows">
          {b.rows.map((r, i) => {
            const ex = library.find((x) => x.id === r.exercise)!
            return (
              <div
                className={'gridRow row ' + (over === i ? 'over' : '')}
                key={r.id}
                onDragOver={(e) => {
                  e.preventDefault()
                  dropOver(i)
                }}
                onDrop={(e) => drop(e, i)}
              >
                <div className="rowInfo">
                  <span
                    title="Arraste para reordenar"
                    draggable
                    onDragStart={(e) => {
                      e.dataTransfer.setData('row', r.id)
                      e.dataTransfer.effectAllowed = 'move'
                    }}
                    onDragEnd={() => dropOver(-1)}
                    className="grip"
                  >
                    <GripVertical size={17} />
                  </span>
                  <button
                    tabIndex={-1}
                    className="rowName"
                    title={ex.name + ' · Editar detalhes'}
                    onClick={() => rowDetail(r)}
                  >
                    <strong>
                      {ex.name}
                      {(r.note || r.tempo) && <MessageSquareText size={13} />}
                    </strong>
                    <small>
                      {ex.muscle} · {ex.equipment}
                    </small>
                  </button>
                </div>
                {fields.map(([k, s]) => (
                  <label key={k} className={'cell ' + k}>
                    <span>{s}</span>
                    <input
                      aria-label={s + ' · ' + ex.name}
                      inputMode={k === 'reps' ? 'text' : k === 'load' ? 'decimal' : 'numeric'}
                      value={r[k]}
                      onKeyDown={(e) => keypress(e, i)}
                      onChange={(e) => {
                        const v = e.target.value
                        if (
                          k === 'load'
                            ? !/^\d{0,4}([,.]\d{0,2})?$/.test(v)
                            : k !== 'reps' && !/^\d*$/.test(v)
                        )
                          return
                        changeRow(i, { [k]: v }, r.id + k)
                      }}
                      maxLength={k === 'sets' ? 2 : k === 'rest' ? 4 : 12}
                      placeholder={k === 'load' ? '–' : ''}
                      onFocus={(e) => e.target.select()}
                    />
                    {k === 'rest' && <i>s</i>}
                  </label>
                ))}
                <Menu
                  title={'Opções de ' + ex.name}
                  items={[
                    {
                      label: 'Observações e cadência',
                      icon: <MessageSquareText />,
                      action: () => rowDetail(r),
                    },
                    { label: 'Ver exercício', icon: <PlayCircle />, action: () => view(ex) },
                    {
                      label: 'Duplicar exercício',
                      icon: <Copy />,
                      action: () => duplicate(i),
                      disabled: full,
                    },
                    {
                      label: 'Mover para cima',
                      icon: <ArrowUp />,
                      action: () => move(i, i - 1),
                      disabled: !i,
                    },
                    {
                      label: 'Mover para baixo',
                      icon: <ArrowDown />,
                      action: () => move(i, i + 1),
                      disabled: i === b.rows.length - 1,
                    },
                    {
                      label: 'Remover',
                      danger: true,
                      line: true,
                      icon: <Trash2 />,
                      action: () => update({ ...b, rows: b.rows.filter((x) => x.id !== r.id) }),
                    },
                  ]}
                >
                  <Ellipsis size={19} />
                </Menu>
              </div>
            )
          })}
        </div>
        {!shared && !b.rows.length && (
          <div className="empty">
            <PanelTopOpen />
            <strong>Monte o treino</strong>Busque exercícios na biblioteca ou comece por um modelo.
            <button className="textBtn" onClick={() => props.open('models')}>
              Aplicar modelo
            </button>
          </div>
        )}
        <div className="addRow">
          <button disabled={full} onClick={add}>
            <Plus size={17} />
            {full ? 'Limite de 120 exercícios' : 'Adicionar exercício'}
          </button>
        </div>
      </section>
      <div className="note card">
        <label htmlFor="notes">
          <StickyNote size={17} />
          Observações do treino
        </label>
        <textarea
          id="notes"
          maxLength={1200}
          rows={2}
          placeholder="Adicione orientações para o aluno..."
          value={b.note}
          onChange={(e) => update({ ...b, note: e.target.value }, b.id + 'note')}
        />
      </div>
      {!shared && (
        <div className="editorFooter">
          <button onClick={() => props.open('history')}>
            <History size={16} />
            Histórico
          </button>
          <span>
            <CloudCheck size={16} />
            {props.status === 'Salvo' ? 'Alterações salvas' : props.status}
          </span>
          <button
            className="icon"
            onClick={() => props.travel()}
            disabled={!props.canUndo}
            title="Desfazer"
          >
            <Undo2 />
          </button>
          <button
            className="icon"
            onClick={() => props.travel(true)}
            disabled={!props.canRedo}
            title="Refazer"
          >
            <Redo2 />
          </button>
        </div>
      )}
    </>
  )
}
