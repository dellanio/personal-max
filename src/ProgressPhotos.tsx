import { useEffect, useState } from 'react'
import { ArrowLeft, Camera, Check, ImagePlus, LockKeyhole, Trash2, X } from 'lucide-react'
import { api } from './common'
import type { Assessment } from './assessment'
import { formatDate } from './model'
import { poses, views, type Pose, type Photos, type PhotoInfo } from './photos'

type Props = {
  path: string
  list: Assessment[]
  index: number
  busy: boolean
  task: (fn: () => Promise<void>) => Promise<void>
  back: () => void
  change: (photos: Photos) => void
}
function pictureUrl(path: string, entry: Assessment, pose: Pose) {
  const item = entry.photos?.[pose]
  return item
    ? '/api/' + path + '/' + entry.id + '/photos/' + pose + '?v=' + encodeURIComponent(item.version)
    : ''
}
function Preview({ src, alt }: { src: string; alt: string }) {
  const [failed, fail] = useState(false)
  return (
    <div className="progressImage">
      {src && !failed ? (
        <img src={src} alt={alt} onError={() => fail(true)} />
      ) : (
        <div>
          <Camera size={30} />
          <p>{failed ? 'Foto indisponível. Reabra a avaliação.' : 'Sem foto desta posição'}</p>
        </div>
      )}
    </div>
  )
}
export default function ProgressPhotos({ path, list, index, task, busy, back, change }: Props) {
  const current = list[index]
  const [pose, pick] = useState<Pose>(() => poses.find((k) => !!current.photos?.[k]) || 'front')
  const [compare, select] = useState(''),
    [file, choose] = useState<File>(),
    [preview, show] = useState('')
  const [consent, authorize] = useState(false),
    [removing, remove] = useState(false),
    [error, fail] = useState('')
  const older = list.slice(index + 1)
  const earlier = older.find((r) => r.id === compare) || older.find((r) => r.photos?.[pose]) || older[0]
  const existing = current.photos?.[pose]
  const currentSrc = pictureUrl(path, current, pose),
    previousSrc = earlier ? pictureUrl(path, earlier, pose) : ''
  const endpoint = path + '/' + current.id + '/photos/' + pose
  useEffect(() => {
    if (file) {
      const src = URL.createObjectURL(file)
      show(src)
      return () => URL.revokeObjectURL(src)
    } else show('')
  }, [file])
  function clear() {
    choose(undefined)
    authorize(false)
    remove(false)
    fail('')
  }
  function accept(photo?: File) {
    clear()
    if (!photo) return
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(photo.type) || photo.size > 6 * 1024 * 1024) {
      fail('Escolha uma imagem JPG, PNG ou WebP com até 6 MB.')
      return
    }
    choose(photo)
  }
  function save() {
    if (!file || !consent) return
    const body = new FormData()
    body.set('photo', file)
    body.set('authorized', 'yes')
    body.set('previous', existing?.version || '')
    task(async () => {
      const info = await api<PhotoInfo>(endpoint, body)
      change({ ...current.photos, [pose]: info })
      clear()
    })
  }
  function erase() {
    if (!existing) return
    task(async () => {
      await api(endpoint, { version: existing.version }, 'DELETE')
      const next = { ...current.photos }
      delete next[pose]
      change(next)
      clear()
    })
  }
  return (
    <>
      <div className="between wrapTools">
        <button className="textBtn" onClick={back} disabled={busy}>
          <ArrowLeft size={16} />
          Avaliações
        </button>
        <b>Fotos de evolução</b>
      </div>
      <div className="photoTabs">
        {poses.map((k) => (
          <button
            key={k}
            aria-pressed={pose === k}
            disabled={busy}
            onClick={() => {
              clear()
              pick(k)
              select('')
            }}
          >
            {views[k]}
            {current.photos?.[k] && <Check size={14} />}
          </button>
        ))}
      </div>
      <div className={'photoPair' + (!earlier ? ' singlePhoto' : '')}>
        {earlier && (
          <section>
            <small>Comparar com</small>
            <select
              value={earlier.id}
              aria-label="Comparar com avaliação"
              onChange={(e) => select(e.target.value)}
            >
              {older.map((r, i) => (
                <option key={r.id} value={r.id}>
                  {formatDate(r.date)} · Nº {older.length - i}
                </option>
              ))}
            </select>
            <Preview src={previousSrc} key={previousSrc} alt={'Avaliação anterior · ' + views[pose]} />
          </section>
        )}
        <section>
          <small>{file ? 'Prévia da nova foto' : 'Avaliação selecionada'}</small>
          <strong>
            {formatDate(current.date)} · Nº {list.length - index}
          </strong>
          <Preview
            key={preview || currentSrc}
            src={preview || currentSrc}
            alt={'Avaliação selecionada · ' + views[pose]}
          />
        </section>
      </div>
      {error && (
        <p role="alert" className="danger">
          {error}
        </p>
      )}
      {removing ? (
        <>
          <p>
            Excluir permanentemente a foto de {views[pose].toLowerCase()} de {formatDate(current.date)}?
          </p>
          <div className="actions">
            <button className="btn" disabled={busy} onClick={clear}>
              Cancelar
            </button>
            <button className="primary destructive" disabled={busy} onClick={erase}>
              Confirmar exclusão
            </button>
          </div>
        </>
      ) : file ? (
        <>
          <label className="photoConsent">
            <input type="checkbox" checked={consent} onChange={(e) => authorize(e.target.checked)} />
            Confirmo que tenho autorização para armazenar esta foto e acompanhar a evolução do aluno.
          </label>
          <div className="actions">
            <button className="btn" disabled={busy} onClick={clear}>
              <X />
              Cancelar
            </button>
            <button className="primary" onClick={save} disabled={!consent || busy}>
              <Check />
              {existing ? 'Substituir foto' : 'Salvar foto'}
            </button>
          </div>
        </>
      ) : (
        <>
          <div className="between wrapTools">
            <label className="audioFile btn">
              <ImagePlus />
              {existing ? 'Trocar foto' : 'Adicionar foto'}
              <input
                type="file"
                aria-label="Escolher foto de evolução"
                accept="image/jpeg,image/png,image/webp"
                disabled={busy}
                onChange={(e) => {
                  accept(e.target.files?.[0])
                  e.target.value = ''
                }}
              />
            </label>
            {existing && (
              <button className="textBtn danger" disabled={busy} onClick={() => remove(true)}>
                <Trash2 />
                Excluir foto
              </button>
            )}
          </div>
          {existing && (
            <small>
              Autorização confirmada em {new Date(existing.authorized).toLocaleDateString('pt-BR')}.
            </small>
          )}
        </>
      )}
      <div className="notice privacy">
        <LockKeyhole size={17} />
        <p>
          Fotos privadas, fora do link, da IA e dos PDFs. Use imagens com roupa de treino e enquadramento
          semelhante. JPG, PNG ou WebP até 6 MB.
        </p>
      </div>
    </>
  )
}
