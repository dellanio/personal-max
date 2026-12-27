import { lazy, Suspense, useState, useRef, useEffect } from 'react'
import {
  ArrowRight,
  Check,
  ChevronRight,
  Clock3,
  Download,
  FlaskConical,
  ListChecks,
  Search,
  Send,
  Undo2,
  Redo2,
  Timer,
  Trash2,
} from 'lucide-react'
import { Form, Field } from './Forms'
import { Modal, Media, errorMessage } from './common'
import { catalog } from './catalog'
import Editor from './Editor'
import { Library } from './Panels'
import { block, exerciseRow, type Sheet, type Block, type Exercise, type Row } from './model'
import {
  duration,
  difference,
  maxTimeMs,
  readBaseline,
  minGroup,
  obstacleName,
  obstacles,
  type FieldResult,
  type SharedResult,
  type FieldSummary,
} from './fieldModel'
import { pilotDate } from './pilotModel'
import { reference, recipient, recipients, checkTask } from './fieldTask'
import './field.css'

const Player = lazy(() => import('./Student'))
export function FieldCard({
  shared,
  start,
  remove,
}: {
  shared: SharedResult | null
  start: () => void
  remove: () => void
}) {
  return (
    <section className="card pilotCard fieldCard">
      <div className="between">
        <div>
          <h3 className="inline">
            <FlaskConical size={19} />
            Teste de montagem
          </h3>
          <p className="muted">
            Monte uma ficha fictícia de oito exercícios e experimente a primeira série como aluno.
          </p>
        </div>
        <button className="btn" onClick={start}>
          {shared ? 'Repetir teste' : 'Fazer teste'}
          <ArrowRight />
        </button>
      </div>
      {shared && (
        <div className="between fieldShared">
          <div>
            <strong>Resultado compartilhado em {pilotDate(shared.sharedAt)}</strong>
            <p>
              Montagem {duration(shared.assemblyMs)} · Primeira série {duration(shared.firstSetMs)}
              {shared.baselineSeconds !== null &&
                ' · ' + difference(shared.baselineSeconds * 1000 - shared.assemblyMs)}
            </p>
          </div>
          <button className="textBtn danger" onClick={remove}>
            <Trash2 size={15} />
            Apagar resultado
          </button>
        </div>
      )}
    </section>
  )
}
export function FieldStats({ data }: { data: FieldSummary }) {
  const m = data.metrics
  return (
    <section className="card pilotCard fieldCard">
      <div className="between">
        <h3>Teste de montagem</h3>
        <small>
          {data.count} {data.count === 1 ? 'conta' : 'contas'} no período
        </small>
      </div>
      {m ? (
        <>
          <div className="fieldNumbers">
            <div>
              Montagem<strong>{duration(m.assemblyMs)}</strong>
            </div>
            <div>
              Primeira série<strong>{duration(m.firstSetMs)}</strong>
            </div>
            <div>
              Erro de destinatário
              <strong>
                {m.wrongRecipients} de {data.count}
              </strong>
            </div>
          </div>
          <p>
            Tempos medianos em minutos e segundos.{' '}
            {m.comparison
              ? 'Comparação com a ferramenta habitual (' +
                m.comparison.count +
                ' respostas) · ' +
                difference(m.comparison.savedMs) +
                ' na mediana.'
              : 'A comparação exige ao menos ' + minGroup + ' tempos de referência.'}
          </p>
          <div className="fieldTags">
            {obstacles.map((key) => (
              <span key={key}>
                {obstacleName[key]} <b>{m.obstacles[key]}</b>
              </span>
            ))}
          </div>
          <small>
            Consideramos o último resultado compartilhado por conta. A pergunta sobre dificuldades é
            opcional.
          </small>
        </>
      ) : (
        <p className="muted">
          As estatísticas aparecem a partir de {minGroup} contas com resultados compartilhados.
        </p>
      )}
    </section>
  )
}
function Recipe({ draft }: { draft?: Block }) {
  const progress = draft ? checkTask(draft) : null
  return (
    <ol className="fieldRecipe">
      {reference.map((item, i) => {
        const correct = progress && !progress.errors[i]
        return (
          <li
            key={item.exercise}
            className={correct ? 'matched' : ''}
            aria-current={progress?.next === i ? 'step' : undefined}
          >
            <span>{correct ? <Check size={15} aria-label="Correto" /> : i + 1}</span>
            <div>
              <strong>{item.name}</strong>
              <small>
                {item.sets} × {item.reps} · {item.rest} s
              </small>
            </div>
          </li>
        )
      })}
    </ol>
  )
}
type Results = Pick<FieldResult, 'assemblyMs' | 'firstSetMs' | 'wrongRecipient'>
type Props = { previous: boolean; close: () => void; share?: (result: FieldResult) => Promise<void> }
export function FieldTest({ close, previous, share }: Props) {
  const [stage, step] = useState<'intro' | 'draft' | 'student' | 'result'>('intro')
  const [discard, warn] = useState(false)
  const [sheet, setSheet] = useState<Sheet>()
  const [result, finish] = useState<Results>()
  const [shared, mark] = useState(false)
  const [sending, lock] = useState(false)
  const clock = useRef({ started: 0, published: 0, wrong: false })
  const inProgress = stage !== 'intro' && !shared
  useEffect(() => {
    if (!inProgress) return
    const leave = (e: BeforeUnloadEvent) => {
      e.preventDefault()
      e.returnValue = true
    }
    window.addEventListener('beforeunload', leave)
    return () => window.removeEventListener('beforeunload', leave)
  }, [inProgress])
  function exit() {
    if (sending) return
    if (inProgress) warn(true)
    else close()
  }
  function begin() {
    clock.current = { started: performance.now(), published: 0, wrong: false }
    step('draft')
  }
  function publish(b: Block, wrong: boolean) {
    clock.current.published = performance.now()
    clock.current.wrong = wrong
    setSheet({
      student: { name: recipient, photo: '' },
      trainer: { name: 'PersonalMax · Simulação', photo: '' },
      version: 0,
      block: b,
      library: catalog.filter((e) => b.rows.some((r) => r.exercise === e.id)),
      week: 1,
      label: 'Treino A',
    })
    step('student')
  }
  function done() {
    const { started, published, wrong } = clock.current
    finish({
      assemblyMs: Math.max(1, Math.round(published - started)),
      firstSetMs: Math.max(1, Math.round(performance.now() - published)),
      wrongRecipient: wrong,
    })
    step('result')
  }
  return (
    <Modal title="Teste de montagem" close={exit} cls={'fieldWindow field-' + stage}>
      {stage === 'intro' && (
        <div className="fieldIntro scroll">
          <div className="fieldIntroBody">
            <span className="fieldLabel">
              <Timer size={16} />
              Simulação individual
            </span>
            <h2>Quanto tempo leva uma ficha?</h2>
            <p>
              Monte o treino de <strong>{recipient}</strong> na ordem indicada, com as cargas em branco.
              Depois, simule a publicação e registre a primeira série na tela do aluno.
            </p>
            <Recipe />
            <p className="notice">
              Os dados são fictícios. Nenhum link será criado. Se quiser comparar, cronometre a mesma tarefa
              na sua ferramenta habitual antes de começar.
            </p>
            <button className="primary" onClick={begin}>
              Iniciar teste
              <ArrowRight />
            </button>
            <small>
              O tempo corre até o fim, mesmo ao trocar de aba. Compartilhar o resultado é opcional.
            </small>
          </div>
        </div>
      )}
      {stage === 'draft' && <Assembly publish={publish} started={clock.current.started} />}
      {stage === 'student' && sheet && (
        <div className="fieldPlayer">
          <p>
            Toque em <strong>Iniciar treino</strong> e depois em <strong>Concluir série</strong> para
            terminar o teste.
          </p>
          <Suspense fallback={<p>Abrindo ficha…</p>}>
            <Player preview={sheet} onFirstSet={done} />
          </Suspense>
        </div>
      )}
      {stage === 'result' && result && (
        <Result
          result={result}
          shared={shared}
          sending={sending}
          previous={previous}
          close={close}
          share={
            share
              ? async (value) => {
                  lock(true)
                  try {
                    await share(value)
                    mark(true)
                  } finally {
                    lock(false)
                  }
                }
              : undefined
          }
        />
      )}
      {discard && (
        <Modal title="Sair do teste?" close={() => warn(false)}>
          <div className="stack">
            <p>
              Esta tentativa será descartada. Os resultados compartilhados anteriormente continuam salvos.
            </p>
            <div className="actions">
              <button className="btn" onClick={() => warn(false)}>
                Continuar teste
              </button>
              <button className="primary destructive" onClick={close}>
                Descartar
              </button>
            </div>
          </div>
        </Modal>
      )}
    </Modal>
  )
}
function Elapsed({ start }: { start: number }) {
  const [value, render] = useState(0)
  useEffect(() => {
    const id = setInterval(() => render(performance.now() - start), 500)
    return () => clearInterval(id)
  }, [start])
  return (
    <span className="fieldClock">
      <Clock3 size={17} />
      {duration(value)}
    </span>
  )
}
type Popup = 'publish' | 'reference' | { exercise: Exercise } | { row: Row }
function Assembly({ publish, started }: { publish: (b: Block, wrong: boolean) => void; started: number }) {
  const [draft, setDraft] = useState(() => block('Treino A'))
  const [panel, show] = useState(false),
    [popup, open] = useState<Popup>()
  const [wrong, record] = useState(false)
  const back = useRef<Block[]>([]),
    forward = useRef<Block[]>([])
  const body = useRef<HTMLElement>(null)
  const { next, errors, count } = checkTask(draft)
  const close = () => open(undefined)
  function edit(b: Block) {
    back.current = [...back.current.slice(-49), draft]
    forward.current = []
    setDraft(b)
  }
  function travel(redo = false) {
    const prev = redo ? forward : back
    const target = prev.current.pop()
    if (!target) return
    ;(redo ? back : forward).current.push(draft)
    setDraft(target)
  }
  function add(e: Exercise) {
    if (draft.rows.length >= 120) return
    edit({ ...draft, rows: [...draft.rows, exerciseRow(e)] })
    show(false)
    close()
    requestAnimationFrame(() => {
      const el = body.current?.querySelector<HTMLInputElement>('.row:last-child .sets input')
      el?.scrollIntoView({ block: 'nearest' })
      if (innerWidth >= 1080) el?.focus({ preventScroll: true })
    })
  }
  function search() {
    if (innerWidth < 1080) show(true)
    requestAnimationFrame(() =>
      document.querySelector<HTMLInputElement>('.fieldWindow #librarySearch')?.select(),
    )
  }
  const target = reference[next]
  return (
    <div
      className={'appBody fieldAssembly ' + (panel ? 'show-library' : '')}
      onKeyDown={(e) => {
        if (popup) return
        const typing = /INPUT|TEXTAREA|SELECT/.test((e.target as HTMLElement).tagName)
        if (!typing && e.key === '/') {
          e.preventDefault()
          search()
        }
        if (!typing && (e.ctrlKey || e.metaKey) && ['z', 'y'].includes(e.key.toLowerCase())) {
          e.preventDefault()
          travel(e.shiftKey || e.key.toLowerCase() === 'y')
        }
        if (e.key === 'Escape' && panel) {
          e.preventDefault()
          show(false)
        }
      }}
    >
      {panel && <button className="scrim" aria-label="Fechar biblioteca" onClick={() => show(false)} />}
      <aside className="fieldSide side scroll">
        <h3>Ficha de referência</h3>
        <p>Para {recipient} · Sem carga</p>
        <Recipe draft={draft} />
      </aside>
      <main className="middle scroll" ref={body}>
        <div className="editBounds">
          <div className="fieldHead">
            <div className="between">
              <strong>{count} de 8 corretos</strong>
              <Elapsed start={started} />
              <div className="inline">
                <button
                  className="icon"
                  title="Desfazer"
                  aria-label="Desfazer"
                  disabled={!back.current.length}
                  onClick={() => travel()}
                >
                  <Undo2 size={16} />
                </button>
                <button
                  className="icon"
                  title="Refazer"
                  aria-label="Refazer"
                  disabled={!forward.current.length}
                  onClick={() => travel(true)}
                >
                  <Redo2 size={16} />
                </button>
              </div>
            </div>
            <div className="fieldProgress">
              {reference.map((r, i) => (
                <span className={errors[i] ? '' : 'correct'} key={r.exercise} />
              ))}
            </div>
            <div className="between fieldNext">
              <div>
                {target ? (
                  <>
                    <strong>
                      {next + 1}. {target.name}
                    </strong>
                    <p>
                      {target.sets} × {target.reps} · {target.rest} s · Sem carga
                    </p>
                    {draft.rows[next] && <small className="danger">{errors[next]}</small>}
                  </>
                ) : (
                  <strong>{next < 0 ? 'Ficha pronta para ' + recipient : errors[next]}</strong>
                )}
              </div>
              <div className="inline">
                <button className="btn fieldReference" onClick={() => open('reference')}>
                  <ListChecks size={16} />
                  Ver ficha
                </button>
                {next < 0 ? (
                  <button className="primary" onClick={() => open('publish')}>
                    <Send size={16} />
                    Simular publicação
                  </button>
                ) : (
                  <button className="btn" onClick={search}>
                    <Search size={15} />
                    Buscar
                  </button>
                )}
              </div>
            </div>
          </div>
          <Editor
            shared
            b={draft}
            update={edit}
            library={catalog}
            rowDetail={(row) => open({ row })}
            add={search}
            view={(exercise) => open({ exercise })}
          />
        </div>
      </main>
      <Library
        library={catalog}
        custom={[]}
        favorites={[]}
        add={add}
        show={(exercise) => open({ exercise })}
      />
      {popup === 'reference' && (
        <Modal title="Ficha de referência" close={close}>
          <p>Para {recipient} · Sem carga</p>
          <Recipe draft={draft} />
        </Modal>
      )}
      {popup === 'publish' && (
        <ConfirmRecipient close={close} wrong={() => record(true)} publish={() => publish(draft, wrong)} />
      )}
      {popup &&
        typeof popup === 'object' &&
        ('exercise' in popup ? (
          <Modal title={popup.exercise.name} close={close}>
            <div className="stack">
              <Media e={popup.exercise} />
              <button className="primary" onClick={() => add(popup.exercise)}>
                Adicionar à ficha
              </button>
            </div>
          </Modal>
        ) : (
          <Modal title="Detalhes do exercício" close={close}>
            <Form
              close={close}
              save="Aplicar"
              submit={(f) =>
                edit({
                  ...draft,
                  rows: draft.rows.map((r) =>
                    r === popup.row
                      ? { ...r, tempo: String(f.get('tempo')), note: String(f.get('note')) }
                      : r,
                  ),
                })
              }
            >
              <Field label="Cadência" name="tempo" required={false} value={popup.row.tempo} />
              <Field label="Observação" name="note" required={false} value={popup.row.note} />
            </Form>
          </Modal>
        ))}
    </div>
  )
}
function ConfirmRecipient({
  publish,
  close,
  wrong,
}: {
  publish: () => void
  close: () => void
  wrong: () => void
}) {
  const [selected, choose] = useState('')
  return (
    <Modal title="Conferir destinatário" close={close}>
      <Form
        keepOpen
        close={close}
        save="Confirmar simulação"
        submit={() => {
          if (selected !== recipient) {
            wrong()
            throw new Error('Confira o nome completo na ficha de referência e tente novamente.')
          }
          publish()
        }}
      >
        <p>Quem deve receber esta ficha fictícia? Nenhuma mensagem será enviada.</p>
        <label className="formLabel">
          Destinatário
          <select required value={selected} onChange={(e) => choose(e.target.value)}>
            <option value="">Selecione o aluno</option>
            {recipients.map((name) => (
              <option key={name}>{name}</option>
            ))}
          </select>
        </label>
        {selected && (
          <p className="notice">
            Simular publicação do Treino A para <strong>{selected}</strong>?
          </p>
        )}
      </Form>
    </Modal>
  )
}
function Result({
  result,
  previous,
  share,
  sending,
  shared,
  close,
}: Props & { result: Results; shared: boolean; sending: boolean }) {
  const [error, fail] = useState('')
  const [accepted, accept] = useState(false)
  const [baseline, change] = useState('')
  const [obstacle, select] = useState<FieldResult['obstacle']>(null)
  const seconds = readBaseline(baseline)
  const valid = !baseline || !!seconds
  const overtime = Math.max(result.assemblyMs, result.firstSetMs) > maxTimeMs
  const canShare = !!share && !shared && !overtime
  const summary = { ...result, baselineSeconds: seconds, obstacle }
  function download() {
    const csv = [
      'Montagem (ms);Primeira série (ms);Tempo habitual (s);Erro de destinatário;Dificuldade',
      [
        result.assemblyMs,
        result.firstSetMs,
        seconds ?? '',
        result.wrongRecipient ? 'Sim' : 'Não',
        obstacle ? obstacleName[obstacle] : '',
      ].join(';'),
    ].join('\r\n')
    const a = document.createElement('a')
    a.download = 'teste-personalmax.csv'
    a.href = URL.createObjectURL(new Blob(['\uFEFF', csv], { type: 'text/csv;charset=utf-8' }))
    a.click()
    setTimeout(() => URL.revokeObjectURL(a.href), 1000)
  }
  return (
    <div className="fieldIntro scroll">
      <div className="fieldIntroBody fieldResult">
        <span className="fieldLabel">
          <Check size={16} />8 de 8 exercícios
        </span>
        <h2>Resultado do teste</h2>
        <div className="fieldNumbers">
          <div>
            Montagem<strong>{duration(result.assemblyMs)}</strong>
          </div>
          <div>
            Primeira série<strong>{duration(result.firstSetMs)}</strong>
          </div>
        </div>
        <p>
          Tempos em minutos e segundos. A montagem termina na publicação simulada. O segundo tempo vai da
          confirmação até concluir a primeira série.
        </p>
        <strong>
          {result.wrongRecipient
            ? 'Você corrigiu o destinatário antes de publicar.'
            : 'Destinatário correto na primeira tentativa.'}
        </strong>
        <label className="formLabel">
          Tempo na ferramenta habitual (opcional)
          <input
            disabled={shared || sending}
            value={baseline}
            placeholder="mm:ss"
            maxLength={6}
            onChange={(e) => {
              accept(false)
              change(e.target.value)
            }}
          />
        </label>
        {baseline && !valid && (
          <small role="alert" className="danger">
            Use minutos e segundos entre 00:01 e 120:00.
          </small>
        )}
        {seconds !== null && (
          <p className="fieldComparison">
            No PersonalMax, você levou{' '}
            <strong>
              {Math.abs(seconds * 1000 - result.assemblyMs) < 500
                ? 'o mesmo tempo'
                : difference(seconds * 1000 - result.assemblyMs)}
            </strong>{' '}
            para montar a ficha.
          </p>
        )}
        <label className="formLabel">
          Maior dificuldade (opcional)
          <select
            disabled={shared || sending}
            value={obstacle || ''}
            onChange={(e) => {
              accept(false)
              select((e.target.value as FieldResult['obstacle']) || null)
            }}
          >
            <option value="">Prefiro não responder</option>
            {obstacles.map((o) => (
              <option key={o} value={o}>
                {obstacleName[o]}
              </option>
            ))}
          </select>
        </label>
        <div className="between">
          <button className="btn" disabled={!valid} onClick={download}>
            <Download />
            Baixar resultado
          </button>
          <button className="textBtn" disabled={sending} onClick={close}>
            {shared ? 'Concluir' : 'Sair sem enviar'}
            <ChevronRight size={14} />
          </button>
        </div>
        {canShare ? (
          <div className="fieldConsent">
            <form
              className="stack"
              onSubmit={async (e) => {
                e.preventDefault()
                if (!accepted || !valid || sending || !share) return
                fail('')
                try {
                  await share(summary)
                } catch (e) {
                  fail(errorMessage(e))
                }
              }}
            >
              <p>
                {previous ? 'Este envio substitui seu resultado anterior. ' : ''}Os tempos, a indicação de
                erro de destinatário e as respostas opcionais ficam associados à sua conta por até 90 dias.
                O envio não ativa a pesquisa de uso. A administração vê estatísticas agrupadas a partir de{' '}
                {minGroup} contas. Você pode apagar seu resultado em Planos e uso.
              </p>
              <label className="inline">
                <input
                  required
                  type="checkbox"
                  name="consent"
                  checked={accepted}
                  disabled={sending}
                  onChange={(e) => accept(e.target.checked)}
                />
                Aceito compartilhar este resultado com o piloto.
              </label>
              {error && (
                <p role="alert" className="danger">
                  {error}
                </p>
              )}
              <button className="primary" disabled={!valid || sending}>
                {sending ? 'Enviando…' : previous ? 'Substituir resultado' : 'Compartilhar resultado'}
              </button>
            </form>
          </div>
        ) : (
          <p role="status" className="notice">
            {shared
              ? 'Resultado compartilhado. Você pode apagá-lo em Planos e uso.'
              : overtime
                ? 'Uma das etapas ultrapassou duas horas. Você pode baixar o resultado localmente.'
                : 'Na demonstração, o resultado fica apenas nesta janela.'}
          </p>
        )}
      </div>
    </div>
  )
}
