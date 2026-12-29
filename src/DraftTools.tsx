import { useEffect, useState, useRef, memo, useCallback, useMemo } from 'react'
import {
  FileSpreadsheet,
  ArrowRight,
  Download,
  LockKeyhole,
  Sparkles,
  RotateCw,
  Undo2,
  MinusCircle,
  Check,
  X,
  ArrowLeft,
  ChevronsUpDown,
} from 'lucide-react'
import { OcrPanel } from './OcrPanel'
import { type Block, type Student, type Exercise, stats } from './model'
import { suggestionCatalog as catalog } from './catalog'
import { Modal, api, errorMessage, Thumb } from './common'
import { compatibleChoice } from './restrictions'
import { goals, levels, type Brief, type Suggestion } from './assist'
import { equipmentFor, mainEquipment, requiredSupports } from './assistEquipment'
import {
  fields,
  headers,
  columns,
  guess,
  issues,
  createExercise,
  makeDrafts,
  materialize,
  type Draft,
  type DraftRow,
  type Mapping,
} from './importPlan'
import Dictation from './Dictation'
import type { Table } from './readWorkbook'

const equipment = equipmentFor(catalog)

type Props = {
  ai: boolean
  blocked: ReadonlySet<string>
  workspace: string
  flush: () => Promise<number>
  student: Student
  week: number
  library: Exercise[]
  close: () => void
  apply: (blocks: Block[], custom: Exercise[]) => void
}
function read(file: File) {
  if (file.size > 5 * 1024 * 1024) throw Error('Escolha um arquivo de até 5 MB.')
  if (/\.pdf$/i.test(file.name)) return import('./readPdf').then((m) => m.readPdf(file))
  return new Promise<Table[]>((resolve, reject) => {
    const worker = new Worker(new URL('./planilha.worker.ts', import.meta.url), { type: 'module' })
    const timer = setTimeout(
      () => finish('A leitura demorou demais. Exporte uma aba por vez como CSV.'),
      12000,
    )
    function finish(error: string, data?: Table[]) {
      clearTimeout(timer)
      worker.terminate()
      if (error || !data) reject(Error(error || 'Não foi possível ler a planilha.'))
      else resolve(data)
    }
    worker.onerror = () => finish('Não foi possível abrir a planilha. Tente exportar como CSV.')
    worker.onmessage = ({ data }) => finish(data.error, data.data)
    worker.postMessage(file)
  })
}

