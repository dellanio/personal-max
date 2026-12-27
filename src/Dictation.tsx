import { useEffect, useRef, useState } from 'react'
import { AudioLines, Mic, Square, X } from 'lucide-react'
import { errorMessage } from './common'

type Phase = 'idle' | 'request' | 'listen' | 'send'
async function samples(blob: Blob) {
  // Decode in memory. The server accepts only mono 16 kHz PCM, never media files.
  const context = new OfflineAudioContext(1, 16000, 16000)
  let clip
  try {
    clip = await context.decodeAudioData(await blob.arrayBuffer())
  } catch {
    throw Error('Áudio incompatível. Use uma gravação curta em WAV, MP3, M4A ou WebM.')
  }
  if (clip.duration < 0.5 || clip.duration > 21) throw Error('Use uma gravação de 1 a 20 segundos.')
  const pcm = new Int16Array(Math.min(320000, clip.length))
  const data = clip.getChannelData(0)
  for (let i = 0; i < pcm.length; i++) pcm[i] = Math.round(Math.max(-1, Math.min(1, data[i])) * 32767)
  return pcm
}
export default function Dictation({
  setText,
  onBusy,
}: {
  setText: (text: string) => void
  onBusy: (busy: boolean) => void
}) {
  const [expanded, show] = useState(false),
    [phase, stage] = useState<Phase>('idle'),
    [elapsed, tick] = useState(0),
    [error, fail] = useState('')
  const active = useRef<MediaRecorder | null>(null),
    controller = useRef<AbortController | null>(null)
  const limit = useRef(0),
    clock = useRef(0),
    generation = useRef(0)
  function release() {
    clearTimeout(limit.current)
    clearInterval(clock.current)
    active.current?.stream.getTracks().forEach((track) => track.stop())
    active.current = null
  }
  function clean() {
    generation.current++
    if (active.current) active.current.onstop = null
    release()
    controller.current?.abort()
  }
  useEffect(() => clean, [])
  function change(next: Phase) {
    stage(next)
    onBusy(next !== 'idle')
  }
  function cancel() {
    clean()
    change('idle')
    fail('')
    show(false)
  }
  async function send(blob: Blob) {
    const code = ++generation.current
    fail('')
    change('send')
    try {
      if (blob.size > 5 * 1024 * 1024) throw Error('Selecione um áudio de até 5 MB.')
      const pcm = await samples(blob)
      if (code !== generation.current) return
      controller.current = new AbortController()
      const response = await fetch('/api/dictation', {
        method: 'POST',
        body: pcm,
        signal: controller.current.signal,
        headers: { 'Content-Type': 'application/octet-stream', 'X-Personal-Max': '1' },
      })
      const data = await response.json()
      if (!response.ok) throw Error(data.message || 'Não foi possível transcrever.')
      if (code !== generation.current) return
      setText(data.text)
      show(false)
    } catch (e) {
      if (code === generation.current) fail(errorMessage(e))
    } finally {
      if (code === generation.current) change('idle')
    }
  }
  async function start() {
    const code = ++generation.current
    change('request')
    tick(0)
    fail('')
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: { channelCount: 1, noiseSuppression: true },
      })
      if (code !== generation.current) {
        stream.getTracks().forEach((t) => t.stop())
        return
      }
      let recorder: MediaRecorder
      try {
        recorder = new MediaRecorder(stream)
      } catch (e) {
        stream.getTracks().forEach((t) => t.stop())
        throw e
      }
      active.current = recorder
      const parts: Blob[] = []
      recorder.ondataavailable = (e) => parts.push(e.data)
      recorder.onerror = () => {
        if (code === generation.current) {
          clean()
          fail('O microfone interrompeu a gravação.')
          change('idle')
        }
      }
      recorder.onstop = () => {
        release()
        if (code === generation.current) send(new Blob(parts, { type: recorder.mimeType }))
      }
      recorder.start()
      change('listen')
      clock.current = window.setInterval(() => tick((n) => n + 1), 1000)
      limit.current = window.setTimeout(() => stop(), 20000)
    } catch {
      if (code === generation.current) {
        release()
        change('idle')
        fail('Sem acesso ao microfone. Verifique a permissão ou selecione um arquivo de áudio.')
      }
    }
  }
  function stop() {
    if (active.current?.state === 'recording') active.current.stop()
  }
  return (
    <div className="dictation">
      {!expanded ? (
        <button className="textBtn" onClick={() => show(true)}>
          <Mic size={15} />
          Ditar pedido
        </button>
      ) : (
        <>
          <div className="between">
            <b className="inline">
              <AudioLines size={17} />
              Ditado em português
            </b>
            <button aria-label="Cancelar ditado" className="icon" onClick={cancel}>
              <X />
            </button>
          </div>
          <p>
            Grave até 20 s sem incluir dados pessoais. O servidor do PersonalMax transcreve o áudio sem
            salvar a gravação. Confira o texto antes de gerar a ficha.
          </p>
          {phase === 'idle' ? (
            <div className="inline">
              <button className="btn" onClick={start}>
                <Mic />
                Gravar
              </button>
              <label className="audioFile btn">
                Escolher áudio
                <input
                  aria-label="Escolher áudio"
                  type="file"
                  accept="audio/*"
                  onChange={(e) => {
                    const f = e.target.files?.[0]
                    if (f) send(f)
                    e.target.value = ''
                  }}
                />
              </label>
            </div>
          ) : phase === 'listen' ? (
            <button className="btn" onClick={stop}>
              <Square size={14} fill="currentColor" />
              Parar e transcrever · {elapsed} s
            </button>
          ) : (
            <p role="status">{phase === 'request' ? 'Aguardando permissão…' : 'Transcrevendo o pedido…'}</p>
          )}
          {error && (
            <p className="danger" role="alert">
              {error}
            </p>
          )}
        </>
      )}
    </div>
  )
}
