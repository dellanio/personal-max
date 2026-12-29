import { useState, type ReactNode } from 'react'
import { ClipboardCheck, Copy, MessageCircle } from 'lucide-react'
import { Avatar, Modal } from './common'
import { type Student, type Workspace } from './model'
import { reminder, type Invoice } from './management'
export type ManageProps = { data: Workspace; save: (data: Workspace, message: string) => Promise<void> }
export function StudentLabel({
  s,
  subtitle,
  name = s.name,
}: {
  s: Student
  subtitle?: string
  name?: string
}) {
  return (
    <div className="inline nameCell">
      <Avatar person={s} size={38} />
      <div className="twoLines">
        <strong>{name}</strong>
        <small>{subtitle || s.goal}</small>
      </div>
    </div>
  )
}
export function Contact({
  s,
  close,
  data,
  bill,
  name,
}: {
  s: Student
  close: () => void
  data: Workspace
  bill?: Invoice
  name?: string
}) {
  const [text, message] = useState(reminder(s, bill, data.payment)),
    [copied, copy] = useState(false),
    [error, alert] = useState('')
  return (
    <Modal title={bill ? 'Lembrete de cobrança' : 'Contato com aluno'} close={close}>
      <div className="stack">
        <StudentLabel s={s} name={name} subtitle={s.phone ? '+' + s.phone : 'WhatsApp não cadastrado'} />
        <label className="formLabel">
          Mensagem
          <textarea
            value={text}
            rows={7}
            maxLength={1200}
            onChange={(e) => {
              message(e.target.value)
              copy(false)
            }}
          />
        </label>
        <p className="notice">
          {s.phone ? 'Confira o nome e o número do aluno.' : 'Selecione o contato correto no WhatsApp.'}{' '}
          Você decide se envia a mensagem no aplicativo.
        </p>
        {error && <small className="danger">{error}</small>}
        <div className="actions">
          <button
            className="btn"
            disabled={!text.trim()}
            onClick={async () => {
              try {
                await navigator.clipboard.writeText(text)
                copy(true)
              } catch {
                alert('Selecione o texto acima e copie a mensagem.')
              }
            }}
          >
            {copied ? <ClipboardCheck /> : <Copy />}
            {copied ? 'Copiada' : 'Copiar texto'}
          </button>
          {text.trim() && (
            <a
              className="primary"
              target="_blank"
              rel="noreferrer"
              href={'https://wa.me/' + (s.phone || '') + '?text=' + encodeURIComponent(text)}
            >
              <MessageCircle />
              Abrir WhatsApp
            </a>
          )}
        </div>
      </div>
    </Modal>
  )
}
export function Metric({
  name,
  value,
  icon,
  active,
  onClick,
  description,
}: {
  name: string
  value: string | number
  icon: ReactNode
  active: boolean
  onClick: () => void
  description?: string
}) {
  return (
    <button className="metricBox" aria-pressed={active} onClick={onClick}>
      <span className="metricIcon">{icon}</span>
      <span>
        <small>{name}</small>
        <strong>{value}</strong>
        {description && <small>{description}</small>}
      </span>
    </button>
  )
}