const RowReview = memo(function RowReview({
  r,
  options,
  conflict,
  canCreate,
  onEdit,
}: {
  r: DraftRow
  options: Exercise[]
  conflict?: Exercise
  canCreate: boolean
  onEdit: (id: string, patch: Partial<DraftRow>) => void
}) {
  const update = (patch: Partial<DraftRow>) => onEdit(r.id, patch)
  const [detail, expand] = useState(false)
  const chosen = options.find((e) => e.id === r.exercise),
    hint = options.find((e) => e.id === r.hint)
  const warnings = issues(r)
  const option = conflict ? compatibleChoice(conflict, options) : undefined
  if (conflict) warnings.push('Exercício incompatível. Troque ou ignore esta linha.')
  const show = detail || r.note.length > 1200 || r.tempo.length > 30
  return (
    <div className={'reviewLine' + (r.skip ? ' skipped' : warnings.length ? ' pending' : '')}>
      <div className="draftGrid">
        <div className="matchName">
          {r.source === undefined && chosen && <Thumb e={chosen} />}
          <div>
            {r.line !== undefined && (
              <small>
                Linha {r.line} · {r.source || 'Sem nome'}
              </small>
            )}
            <select
              disabled={r.skip}
              aria-label="Exercício do catálogo"
              value={r.exercise}
              onChange={(e) => update({ exercise: e.target.value })}
            >
              {!r.exercise && <option value="">Escolher exercício</option>}
              {conflict && (
                <option disabled value={conflict.id}>
                  {conflict.name} · incompatível
                </option>
              )}
              {canCreate &&
                r.source &&
                r.source.length <= 90 &&
                !options.some((e) => e.name === r.source) && (
                  <option value={createExercise}>Cadastrar “{r.source}”</option>
                )}
              {options.map((e) => (
                <option key={e.id} value={e.id}>
                  {e.name}
                </option>
              ))}
            </select>
            {r.source === undefined && chosen && (
              <small>
                {chosen.muscle} · {[mainEquipment(chosen), ...requiredSupports(chosen)].join(' + ')}
              </small>
            )}
          </div>
        </div>
        {(['sets', 'reps', 'load', 'rest'] as const).map((k) => (
          <label key={k}>
            <span>{headers[k]}</span>
            <input
              disabled={r.skip}
              inputMode={k === 'reps' ? 'text' : k === 'load' ? 'decimal' : 'numeric'}
              value={r[k]}
              placeholder={k === 'load' ? '—' : ''}
              aria-label={headers[k]}
              onChange={(e) => update({ [k]: e.target.value })}
            />
          </label>
        ))}
        <button
          className="icon skipLine"
          title={r.skip ? 'Restaurar linha' : 'Ignorar linha'}
          aria-label={r.skip ? 'Restaurar linha' : 'Ignorar linha'}
          onClick={() => update({ skip: !r.skip })}
        >
          {r.skip ? <Undo2 /> : <MinusCircle />}
        </button>
      </div>
      {!r.skip && (
        <>
          {conflict &&
            (option ? (
              <button
                className="textBtn matchHint"
                onClick={() => update({ exercise: option.exercise.id, load: '' })}
              >
                Usar {option.exercise.name} · {option.reason}
              </button>
            ) : (
              <p className="notice">Sem alternativa compatível neste grupo. Revise a linha.</p>
            ))}
          {r.ocr && (
            <div className="ocrCheck">
              <b>
                OCR · Página {r.ocr.page} ·{' '}
                {r.ocr.confidence < 85 ? 'Baixa confiança' : 'Revisão necessária'}
              </b>
              <p>
                Compare nome, colunas, decimais, kg e segundos com o original. A leitura pode trocar números
                ou unidades.
              </p>
              <label>
                <input
                  type="checkbox"
                  checked={!!r.checked}
                  onChange={(e) => update({ checked: e.target.checked })}
                />
                Conferi esta linha com o original
              </label>
            </div>
          )}
          {!r.exercise && hint && (
            <button className="textBtn matchHint" onClick={() => update({ exercise: hint.id })}>
              <Check size={14} />
              Usar {hint.name}
            </button>
          )}
          {!!warnings.length && (
            <p className="danger" role="alert">
              {warnings.join(' · ')}
            </p>
          )}
          {(r.tempo || r.note || show) && (
            <button className="reviewCaption" aria-expanded={show} onClick={() => expand(!detail)}>
              <ChevronsUpDown size={14} />
              {[r.tempo && 'Cadência ' + r.tempo, r.note].filter(Boolean).join(' · ') || 'Detalhes'}
            </button>
          )}
          {show && (
            <div className="pair">
              <label className="formLabel">
                Cadência
                <input value={r.tempo} onChange={(e) => update({ tempo: e.target.value })} />
              </label>
              <label className="formLabel">
                Observações
                <textarea value={r.note} onChange={(e) => update({ note: e.target.value })} />
              </label>
            </div>
          )}
        </>
      )}
    </div>
  )
})

