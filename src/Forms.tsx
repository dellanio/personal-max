import { useState, type ReactNode, type FormEvent } from 'react'
import { Video, ImagePlus } from 'lucide-react'
import { id, week, type Student, type Person, type Exercise } from './model'
import { Avatar, upload, errorMessage } from './common'
import { whatsappNumber } from './management'
import { catalog, categories } from './catalog'
export function Form({
  destructive = false,
  keepOpen = false,
  children,
  save,
  submit,
  close,
}: {
  destructive?: boolean
  keepOpen?: boolean
  children: ReactNode
  save: string
  submit: (data: FormData) => void | Promise<void>
  close: () => void
}) {
  const [busy, setBusy] = useState(false),
    [error, setError] = useState('')
  async function handle(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if (busy) return
    setBusy(true)
    try {
      await submit(new FormData(e.currentTarget))
      if (!keepOpen) close()
    } catch (e) {
      setError(errorMessage(e))
    } finally {
      setBusy(false)
    }
  }
  return (
    <form onSubmit={handle} className="stack">
      {children}
      {error && (
        <p className="danger" role="alert">
          {error}
        </p>
      )}
      <div className="actions">
        <button type="button" className="btn" onClick={close}>
          Cancelar
        </button>
        <button disabled={busy} className={destructive ? 'primary destructive' : 'primary'}>
          {busy ? 'Aguarde…' : save}
        </button>
      </div>
    </form>
  )
}
export function Field({
  label,
  name,
  value = '',
  placeholder,
  required = true,
  type = 'text',
  max = 90,
}: {
  label: string
  name: string
  value?: string
  placeholder?: string
  required?: boolean
  type?: string
  max?: number
}) {
  return (
    <label className="formLabel">
      {label}
      <input
        name={name}
        required={required}
        defaultValue={value}
        type={type}
        placeholder={placeholder}
        maxLength={max}
        minLength={type === 'password' ? 8 : 1}
        pattern={type === 'text' && required ? '.*\\S.*' : undefined}
      />
    </label>
  )
}
export const val = (f: FormData, k: string) => String(f.get(k) || '').trim()
function Upload({ video = false, p }: { video?: boolean; p?: Person }) {
  const [file, set] = useState('')
  return (
    <label className="upload">
      {p ? <Avatar person={p} size={42} /> : video ? <Video /> : <ImagePlus />}
      <span className="twoLines">
        <strong>{file || (video ? 'Adicionar vídeo ou foto' : 'Escolher foto')}</strong>
        <small>
          {video ? 'Até 30 MB · primeiros 30 s do vídeo, sem áudio' : 'JPG, PNG ou WebP · opcional'}
        </small>
      </span>
      <input
        type="file"
        name="media"
        accept={'image/png,image/jpeg,image/webp' + (video ? ',video/mp4,video/quicktime,video/webm' : '')}
        onChange={(e) => set(e.target.files?.[0]?.name || '')}
      />
    </label>
  )
}
async function getMedia(f: FormData) {
  const file = f.get('media') as File
  return file?.size ? await upload(file) : undefined
}
export function StudentForm({
  s,
  save,
  close,
}: {
  s?: Student
  save: (s: Student) => void
  close: () => void
}) {
  return (
    <Form
      close={close}
      save={s ? 'Salvar alterações' : 'Cadastrar aluno'}
      submit={async (f) => {
        const media = await getMedia(f)
        save({
          id: id(),
          weeks: [week()],
          last: '',
          ...s,
          name: val(f, 'name'),
          photo: media?.image || s?.photo || '',
          goal: val(f, 'goal'),
          phone: whatsappNumber(val(f, 'phone')),
          level: val(f, 'level'),
          weeklyGoal: Number(val(f, 'weeklyGoal')) || undefined,
          expires: val(f, 'expires'),
        })
      }}
    >
      <Upload p={s} />
      <Field label="Nome do aluno" name="name" placeholder="Nome e sobrenome" value={s?.name} />
      <Field
        label="WhatsApp com DDD (opcional)"
        type="tel"
        name="phone"
        required={false}
        max={20}
        placeholder="(11) 99999-9999"
        value={s?.phone ? '+' + s.phone : ''}
      />
      <Field label="Objetivo" name="goal" value={s?.goal || 'Hipertrofia'} />
      <label className="formLabel">
        Nível
        <select name="level" defaultValue={s?.level}>
          {['Iniciante', 'Intermediário', 'Avançado'].map((x) => (
            <option key={x}>{x}</option>
          ))}
        </select>
      </label>
      <label className="formLabel">
        Meta semanal do aluno
        <select name="weeklyGoal" defaultValue={s?.weeklyGoal || ''}>
          <option value="">Sem meta definida</option>
          {[1, 2, 3, 4, 5, 6, 7].map((n) => (
            <option key={n} value={n}>
              {n} {n === 1 ? 'dia' : 'dias'} de treino
            </option>
          ))}
        </select>
      </label>
      <Field
        label="Vencimento do treino (opcional)"
        name="expires"
        required={false}
        type="date"
        value={s?.expires}
      />
    </Form>
  )
}
export function Profile({
  person,
  save,
  close,
}: {
  person: Person
  save: (p: Person) => void
  close: () => void
}) {
  return (
    <Form
      close={close}
      save="Salvar perfil"
      submit={async (f) =>
        save({ name: val(f, 'name'), photo: (await getMedia(f))?.image || person.photo })
      }
    >
      <Upload p={person} />
      <Field label="Nome do personal" name="name" value={person.name} />
      <small>Seu nome e foto aparecem nas próximas publicações.</small>
    </Form>
  )
}
export function ExerciseForm({ save, close }: { save: (e: Exercise) => void; close: () => void }) {
  return (
    <Form
      close={close}
      save="Criar exercício"
      submit={async (f) => {
        const media = await getMedia(f)
        save({
          id: id(),
          name: val(f, 'name'),
          muscle: val(f, 'muscle'),
          equipment: val(f, 'equipment'),
          kind: val(f, 'kind'),
          image: media?.image || '',
          video: media?.video || '',
        })
      }}
    >
      <Field label="Nome do exercício" name="name" placeholder="Ex. Remada na máquina" />
      <div className="pair">
        {(['muscle', 'equipment'] as const).map((k) => (
          <label key={k} className="formLabel">
            {k === 'muscle' ? 'Músculo' : 'Equipamento'}
            <select name={k}>
              {Array.from(new Set(catalog.map((e) => e[k])))
                .sort()
                .concat('Outro')
                .map((x) => (
                  <option key={x}>{x}</option>
                ))}
            </select>
          </label>
        ))}
      </div>
      <label className="formLabel">
        Categoria
        <select name="kind">
          {categories.map((kind) => (
            <option key={kind}>{kind}</option>
          ))}
        </select>
      </label>
      <Upload video />
      <small>Use apenas materiais que você tem permissão para compartilhar com seus alunos.</small>
    </Form>
  )
}
