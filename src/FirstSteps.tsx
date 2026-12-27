import { UserPlus, ClipboardList, Check, Send, X, ArrowRight, Search } from 'lucide-react'
import { type Block, validRow } from './model'

type Props = {
  name?: string
  block?: Block
  dismiss: () => void
  open: (name: string) => void
  search: () => void
  publish: () => void
}
const steps = ['Cadastre um aluno', 'Monte a ficha', 'Publique o treino']
export function FirstSteps({ name, block, dismiss, open, search, publish }: Props) {
  const index = !name ? 0 : !block?.rows.length ? 1 : 2
  const ready = !!block?.rows.every(validRow)
  return (
    <section aria-label="Primeiros passos" className={'card guideBox ' + (!name ? 'guideStart' : '')}>
      <div className="between">
        <strong>Primeiros passos</strong>
        <small>Etapa {index + 1} de 3</small>
        <button className="icon" title="Ocultar guia" aria-label="Ocultar guia" onClick={dismiss}>
          <X size={16} />
        </button>
      </div>
      <div className="guideProgress">
        {steps.map((step, i) => (
          <span key={step} className={i <= index ? 'reached' : ''} />
        ))}
      </div>
      {!name ? (
        <>
          <h2>Seu primeiro treino</h2>
          <p>Comece pelo nome do aluno. Depois, use um modelo ou crie a ficha na biblioteca.</p>
          <ol>
            {steps.map((step, i) => (
              <li key={step} aria-current={i === index ? 'step' : undefined}>
                <span>{i + 1}</span>
                {step}
              </li>
            ))}
          </ol>
          <button className="primary" onClick={() => open('newStudent')}>
            <UserPlus />
            Cadastrar primeiro aluno
          </button>
        </>
      ) : (
        <div className="guideTask">
          <span>
            <Check size={16} />
            {index === 1
              ? 'Escolha os exercícios de ' + name + '.'
              : ready
                ? 'Confira o treino de ' + name + ' antes de publicar.'
                : 'Complete os campos da ficha para publicar.'}
          </span>
          {index === 1 ? (
            <>
              <button className="textBtn" onClick={search}>
                <Search size={15} />
                Buscar
              </button>
              <button className="btn" onClick={() => open('models')}>
                <ClipboardList size={16} />
                Usar modelo
              </button>
            </>
          ) : ready ? (
            <button className="btn" onClick={publish}>
              <Send size={15} />
              Revisar e publicar
            </button>
          ) : (
            <button
              className="textBtn"
              onClick={() => document.querySelector<HTMLInputElement>('.workout .cell input')?.focus()}
            >
              Editar <ArrowRight />
            </button>
          )}
        </div>
      )}
    </section>
  )
}
