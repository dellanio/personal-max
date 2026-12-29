import { Check } from 'lucide-react'
import { useId, useState } from 'react'
import { Modal, Media, Thumb } from './common'
import { TechniqueGuide } from './TechniqueGuide'
import type { Exercise, Row } from './model'

type Props = {
  row: Row
  library: Exercise[]
  current?: string
  choose: (exercise?: string) => void
  close: () => void
}
export function AlternativeChooser({ row, library, current, choose, close }: Props) {
  const description = useId()
  const [selected, select] = useState(current)
  const original = library.find((e) => e.id === row.exercise)!
  const demo = library.find((e) => e.id === selected)
  return (
    <Modal title="Trocar exercício" cls="alternativeChooser" close={close}>
      <div className="stack">
        <p>
          Escolha uma alternativa a <strong>{original.name}</strong> para todas as séries deste exercício.
        </p>
        <div className="choiceList">
          {row.alternatives?.map((option) => {
            const e = library.find((item) => item.id === option.exercise)!
            return (
              <button
                key={e.id}
                aria-pressed={e.id === selected}
                aria-label={'Ver ' + e.name}
                aria-describedby={description + e.id}
                onClick={() => select(e.id)}
              >
                <Thumb e={e} />
                <span>
                  <strong>{e.name}</strong>
                  <small id={description + e.id}>
                    {e.equipment} · {row.sets} × {option.reps} ·{' '}
                    {option.load ? option.load + ' kg' : 'Sem carga'}
                  </small>
                </span>
                {selected === e.id && <Check size={18} />}
              </button>
            )
          })}
        </div>
        {demo && (
          <div key={demo.id} aria-live="polite">
            {demo.image || demo.video || demo.motion || demo.suspended ? (
              <Media e={demo} />
            ) : (
              <small>Demonstração indisponível. Confira a execução com o personal.</small>
            )}
            <TechniqueGuide e={demo} />
          </div>
        )}
        <button className="go" disabled={!demo || current === selected} onClick={() => choose(selected)}>
          Usar alternativa
        </button>
        {current && (
          <button className="aux" onClick={() => choose()}>
            Voltar ao original
          </button>
        )}
      </div>
    </Modal>
  )
}
