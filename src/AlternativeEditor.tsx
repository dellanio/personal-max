import { useState } from 'react'
import { Plus, Trash2 } from 'lucide-react'
import { Modal, Thumb, clean, SearchBox } from './common'
import { validTarget, type Alternative, type Exercise, type Row } from './model'
import { alternatives } from './technique'
import './alternatives.css'

type Props = {
  row: Row
  library: Exercise[]
  blocked: ReadonlySet<string>
  save: (options?: Alternative[]) => void
  close: () => void
}
export function AlternativeEditor({ row, library, blocked, save, close }: Props) {
  const [options, setOptions] = useState(row.alternatives ?? [])
  const [query, search] = useState('')
  const [selection, select] = useState('')
  const original = library.find((e) => e.id === row.exercise)!
  const words = clean(query).trim()
  const candidates = words
    ? library.filter(
        (e) =>
          !e.suspended &&
          e.id !== row.exercise &&
          clean([e.name, e.equipment, e.aliases].join(' ')).includes(words),
      )
    : alternatives(original, library)
  const available = candidates.filter(
    (e) => !blocked.has(e.id) && !options.some((a) => a.exercise === e.id),
  )
  const full = options.length === 3
  function add() {
    if (!selection || full || blocked.has(selection)) return
    setOptions([...options, { exercise: selection, reps: row.reps, load: '' }])
    select('')
    search('')
  }
  function change(option: Alternative, patch: Partial<Alternative>) {
    setOptions(options.map((a) => (a === option ? { ...a, ...patch } : a)))
  }
  const incompatible = options.some((a) => blocked.has(a.exercise))
  const invalid = options.some((a) => !validTarget(a))
  return (
    <Modal title="Substituições autorizadas" cls="alternativeEditor" close={close}>
      <div className="stack">
        <div className="techDescription">
          <strong>{original.name}</strong>
          <p>
            Escolha até três alternativas. O aluno pode trocar antes da primeira série. As séries e o
            descanso continuam iguais.
          </p>
        </div>
        {!full && (
          <SearchBox
            placeholder="Nome ou equipamento"
            value={query}
            onChange={(value) => {
              search(value)
              select('')
            }}
          />
        )}
        <div className="alternativePicker">
          <label className="formLabel">
            Exercício alternativo
            <select
              aria-label="Exercício alternativo"
              value={selection}
              disabled={full || !available.length}
              onChange={(e) => select(e.target.value)}
            >
              <option value="">
                {full ? 'Limite atingido' : available.length ? 'Escolha uma opção' : 'Nenhuma opção'}
              </option>
              <optgroup label={words ? 'Resultados da biblioteca' : 'Variações por equipamento'}>
                {available.map((e) => (
                  <option key={e.id} value={e.id}>
                    {e.name} · {e.equipment}
                  </option>
                ))}
              </optgroup>
            </select>
          </label>
          <button className="btn" disabled={!selection} onClick={add} aria-label="Adicionar alternativa">
            <Plus size={18} />
          </button>
        </div>
        {selection && (
          <small role="status">Use o botão + para adicionar a alternativa ou limpe a seleção.</small>
        )}
        {!full && !available.length && (
          <small role="status">
            {words
              ? 'Tente outro nome ou equipamento.'
              : 'Use a busca para escolher outro movimento da biblioteca.'}
          </small>
        )}
        {options.map((option) => {
          const e = library.find((x) => x.id === option.exercise)!
          return (
            <div key={e.id} className="alternativeCard">
              <div className="inline">
                <Thumb e={e} />
                <span>
                  <strong>{e.name}</strong>
                  <small>
                    {blocked.has(e.id)
                      ? 'Incompatível · remova esta alternativa'
                      : e.suspended
                        ? 'Suspenso · remova antes de publicar'
                        : e.equipment}
                  </small>
                </span>
                <button
                  className="icon danger"
                  aria-label={'Remover ' + e.name}
                  onClick={() => setOptions(options.filter((a) => a !== option))}
                >
                  <Trash2 size={17} />
                </button>
              </div>
              <div className="pair">
                <label className="formLabel">
                  Repetições
                  <input
                    aria-label={'Repetições · ' + e.name}
                    maxLength={12}
                    value={option.reps}
                    onChange={(ev) => change(option, { reps: ev.target.value })}
                  />
                </label>
                <label className="formLabel">
                  Carga (kg)
                  <input
                    aria-label={'Carga (kg) · ' + e.name}
                    inputMode="decimal"
                    maxLength={7}
                    value={option.load}
                    placeholder="Sem carga"
                    onChange={(ev) => change(option, { load: ev.target.value })}
                  />
                </label>
              </div>
            </div>
          )
        })}
        {invalid && (
          <div className="notice danger" role="alert">
            Informe as repetições. Use uma carga de até 9.999,99 kg ou deixe o campo vazio.
          </div>
        )}
        <div className="actions">
          <button className="btn" onClick={close}>
            Cancelar
          </button>
          <button
            className="primary"
            disabled={invalid || !!selection || incompatible}
            onClick={() => save(options.length ? options : undefined)}
          >
            Salvar alternativas
          </button>
        </div>
      </div>
    </Modal>
  )
}