function MappingView({
  tables,
  tab,
  header,
  map,
  choose,
  setMap,
}: {
  tables: Table[]
  tab: number
  header: number
  map: Mapping
  choose: (tab: number, header?: number) => void
  setMap: (map: Mapping) => void
}) {
  const { rows, pdf } = tables[tab]
  if (pdf)
    return (
      <>
        <h3>Conferir leitura do PDF</h3>
        <div className="notice">
          <b>
            {rows.length - 1} {rows.length === 2 ? 'exercício reconhecido' : 'exercícios reconhecidos'} em{' '}
            {pdf.pages} {pdf.pages === 1 ? 'página' : 'páginas'}
          </b>
          <p>
            Compare com o original. Dados sem estrutura e observações livres ficam de fora. Campos ausentes
            recebem 3 séries, 12 repetições e 60 s de descanso.
          </p>
          {pdf.empty.length > 0 && (
            <p className="danger">Páginas sem exercícios reconhecidos · {pdf.empty.join(', ')}</p>
          )}
        </div>
        <div className="pdfRows">
          {pdf.origins.map((text, i) => (
            <p key={i}>{text}</p>
          ))}
        </div>
        <details className="pdfOriginal">
          <summary>Ver todo o texto encontrado</summary>
          <div className="pdfRows">
            {pdf.lines.map((text, i) => (
              <p key={i}>{text}</p>
            ))}
          </div>
        </details>
      </>
    )
  const width = Math.max(...rows.map((row) => row.length))
  return (
    <>
      <div className="pair">
        <label className="formLabel">
          Aba
          <select value={tab} onChange={(e) => choose(+e.target.value)}>
            {tables.map(({ name }, i) => (
              <option key={i} value={i}>
                {name}
              </option>
            ))}
          </select>
        </label>
        <label className="formLabel">
          Linha dos títulos
          <select value={header} onChange={(e) => choose(tab, +e.target.value)}>
            <option value={-1}>Sem cabeçalho</option>
            {rows.map((row, i) => (
              <option key={i} value={i}>
                {i + 1} · {row.filter(Boolean).join(' / ').slice(0, 70)}
              </option>
            ))}
          </select>
        </label>
      </div>
      <h3>Confira as colunas</h3>
      <div className="pair mapping">
        {fields.map((k) => (
          <label className="formLabel" key={k}>
            {headers[k]}
            {k === 'exercise' ? ' *' : ''}
            <select value={map[k]} onChange={(e) => setMap({ ...map, [k]: +e.target.value })}>
              <option value={-1}>{k === 'exercise' ? 'Escolher coluna' : 'Ignorar'}</option>
              {Array.from({ length: width }, (_, j) => (
                <option key={j} value={j}>
                  {j + 1} · {rows[header]?.[j] || rows[header + 1]?.[j] || 'Sem título'}
                </option>
              ))}
            </select>
          </label>
        ))}
      </div>
      <p className="notice">
        Cada nome na coluna Treino cria uma ficha. Campos vazios recebem 3 séries, 12 repetições e 60 s de
        descanso. A carga fica em branco.
      </p>
    </>
  )
}

function BriefForm({
  q,
  update,
  onBusy,
  recording,
  blocked,
}: {
  blocked: ReadonlySet<string>
  q: Brief
  update: (next: Partial<Brief>) => void
  onBusy: (busy: boolean) => void
  recording: boolean
}) {
  return (
    <>
      <label className="formLabel">
        Qual é o foco do treino?
        <textarea
          rows={2}
          maxLength={400}
          placeholder="Ex. Costas e bíceps, com ênfase em remadas"
          value={q.prompt}
          disabled={recording}
          onChange={(e) => update({ prompt: e.target.value })}
        />
      </label>
      <Dictation
        onBusy={onBusy}
        setText={(text) =>
          update({ prompt: [q.prompt.trim(), text].filter(Boolean).join(' ').slice(0, 400) })
        }
      />
      <div className="quickFocus">
        {['Corpo inteiro', 'Pernas e glúteos', 'Costas e bíceps', 'Peito e tríceps'].map((t) => (
          <button
            disabled={recording}
            key={t}
            className={q.prompt === t ? 'checked' : ''}
            onClick={() => update({ prompt: t })}
          >
            {t}
          </button>
        ))}
      </div>
      <div className="briefGrid">
        <label className="formLabel">
          Objetivo
          <select value={q.goal} onChange={(e) => update({ goal: e.target.value as Brief['goal'] })}>
            {goals.map((g) => (
              <option key={g}>{g}</option>
            ))}
          </select>
        </label>
        <label className="formLabel">
          Nível
          <select value={q.level} onChange={(e) => update({ level: e.target.value as Brief['level'] })}>
            {levels.map((l) => (
              <option key={l}>{l}</option>
            ))}
          </select>
        </label>
        <label className="formLabel">
          Duração desejada
          <select value={q.minutes} onChange={(e) => update({ minutes: +e.target.value })}>
            {[15, 20, 25, 30, 35, 40, 45, 50, 60, 75, 90].map((n) => (
              <option key={n} value={n}>
                {n} min
              </option>
            ))}
          </select>
        </label>
      </div>
      <div className="formLabel">
        Equipamentos disponíveis
        <div className="equipmentList">
          {equipment.map((t) => {
            const checked = q.available.includes(t)
            return (
              <button
                aria-pressed={checked}
                key={t}
                onClick={() =>
                  update({ available: checked ? q.available.filter((v) => v !== t) : [...q.available, t] })
                }
              >
                {checked && <Check size={14} />}
                {t}
              </button>
            )
          })}
        </div>
      </div>
      <label className="formLabel">
        Exercícios a evitar
        <select value="" onChange={(e) => update({ exclude: [...q.exclude, e.target.value] })}>
          <option value="" disabled>
            Selecione para excluir das sugestões
          </option>
          {catalog
            .filter((e) => !blocked.has(e.id) && !q.exclude.includes(e.id))
            .sort((a, b) => a.name.localeCompare(b.name))
            .map((e) => (
              <option value={e.id} key={e.id}>
                {e.name}
              </option>
            ))}
        </select>
      </label>
      {!!q.exclude.length && (
        <div className="quickFocus">
          {q.exclude.map((x) => (
            <button key={x} onClick={() => update({ exclude: q.exclude.filter((v) => v !== x) })}>
              {catalog.find((e) => e.id === x)?.name}
              <X size={13} />
            </button>
          ))}
        </div>
      )}
      <div className="notice privacy">
        <LockKeyhole size={17} />
        <p>
          A IA usa o texto para buscar exercícios no catálogo local. Defina restrições nos filtros acima e
          omita dados de saúde. Revise o volume e as cargas antes de publicar.
        </p>
      </div>
    </>
  )
}

