import { useState } from 'react'
import { ChevronRight, BookOpen } from 'lucide-react'
import { alternatives, technique } from './technique'
import type { Exercise } from './model'

export function TechniqueGuide({ e }: { e: Exercise }) {
  const cue = technique(e.id)
  if (!cue) return null
  return (
    <details className="techniqueGuide">
      <summary>
        <BookOpen size={16} /> Execução e erros comuns
      </summary>
      <p>{cue.execution}</p>
      <p>
        <b>Erro comum</b> · {cue.mistake}
      </p>
    </details>
  )
}
export function Alternatives({
  e,
  library,
  show,
}: {
  e: Exercise
  library: Exercise[]
  show: (e: Exercise) => void
}) {
  const options = alternatives(e, library)
  const [item, set] = useState('')
  if (!options.length) return null
  return (
    <div className="otherEquipment">
      <label>
        Alternativas por equipamento
        <select aria-label="Equipamento alternativo" value={item} onChange={(ev) => set(ev.target.value)}>
          <option value="">Todos</option>
          {[...new Set(options.map((x) => x.equipment))].sort().map((t) => (
            <option key={t}>{t}</option>
          ))}
        </select>
      </label>
      {options
        .filter((x) => !item || x.equipment === item)
        .map((x) => (
          <button key={x.id} onClick={() => show(x)}>
            <span>
              {x.name}
              <small>{x.equipment}</small>
            </span>
            <ChevronRight size={16} />
          </button>
        ))}
    </div>
  )
}
