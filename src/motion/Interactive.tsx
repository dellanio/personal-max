import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Box, ChevronLeft, ChevronRight, Images, Pause, Play, RotateCcw } from 'lucide-react'
import type { ExercisePlayer, Sex } from './player/index'
import type { MovementInfo } from './packs'
import type { Exercise } from '../model'
import { motionBase, notices } from './files'
import './motion.css'

type Props = { exercise: Exercise; children: ReactNode }

export function Interactive({ exercise, children }: Props) {
  const [view, setView] = useState<'stills' | 'active' | 'failed'>('stills')
  return (
    <section className="motion" aria-label="Demonstração 3D">
      <div className="motionTitle">
        <span>
          <Box size={15} /> 3D interativo
        </span>
        <small title="Aguardando homologação">{exercise.id} · Em revisão</small>
      </div>
      {view === 'active' ? (
        <Stage exercise={exercise} close={setView} />
      ) : (
        <>
          {children}
          {view === 'failed' && (
            <p role="status">3D indisponível. Confira as duas posições ou tente novamente.</p>
          )}
          <button type="button" className="motionOpen" onClick={() => setView('active')}>
            <Box size={18} /> {view === 'failed' ? 'Tentar novamente' : 'Abrir 3D'}
          </button>
        </>
      )}
      <details className="motionSource">
        <summary>Fonte e licenças · TalkToFit</summary>
        <p>
          Movimento, modelos e visualizador de Mustafa Cihat Aykaş. Equipamentos de gym3d. Adaptação para o
          PersonalMax.
        </p>
        {notices.map((file, i) => (
          <a key={file} href={motionBase + '/' + file} target="_blank" rel="noopener noreferrer">
            {['TalkToFit', 'gym3d', 'Three.js', 'fflate'][i]}
          </a>
        ))}
      </details>
    </section>
  )
}

type StageProps = { exercise: Exercise; close: (next: 'stills' | 'failed') => void }

// Keep the original vertex group IDs when an export has an empty muscle group.
function muscleOptions(info: MovementInfo, viewer: ExercisePlayer) {
  return info.muscles.flatMap(({ name }, i) => (viewer.hasMuscle(i + 1) ? [{ value: i + 1, name }] : []))
}