export default function DraftTools({
  ai,
  student,
  week,
  library,
  close,
  apply,
  blocked,
  workspace,
  flush,
}: Props) {
  const [q, setQ] = useState<Brief>(() => ({
    prompt: '',
    level: levels.find((x) => x === student.level) || 'Iniciante',
    goal: goals.find((x) => x === student.goal) || 'Hipertrofia',
    available: [...equipment],
    exclude: [],
    minutes: 40,
    variation: 0,
  }))
  const [recording, setRecording] = useState(false)
  const [suggestion, setSuggestion] = useState<Suggestion>()
  const [pdf, setPdf] = useState<File>()
  const [file, setFile] = useState(''),
    [tables, setTables] = useState<Table[]>([]),
    [tab, setTab] = useState(0),
    [header, setHeader] = useState(0),
    [map, setMap] = useState<Mapping>(() => columns([]))
  const [drafts, setDrafts] = useState<Draft[]>([]),
    [error, fail] = useState(''),
    [busy, wait] = useState(false)
  const ref = useRef<HTMLDivElement>(null)
  const previewButton = useRef<HTMLButtonElement>(null)
  const review = drafts.length > 0
  useEffect(() => {
    const info = tables[tab]?.pdf
    if (!review && info?.scans.length && info.empty.every((n) => info.scans.some((s) => s.page === n))) {
      if (tables[tab].rows.length > 1) previewButton.current?.focus()
      else ref.current?.querySelector<HTMLButtonElement>('.reviewFooter button')?.focus()
    }
  }, [tables, tab, review])
  const rows = drafts.flatMap((d) => d.rows.filter((r) => !r.skip)),
    problems = rows.filter(
      (r) => issues(r).length || blocked.has(r.exercise) || (blocked.size && r.exercise === createExercise),
    ).length
  const files = drafts.filter((d) => d.rows.some((r) => !r.skip)).length
  const list = useMemo(
    () =>
      (ai ? catalog.filter((e) => suggestion?.alternatives.includes(e.id)) : library)
        .filter((e) => !blocked.has(e.id))
        .sort((a, b) => a.name.localeCompare(b.name, 'pt-BR')),
    [ai, library, suggestion, blocked],
  )
  const editRow = useCallback((id: string, patch: Partial<DraftRow>) => {
    fail('')
    setDrafts((all) =>
      all.map((d) =>
        d.rows.some((r) => r.id === id)
          ? {
              ...d,
              rows: d.rows.map((r) =>
                r.id === id
                  ? { ...r, ...patch, ...(r.ocr && patch.checked === undefined ? { checked: false } : {}) }
                  : r,
              ),
            }
          : d,
      ),
    )
  }, [])
  useEffect(() => {
    ref.current?.closest('dialog')?.scrollTo(0, 0)
  }, [review, tables, suggestion])
  function choose(data: Table[], i: number, line = guess(data[i])) {
    setTab(i)
    setHeader(line)
    setMap(columns(data[i].rows[line] || []))
    fail('')
  }
  async function upload(f?: File) {
    if (!f || busy) return
    wait(true)
    fail('')
    try {
      const result = await read(f)
      setTables(result)
      setFile(f.name)
      setPdf(result[0]?.pdf ? f : undefined)
      choose(result, 0)
    } catch (e) {
      fail(errorMessage(e))
    } finally {
      wait(false)
    }
  }
  async function generate(variation: number) {
    fail('')
    wait(true)
    try {
      await flush()
      const result = await api<Suggestion>('assist', {
        ...q,
        variation,
        student: student.id,
        workspaceId: workspace,
      })
      setQ({ ...q, variation })
      setSuggestion(result)
      setDrafts([result.block])
    } catch (e) {
      fail(errorMessage(e))
    } finally {
      wait(false)
    }
  }
  function preview() {
    try {
      const selected = Object.values(map).filter((n) => n >= 0)
      if (map.exercise < 0) throw Error('Selecione a coluna Exercício.')
      if (new Set(selected).size !== selected.length)
        throw Error('Escolha uma coluna diferente para cada campo.')
      setDrafts(makeDrafts(tables[tab], header, map, library))
      fail('')
    } catch (e) {
      fail(errorMessage(e))
    }
  }
  function save() {
    try {
      const { blocks, custom } = materialize(drafts)
      apply(blocks, custom)
    } catch (e) {
      fail(errorMessage(e))
    }
  }

  return (
    <Modal
      title={
        review
          ? 'Revisar ' + (ai ? 'sugestão' : 'importação')
          : ai
            ? 'Montar com IA'
            : 'Importar planilha ou PDF'
      }
      cls={'toolsDialog ' + (review ? 'isReview' : '')}
      close={close}
    >
      <div ref={ref} className="stack">
        <div className="toolContext">
          <span>{ai ? <Sparkles /> : <FileSpreadsheet />}</span>
          <div>
            <b>{student.name}</b>
            <small>
              Semana {week} {file ? ' · ' + file : ''}
            </small>
          </div>
        </div>
        {!!blocked.size && (
          <p className="notice">
            As exclusões deste aluno também valem para pedidos por voz. Confira as alternativas e as cargas.
            {!ai && ' Vincule cada linha a um exercício compatível da biblioteca.'}
          </p>
        )}
        {review ? (
          <>
            <div className="reviewBrief">
              <b>
                {files} {files === 1 ? 'treino' : 'treinos'} · {rows.length}{' '}
                {rows.length === 1 ? 'exercício' : 'exercícios'}
              </b>
              <p>{ai ? suggestion?.summary : 'Confira os dados e os exercícios identificados.'}</p>
              {ai && (
                <small>O tempo é estimado. Ajuste as séries, as repetições e a carga para o aluno.</small>
              )}
            </div>
            {drafts.map((d, i) => {
              const edit = (patch: Partial<Draft>) => {
                fail('')
                setDrafts(drafts.map((g, j) => (i === j ? { ...d, ...patch } : g)))
              }
              return (
                <section className="reviewCard" key={d.id}>
                  <div className="between">
                    <input
                      aria-label="Nome do treino"
                      value={d.title}
                      maxLength={90}
                      onChange={(e) => edit({ title: e.target.value })}
                    />
                    <small>
                      ~{stats({ ...d, rows: d.rows.filter((r) => !r.skip && !issues(r).length) }).minutes}{' '}
                      min
                    </small>
                  </div>
                  <div className="draftGrid caption">
                    <span>Exercício</span>
                    <span>Séries</span>
                    <span>Reps</span>
                    <span>Kg</span>
                    <span>Desc. (s)</span>
                  </div>
                  {d.rows.map((r) => (
                    <RowReview
                      key={r.id}
                      r={r}
                      options={list}
                      canCreate={!blocked.size}
                      conflict={
                        blocked.has(r.exercise) ? library.find((e) => e.id === r.exercise) : undefined
                      }
                      onEdit={editRow}
                    />
                  ))}
                </section>
              )
            })}
            <small>
              Novas fichas serão adicionadas à semana {week}. As anteriores e os links publicados serão
              preservados.
            </small>
          </>
        ) : ai ? (
          <BriefForm
            blocked={blocked}
            q={q}
            onBusy={setRecording}
            recording={recording}
            update={(patch) => setQ((old) => ({ ...old, ...patch }))}
          />
        ) : tables.length ? (
          <>
            {pdf && tables[tab].pdf && (
              <OcrPanel
                key={tables[tab].pdf.scans.length}
                file={pdf}
                pdf={tables[tab].pdf}
                wait={wait}
                resolve={(result) => {
                  setTables(result)
                  choose(result, 0)
                }}
              />
            )}
            <MappingView
              tables={tables}
              tab={tab}
              header={header}
              map={map}
              choose={(i, line) => choose(tables, i, line)}
              setMap={setMap}
            />
          </>
        ) : (
          <>
            <label
              className="fileDrop"
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault()
                upload(e.dataTransfer.files[0])
              }}
            >
              <FileSpreadsheet size={36} />
              <h3>Arraste sua ficha para cá</h3>
              <p>Excel, CSV, TSV ou PDF com texto ou imagem · Até 5 MB</p>
              <span className="btn">Escolher arquivo</span>
              <input
                aria-label="Escolher arquivo"
                type="file"
                disabled={busy}
                accept=".xlsx,.xls,.csv,.tsv,.pdf"
                onChange={(e) => {
                  upload(e.target.files?.[0])
                  e.target.value = ''
                }}
              />
            </label>
            <a href="/modelo-treinos.xlsx" download className="modelDownload">
              <Download />
              <div>
                <b>Baixar modelo de planilha</b>
                <small>Excel com dois treinos de exemplo</small>
              </div>
            </a>
            <div className="notice privacy">
              <LockKeyhole size={17} />
              <p>
                O arquivo é lido no seu navegador. Somente os exercícios e campos confirmados entram na
                ficha. Use até 500 linhas por aba ou 20 páginas de PDF.
              </p>
            </div>
          </>
        )}
        {(error || (busy && !pdf)) && (
          <p className={'notice ' + (error ? 'danger' : '')} role="status">
            {error || (ai ? 'A IA está selecionando exercícios…' : 'Lendo arquivo…')}
          </p>
        )}
        {(review || ai || !!tables.length) && (
          <div className="reviewFooter">
            {!!problems && (
              <p className="danger">
                {problems} {problems === 1 ? 'linha para corrigir' : 'linhas para corrigir'}
              </p>
            )}
            <div className="actions">
              <button
                className="btn"
                disabled={busy}
                onClick={() => {
                  fail('')
                  if (review) setDrafts([])
                  else if (ai) close()
                  else {
                    setTables([])
                    setPdf(undefined)
                    setFile('')
                  }
                }}
              >
                {review && <ArrowLeft />}
                {review ? 'Voltar' : ai ? 'Cancelar' : 'Trocar arquivo'}
              </button>
              {ai && review && (
                <button className="btn" disabled={busy} onClick={() => generate(q.variation + 1)}>
                  <RotateCw />
                  Outra sugestão
                </button>
              )}
              {review ? (
                <button className="primary" disabled={busy || !!problems || !rows.length} onClick={save}>
                  <Check />
                  Adicionar à semana
                </button>
              ) : ai ? (
                <button
                  className="primary"
                  disabled={busy || recording || q.prompt.trim().length < 2 || !q.available.length}
                  onClick={() => generate(0)}
                >
                  <Sparkles />
                  Gerar rascunho
                </button>
              ) : (
                <button
                  className="primary"
                  disabled={busy || !!(tables[tab]?.pdf && tables[tab].rows.length < 2)}
                  ref={previewButton}
                  onClick={preview}
                >
                  Revisar treinos
                  <ArrowRight />
                </button>
              )}
            </div>
          </div>
        )}
      </div>
    </Modal>
  )
}