function Stage({ exercise, close }: StageProps) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const player = useRef<ExercisePlayer | null>(null)
  const slider = useRef<HTMLInputElement>(null)
  const [info, setInfo] = useState<MovementInfo | null>(null)
  const [model, setModel] = useState<Sex>('female')
  const [playing, setPlaying] = useState(false)
  const [loading, setLoading] = useState(true)
  const [muscle, setMuscle] = useState(0)
  const [options, setOptions] = useState<ReturnType<typeof muscleOptions>>([])
  const [mistake, setMistake] = useState('')
  const [speed, setSpeed] = useState(1)

  useEffect(() => {
    const node = canvas.current!
    let mounted = true
    const failed = () => {
      if (mounted) close('failed')
    }
    node.addEventListener('webglcontextlost', failed)
    async function start() {
      // Three.js and the motion bytes stay off the normal trainer and student loading path.
      const { ExercisePlayer } = await import('./player/index')
      if (!mounted) return
      const viewer = new ExercisePlayer(node, {
        data: motionBase,
        accent: 0xfa571e,
        background: 0xf1f4f7,
        onFrame(frame) {
          if (slider.current) slider.current.value = String(frame)
        },
        onMuscle(index) {
          viewer.select(index)
          setMuscle(index)
        },
      })
      player.current = viewer
      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) viewer.pause()
      const { info } = await viewer.library.movement(exercise.id)
      if (!mounted) return
      await viewer.load(
        exercise.id,
        'female',
        info.muscles.map((m) => m.share),
      )
      if (!mounted) return
      setPlaying(viewer.playing)
      setOptions(muscleOptions(info, viewer))
      setInfo(info)
      setLoading(false)
    }
    start().catch(failed)
    return () => {
      mounted = false
      node.removeEventListener('webglcontextlost', failed)
      player.current?.dispose()
      player.current = null
    }
  }, [exercise.id, close])

  function toggle(play: boolean) {
    const viewer = player.current
    if (!viewer) return
    if (play) viewer.play()
    else viewer.pause()
    setPlaying(play)
  }
  function compare(id: string) {
    const viewer = player.current
    if (!viewer || !info) return
    setMistake(id)
    viewer.select(0)
    setMuscle(0)
    viewer.compare(info.mistakes.find((m) => m.id === id) ?? null)
  }
  async function changeModel(next: Sex) {
    const viewer = player.current
    if (!viewer || !info) return
    const frame = viewer.frame
    setLoading(true)
    viewer.pause()
    setModel(next)
    try {
      const ok = await viewer.load(
        exercise.id,
        next,
        info.muscles.map((m) => m.share),
      )
      if (!ok || player.current !== viewer) return
      setOptions(muscleOptions(info, viewer))
      viewer.seek(frame)
      if (mistake) compare(mistake)
      else if (muscle && viewer.hasMuscle(muscle)) viewer.select(muscle)
      else setMuscle(0)
      if (playing) viewer.play()
      setLoading(false)
    } catch {
      if (player.current === viewer) close('failed')
    }
  }
  const alert = info?.mistakes.find((m) => m.id === mistake)
  return (
    <>
      <div className={'motionStage' + (alert ? ' caution' : '')} aria-busy={loading}>
        <canvas ref={canvas} role="img" aria-label={'Modelo 3D de ' + exercise.name} />
        {loading && (
          <span role="status" className="motionLoading">
            Carregando 3D…
          </span>
        )}
        {alert && (
          <strong className="motionAlert" role="status">
            Erro simulado
          </strong>
        )}
        {info && !loading && (
          <div className="motionOrbit">
            <button
              type="button"
              aria-label="Girar à esquerda"
              onClick={() => player.current?.turn(-Math.PI / 6)}
            >
              <ChevronLeft />
            </button>
            <button type="button" aria-label="Vista inicial" onClick={() => player.current?.resetView()}>
              <RotateCcw size={17} />
            </button>
            <button
              type="button"
              aria-label="Girar à direita"
              onClick={() => player.current?.turn(Math.PI / 6)}
            >
              <ChevronRight />
            </button>
          </div>
        )}
      </div>
      {info && (
        <fieldset className="motionControls" disabled={loading}>
          <div className="motionPlayback">
            <button
              type="button"
              aria-label={playing ? 'Pausar' : 'Reproduzir'}
              onClick={() => toggle(!playing)}
            >
              {playing ? <Pause size={17} fill="currentColor" /> : <Play size={17} fill="currentColor" />}
            </button>
            <input
              type="range"
              aria-label="Quadro da animação"
              min={0}
              max={info.frames - 1}
              step={1}
              defaultValue={0}
              ref={slider}
              onInput={(event) => {
                toggle(false)
                player.current?.seek(Number(event.currentTarget.value))
              }}
            />
            <select
              aria-label="Velocidade"
              value={speed}
              onChange={(event) => {
                const value = Number(event.target.value)
                setSpeed(value)
                if (player.current) player.current.speed = value
              }}
            >
              <option value="0.25">0,25×</option>
              <option value="0.5">0,5×</option>
              <option value="1">1×</option>
            </select>
          </div>
          <div className="motionOptions">
            <label>
              Modelo
              <select value={model} onChange={(event) => void changeModel(event.target.value as Sex)}>
                <option value="female">Feminino</option>
                <option value="male">Masculino</option>
              </select>
            </label>
            <label>
              Músculos
              <select
                disabled={!!alert}
                value={muscle}
                onChange={(event) => {
                  const next = Number(event.target.value)
                  setMuscle(next)
                  player.current?.select(next)
                }}
              >
                <option value={0}>Todos</option>
                {options.map(({ value, name }) => (
                  <option key={value} value={value}>
                    {name}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <label>
            Comparar execução
            <select value={mistake} onChange={(event) => compare(event.target.value)}>
              <option value="">Execução correta</option>
              {info.mistakes.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.label}
                </option>
              ))}
            </select>
          </label>
          {alert && (
            <div className="motionWarning">
              <span>Erro a evitar · {alert.label}</span>
              <button type="button" onClick={() => compare('')}>
                Ver execução correta
              </button>
            </div>
          )}
        </fieldset>
      )}
      <button className="motionBack" type="button" onClick={() => close('stills')}>
        <Images size={16} /> Ver posições
      </button>
    </>
  )
}
