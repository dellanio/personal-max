import { DeliveryLink } from './Domains'
import { summaryFor, techniqueIssue, describeStep } from './techniques'
import { CyclePlanner, CycleStampLabel } from './CyclePlanner'
import { fitsWorkspace } from './periodization'
import { TechniqueGuide, Alternatives } from './TechniqueGuide'
import { useState, useMemo, useEffect, useRef, lazy, Suspense } from 'react'
import {
  Dumbbell,
  FileSpreadsheet,
  Sparkles,
  ClipboardList,
  Users,
  LayoutTemplate,
  ChevronDown,
  CalendarDays,
  Plus,
  Eye,
  Send,
  Check,
  Copy,
  UserRound,
  UserPlus,
  LogIn,
  LogOut,
  Link2,
  Undo2,
  Trash2,
  Star,
  BookOpen,
  Pencil,
  ExternalLink,
  MessageCircle,
  ChevronRight,
  HelpCircle,
  Link2Off,
  Bell,
  BriefcaseBusiness,
  ShieldCheck,
  ChartNoAxesCombined,
  ListChecks,
  LockKeyhole,
  Palette,
} from 'lucide-react'
import {
  Avatar,
  api,
  Brand,
  errorMessage,
  Media,
  Menu,
  Modal,
  SearchBox,
  clean,
  Prescribed,
} from './common'
import {
  week,
  block,
  cloneBlock,
  label,
  exerciseRow,
  rowExercises,
  snapshot,
  stats,
  validRow,
  formatDate,
  type Block,
  type Week,
  type Exercise,
  type Home,
  type Student,
  type Row,
} from './model'
import { archived, catalog } from './catalog'
import { Library, Students, statusOf } from './Panels'
import { useWorkspace } from './useWorkspace'
import { FirstSteps } from './FirstSteps'
import { Pilot } from './Pilot'
import './pilot.css'
import { Restrictions, RestrictionReview } from './RestrictionDialog'
import { conflicts } from './restrictions'
import { PortalAccess } from './PortalAccess'
import { Privacy } from './Privacy'
import { Account } from './Account'
import { Profile, StudentForm, ExerciseForm, Form, Field, val } from './Forms'
import { pdf } from './pdf'
import Editor from './Editor'
import './trainer.css'
import './tools.css'
import Assessments from './Assessments'
import DraftTools from './DraftTools'
import { followUps, collectBills, type Section } from './management'
import type { Workspace } from './model'
import { Management } from './Management'
const Player = lazy(() => import('./Student'))
const shortcuts = [
  ['Buscar exercício', '/'],
  ['Buscar aluno', 'Ctrl + K'],
  ['Próximo campo', 'Tab'],
  ['Adicionar exercício', 'Enter'],
  ['Duplicar exercício no campo ativo', 'Alt + D'],
  ['Mover exercício', 'Alt + ↑ / ↓'],
  ['Duplicar treino', 'Alt + T'],
  ['Duplicar semana', 'Alt + S'],
  ['Aplicar modelo', 'Alt + M'],
  ['Desfazer / Refazer', 'Ctrl + Z / Ctrl + Y'],
  ['Atalhos de teclado', '?'],
]
export default function Trainer({ initial }: { initial: Home }) {
  const {
    data,
    home,
    change,
    commit,
    status,
    error,
    flush,
    refresh,
    refreshCurrent,
    travel: restore,
    canUndo,
    canRedo,
    resetHistory,
  } = useWorkspace(initial)
  const { trainer, students, custom, templates, favorites } = data
  const [sid, studentId] = useState(sessionStorage.getItem('student') || '')
  const [wi, setW] = useState(Number(sessionStorage.getItem('week')) || 0),
    [bi, setB] = useState(Number(sessionStorage.getItem('block')) || 0)
  const [modal, setModal] = useState(''),
    [panel, setPanel] = useState(''),
    [notice, setNotice] = useState(''),
    [alert, setAlert] = useState(''),
    [busy, setBusy] = useState(false)
  const [ex, showEx] = useState<Exercise>(),
    [row, showRow] = useState<Row>(),
    [filter, setFilter] = useState(''),
    [model, pick] = useState<Block>()
  const [copied, copy] = useState(false),
    [url, setUrl] = useState(''),
    [canonical, setCanonical] = useState('')
  const timer = useRef<number>(0),
    main = useRef<HTMLElement>(null)
  const student = students.find((s) => s.id === sid) || students[0],
    weeks = student?.weeks,
    w = weeks?.[wi] || weeks?.[0],
    b = w?.blocks[bi] || w?.blocks[0]
  const weekIndex = weeks?.indexOf(w),
    index = w?.blocks.indexOf(b)
  useEffect(() => {
    if (student && w && b) {
      sessionStorage.setItem('student', student.id)
      sessionStorage.setItem('week', String(weekIndex))
      sessionStorage.setItem('block', String(index))
    }
  }, [student?.id, weekIndex, index])
  const blocked = useMemo(
    () => new Set(home.incompatible?.find((item) => item.student === student?.id)?.ids),
    [home.incompatible, student?.id],
  )
  const all = useMemo(() => [...custom, ...catalog], [custom])
  const available = useMemo(() => all.filter((e) => !blocked.has(e.id)), [all, blocked])
  const library = useMemo(() => [...all, ...archived], [all])
  const pending = !!b && !!conflicts(b, blocked).length
  const partials = home.interruptions?.filter((l) => l.student === student?.id && l.partial) ?? []
  const sheet = student ? snapshot(data, student.id, b.id, library, 0) : undefined
  const link = home.links.find((l) => l.student === student?.id && l.block === b?.id)
  const records = home.logs
    .filter((l) => l.student === student?.id)
    .sort((a, b) => b.date.localeCompare(a.date))
  const events = home.events.filter((l) => l.student === student?.id)
  const [section, setSection] = useState<Section | 'pilot' | null>(null)
  const [guide, setGuide] = useState(!!initial.guide)
  const guiding = !!home.email && guide && !home.events.length
  async function guideVisibility(hidden: boolean) {
    try {
      await api('pilot/' + home.workspaceId + '/guide', { hidden }, 'PUT')
      setGuide(!hidden)
      if (!hidden) {
        manage(null)
        requestAnimationFrame(() => main.current?.scrollTo(0, 0))
      } else toast('Reabra o guia em Minha conta → Primeiros passos.')
    } catch (e) {
      toast(errorMessage(e))
    }
  }
  const [committing, lock] = useState(false),
    [commitError, fail] = useState('')
  const alerts = useMemo(
    () => followUps(data, home).filter((a) => !a.deferred && (a.absent || a.expiring)),
    [data, home],
  )
  const overdue = useMemo(() => collectBills(data).some((b) => b.status === 'Em atraso'), [data])
  function manage(page: Section | 'pilot' | null) {
    if (committing) return
    setPanel('')
    setNotice('')
    setSection(page)
    fail('')
    if (page) refresh().catch((e) => fail(errorMessage(e)))
  }
  async function saveOperation(next: Workspace, message: string) {
    lock(true)
    fail('')
    try {
      await commit(next)
      toast(message)
    } catch (e) {
      fail(errorMessage(e))
      throw e
    } finally {
      lock(false)
    }
  }

  function toast(message: string) {
    clearTimeout(timer.current)
    setNotice(message)
    timer.current = window.setTimeout(() => setNotice(''), 2650)
  }
  function open(name: string) {
    setFilter('')
    setAlert('')
    setModal(name)
    if (name === 'history') refresh().catch((e) => setAlert(errorMessage(e)))
  }
  function close() {
    open('')
  }
  function select(s: Student) {
    setSection(null)
    studentId(s.id)
    sessionStorage.setItem('student', s.id)
    setW(0)
    setB(0)
    setPanel('')
    close()
    main.current?.scrollTo(0, 0)
  }
  function update(s: Student, key = '') {
    change({ ...data, students: students.map((item) => (item.id === s.id ? s : item)) }, key)
  }
  function changeWeek(next: Week, key = '') {
    update({ ...student, weeks: weeks.map((item) => (item.id === next.id ? next : item)) }, key)
  }
  function changeBlock(next: Block, key = '') {
    changeWeek({ ...w, blocks: w.blocks.map((item) => (item.id === next.id ? next : item)) }, key)
  }
  function travel(redo = false) {
    const selection = restore(redo)
    if (selection && selection.student === student?.id) {
      const [nextWeek, nextBlock] = redo ? selection.after : selection.before
      setW(nextWeek)
      setB(nextBlock)
    }
  }
  function addWeek(duplicate: boolean) {
    update({ ...student, weeks: [...weeks, week(duplicate ? w.blocks.map(cloneBlock) : undefined)] })
    setW(weeks.length)
    setB(0)
    toast(duplicate ? 'Semana duplicada' : 'Semana criada')
  }
  function addBlock(block: Block) {
    changeWeek({ ...w, blocks: [...w.blocks, block] })
    setB(w.blocks.length)
    main.current?.scrollTo(0, 0)
  }
  function show(e: Exercise) {
    showEx(e)
    open('exercise')
  }
  function add(e: Exercise) {
    if (e.suspended || blocked.has(e.id)) return
    if (!student) {
      open('newStudent')
      return
    }
    if (b.rows.length >= 120) {
      toast('Divida a ficha em mais treinos.')
      return
    }
    const next = { ...b, rows: [...b.rows, exerciseRow(e)] }
    const issue = techniqueIssue(next)
    if (issue) {
      toast(issue)
      return
    }
    changeBlock(next)
    toast(e.name + ' adicionado')
    setPanel('')
    close()
    requestAnimationFrame(() => {
      const field = main.current?.querySelector<HTMLInputElement>('.row:last-child .sets input')
      field?.scrollIntoView({ block: 'nearest' })
      if (innerWidth >= 1080) field?.focus({ preventScroll: true })
    })
  }
  function focus(kind: string) {
    if (section) {
      manage(null)
      requestAnimationFrame(() => {
        const elem = document.getElementById(kind + 'Search')
        if (!elem?.offsetWidth) setPanel(kind)
        requestAnimationFrame(() => elem?.focus())
      })
      return
    }
    const input = document.getElementById(kind + 'Search')
    const selectField = () => {
      input?.focus()
      ;(input as HTMLInputElement)?.select()
    }
    if (input?.offsetWidth) selectField()
    else {
      setPanel(kind)
      requestAnimationFrame(selectField)
    }
  }
  function duplicate() {
    addBlock(cloneBlock(b))
    toast('Treino duplicado')
  }
  function download() {
    if (pending) return toast('Revise as incompatibilidades antes de baixar a ficha.')
    if (sheet && b.rows.length) pdf(sheet).catch(() => toast('Falha ao gerar PDF. Verifique a conexão.'))
  }
  function confirmPublish() {
    if (pending) return toast('Revise as incompatibilidades antes de publicar.')
    if (!b.rows.length) {
      toast('Adicione um exercício antes de publicar.')
      return
    }
    if (!b.rows.every(validRow)) {
      toast('Confira as séries, repetições, carga e descanso de até 3.600 s.')
      return
    }
    open('publish')
  }
  async function action(command: string) {
    if (busy) return
    setBusy(true)
    setAlert('')
    try {
      const revision = await flush()
      const r = await api('publication/' + command, {
        student: student.id,
        block: b.id,
        revision,
        workspaceId: home.workspaceId,
        previous: link?.version ?? 0,
      })
      resetHistory()
      await refresh()
      if (command === 'publish') shared(r.token, r.slug)
      else {
        close()
        toast(r.token ? 'Versão anterior restaurada.' : 'Link desativado.')
      }
    } catch (e) {
      setAlert(errorMessage(e))
      await refresh().catch(() => {})
    } finally {
      setBusy(false)
    }
  }
  function shared(key: string, slug?: string) {
    const official = location.origin + '/t/' + (slug ? slug + '/' : '') + key
    setUrl(official)
    setCanonical(official)
    copy(false)
    open('share')
  }
  async function copyLink() {
    try {
      await navigator.clipboard.writeText(url)
      copy(true)
    } catch {
      ;(document.getElementById('shareUrl') as HTMLInputElement)?.select()
      setAlert('Copie o endereço selecionado.')
    }
  }
  useEffect(() => {
    const handle = (e: KeyboardEvent) => {
      if (modal || section || document.querySelector('dialog[open]')) return
      const k = e.key.toLowerCase(),
        typing = /INPUT|TEXTAREA|SELECT/.test((e.target as HTMLElement).tagName),
        ctrl = e.metaKey || e.ctrlKey
      if (k === 'Escape') setPanel('')
      if (ctrl && k === 'k') {
        e.preventDefault()
        focus('student')
      }
      if (!typing && k === '/') {
        e.preventDefault()
        focus('library')
      }
      if (!typing && k === '?') open('help')
      if (!typing && ctrl && ['z', 'y'].includes(k)) {
        e.preventDefault()
        travel(k === 'y' || e.shiftKey)
      }
      if (student && e.altKey && ['t', 's', 'm'].includes(k)) {
        e.preventDefault()
        if (k === 't') duplicate()
        if (k === 's') addWeek(true)
        if (k === 'm') open('models')
      }
    }
    addEventListener('keydown', handle)
    return () => removeEventListener('keydown', handle)
  })
  const messages = (
    <>
      {alert && (
        <div role="alert" className="notice danger">
          {alert}
        </div>
      )}
    </>
  )
  const closeModal = () => {
    if (!busy) close()
  }
  const person = (
    <div className="inline">
      <Avatar person={student || trainer} />
      <div className="twoLines">
        <strong>{student?.name}</strong>
        <small>
          {label(index)} · {b?.title}
        </small>
      </div>
    </div>
  )
  return (
    <div className="trainer">
      <header className="top" inert={committing}>
        <Brand />
        <nav className="nav">
          <button
            className={section ? '' : 'active'}
            onClick={() => {
              manage(null)
              main.current?.scrollTo(0, 0)
            }}
          >
            <Dumbbell />
            Treinos
          </button>
          <button onClick={() => open('directory')}>
            <Users />
            Alunos
          </button>
          <button
            onClick={() => {
              manage(null)
              open('models')
            }}
          >
            <LayoutTemplate />
            Modelos
          </button>
          <button className="tablet" onClick={() => focus('library')}>
            <BookOpen />
            Biblioteca
          </button>
          <button className={section ? 'active' : ''} onClick={() => manage('acompanhamento')}>
            <BriefcaseBusiness />
            Gestão
          </button>
        </nav>
        <div className="account">
          <button
            onClick={() => open('help')}
            className="icon help"
            title="Ajuda e atalhos"
            aria-label="Ajuda e atalhos"
          >
            <HelpCircle size={20} />
          </button>
          <button
            onClick={() => manage(!alerts.length && overdue ? 'financeiro' : 'acompanhamento')}
            className="icon bell"
            title="Alertas de acompanhamento"
            aria-label="Alertas de acompanhamento"
          >
            <Bell size={20} />
            {(!!alerts.length || overdue) && <i />}
          </button>
          <span className="divider" />
          <Menu
            title="Minha conta"
            cls="profile"
            items={[
              {
                label: 'Primeiros passos',
                icon: <ListChecks />,
                action: () => (!home.email || home.events.length ? open('guide') : guideVisibility(false)),
              },
              { label: 'Planos e uso', icon: <ChartNoAxesCombined />, action: () => manage('pilot') },
              { label: 'Meu perfil', icon: <UserRound />, action: () => open('profile') },
              { label: 'Minha marca', icon: <Palette />, action: () => manage('marca') },
              { label: 'Equipe e estúdios', icon: <Users />, action: () => manage('equipe') },
              ...(home.email
                ? [
                    { label: 'Privacidade e dados', icon: <LockKeyhole />, action: () => open('privacy') },
                    { label: 'Segurança', icon: <ShieldCheck />, action: () => open('security') },
                  ]
                : []),
              ...(!home.email
                ? [
                    { label: 'Privacidade e dados', icon: <LockKeyhole />, action: () => open('privacy') },
                    { label: 'Criar conta gratuita', icon: <UserPlus />, action: () => open('register') },
                    { label: 'Entrar', icon: <LogIn />, action: () => open('login') },
                  ]
                : []),
              { label: 'Ajuda e atalhos', icon: <HelpCircle />, action: () => open('help') },
              ...(home.email
                ? [
                    {
                      label: 'Sair',
                      icon: <LogOut />,
                      line: true,
                      action: async () => {
                        try {
                          await flush()
                          await api('logout', {})
                          sessionStorage.clear()
                          location.reload()
                        } catch (e) {
                          toast(errorMessage(e))
                        }
                      },
                    },
                  ]
                : []),
            ]}
          >
            <Avatar person={trainer} size={36} />
            <span className="twoLines">
              <strong>{trainer.name}</strong>
              {!home.email && <small>Demonstração</small>}
            </span>
            <ChevronDown size={15} />
          </Menu>
        </div>
      </header>
      {section === 'pilot' ? (
        <Pilot home={home} flush={flush} open={open} back={() => manage(null)} />
      ) : section ? (
        <Management
          key={section}
          data={data}
          home={home}
          save={saveOperation}
          section={section}
          initialStudent={student?.id}
          switchTo={manage}
          open={open}
          flush={flush}
          refresh={refresh}
          choose={select}
          create={() => open('newStudent')}
          busy={committing}
          saveError={commitError || error}
        />
      ) : (
        <div className={'appBody ' + (panel ? 'show-' + panel : '')}>
          {panel && <button className="scrim" aria-label="Fechar painel" onClick={() => setPanel('')} />}
          <Students
            students={students}
            active={student}
            logs={home.logs}
            choose={select}
            create={() => open('newStudent')}
            help={() => open('help')}
          />
          <main className="middle scroll" ref={main}>
            <div className="editBounds">
              {error && (
                <div className="notice danger between">
                  {error}
                  <button onClick={() => flush().catch(() => {})}>Tentar novamente</button>
                </div>
              )}
              {guiding && (
                <FirstSteps
                  name={student?.name}
                  block={b}
                  open={open}
                  dismiss={() => guideVisibility(true)}
                  search={() => focus('library')}
                  publish={confirmPublish}
                />
              )}
              {student && b ? (
                <>
                  <div className="studentHeader between">
                    <button
                      className="chosenStudent inline"
                      onClick={() => open('editStudent')}
                      title="Editar aluno"
                    >
                      <Avatar person={student} size={50} />
                      <span>
                        <h1>
                          {student.name}
                          <Pencil size={14} />
                        </h1>
                        <small>
                          {student.goal}
                          <i>•</i>
                          {student.level}
                        </small>
                      </span>
                    </button>
                    <div className="inline publishActions">
                      <button
                        className="btn"
                        disabled={!b.rows.length || pending}
                        onClick={() =>
                          b.rows.every(validRow)
                            ? open('preview')
                            : toast('Complete os campos antes de visualizar.')
                        }
                      >
                        <Eye />
                        Visualizar
                      </button>
                      <button className="primary" disabled={pending} onClick={confirmPublish}>
                        <Send size={16} />
                        Publicar treino
                      </button>
                    </div>
                  </div>
                  <div className="workTools">
                    <button onClick={() => open('assessments')} aria-label="Avaliação física">
                      <ClipboardList size={16} />
                      <span>
                        Avaliação<span> física</span>
                      </span>
                    </button>
                    <button aria-label="Restrições" onClick={() => open('restrictions')}>
                      <ShieldCheck size={16} />
                      Restrições
                    </button>
                    <button onClick={() => manage('evolucao')}>
                      <ChartNoAxesCombined size={16} />
                      Evolução
                    </button>
                    <button onClick={() => open('portal')} aria-label="Portal do aluno">
                      <UserRound size={16} />
                      <span>
                        Portal<span> do aluno</span>
                      </span>
                    </button>
                    <button onClick={() => open('import')} aria-label="Importar planilha ou PDF">
                      <FileSpreadsheet size={16} />
                      <span>
                        Importar<span> planilha ou PDF</span>
                      </span>
                    </button>
                    <button onClick={() => open('assist')}>
                      <Sparkles size={16} />
                      Montar com IA
                    </button>
                  </div>
                  <div className="tabbar">
                    <div className="tabs">
                      {w.blocks.map((item, i) => (
                        <button
                          key={item.id}
                          ref={(el) => {
                            if (el && item.id === b.id && el.parentElement) {
                              const parent = el.parentElement
                              if (
                                el.offsetLeft + el.clientWidth > parent.scrollLeft + parent.clientWidth ||
                                el.offsetLeft < parent.scrollLeft
                              )
                                parent.scrollLeft = el.offsetLeft - 5
                            }
                          }}
                          className={item.id === b.id ? 'on' : ''}
                          onClick={() => setB(i)}
                        >
                          {label(i)}
                        </button>
                      ))}
                      <button
                        title="Novo treino"
                        aria-label="Novo treino"
                        onClick={() => addBlock(block())}
                      >
                        <Plus size={18} />
                      </button>
                    </div>
                    <Menu
                      title="Opções de semana"
                      cls="week"
                      items={[
                        ...weeks.map((week, i) => ({
                          label: 'Semana ' + (i + 1),
                          active: week.id === w.id,
                          action: () => {
                            setW(i)
                            setB(0)
                          },
                        })),
                        {
                          label: 'Planejar ciclo',
                          icon: <CalendarDays />,
                          line: true,
                          action: () => open('cycle'),
                        },
                        {
                          label: 'Duplicar semana',
                          icon: <Copy />,
                          action: () => addWeek(true),
                        },
                        { label: 'Nova semana', icon: <Plus />, action: () => addWeek(false) },
                        {
                          label: 'Excluir semana',
                          icon: <Trash2 />,
                          action: () => open('deleteWeek'),
                          danger: true,
                          disabled:
                            weeks.length === 1 ||
                            w.blocks.some((b) => home.links.some((l) => l.block === b.id)),
                        },
                      ]}
                    >
                      <CalendarDays size={16} />
                      Semana {weekIndex + 1}
                      <ChevronDown size={14} />
                    </Menu>
                  </div>
                  {w.cycle && <CycleStampLabel cycle={w.cycle} />}
                  {link && (
                    <div className="published">
                      {link.suspended ? (
                        <strong>Link suspenso</strong>
                      ) : (
                        <button onClick={() => shared(link.token, link.slug)}>
                          <Link2 size={16} />
                          Link publicado
                        </button>
                      )}
                      <button onClick={() => open('history')}>
                        Gerenciar publicação <ChevronRight size={14} />
                      </button>
                    </div>
                  )}
                  {link?.suspended && (
                    <p className="notice suspensionNotice">
                      Avise o aluno diretamente. Uma cópia offline pode continuar aberta. Revise esta ficha
                      e publique novamente para liberar o link.
                    </p>
                  )}
                  <RestrictionReview block={b} library={library} blocked={blocked} update={changeBlock} />
                  <Editor
                    blocked={blocked}
                    key={b.id}
                    b={b}
                    library={library}
                    update={changeBlock}
                    open={open}
                    rowDetail={(r) => {
                      showRow(r)
                      open('row')
                    }}
                    dup={duplicate}
                    pdf={download}
                    add={() => focus('library')}
                    view={show}
                    linked={!!link}
                    status={status}
                    travel={travel}
                    canUndo={canUndo}
                    canRedo={canRedo}
                  />
                </>
              ) : guiding ? null : (
                <section className="card empty starter">
                  <Users size={38} />
                  <h2>Cadastre seu primeiro aluno</h2>
                  <p>Crie uma ficha do zero ou aplique um modelo de treino.</p>
                  <button className="primary" onClick={() => open('newStudent')}>
                    <UserPlus />
                    Novo aluno
                  </button>
                </section>
              )}
            </div>
          </main>
          <Library
            library={available}
            custom={custom}
            favorites={favorites}
            show={show}
            add={add}
            create={() => open('newExercise')}
          />
        </div>
      )}
      {notice && (
        <div className="toast" role="status">
          {notice}
        </div>
      )}
      {modal === 'restrictions' && student && (
        <Restrictions
          key={student.id}
          student={student}
          workspace={home.workspaceId}
          library={library}
          close={close}
          flush={flush}
          refresh={refreshCurrent}
        />
      )}
      {modal === 'portal' && student && (
        <PortalAccess key={student.id} home={home} student={student} flush={flush} close={close} />
      )}
      {modal === 'cycle' && student && (
        <CyclePlanner
          blocked={blocked}
          refresh={refreshCurrent}
          student={student}
          base={w}
          library={library}
          logs={[...(home.interruptions || []).filter((log) => log.student === student.id), ...records]}
          close={close}
          apply={(generated) => {
            if (
              archived.some((e) =>
                w.blocks.some((block) => block.rows.some((row) => rowExercises(row).includes(e.id))),
              )
            )
              return 'Substitua o exercício suspenso antes de criar o ciclo.'
            const updated = { ...student, weeks: [...weeks, ...generated] }
            const next = {
              ...data,
              students: students.map((item) => (item.id === student.id ? updated : item)),
            }
            if (
              !fitsWorkspace({
                data: next,
                workspaceId: home.workspaceId,
                revision: Number.MAX_SAFE_INTEGER,
              })
            )
              return 'O ciclo excede o limite de 8 MB da conta. Tente menos semanas.'
            change(next, '', { student: student.id, before: [weekIndex, index], after: [weeks.length, 0] })
            setW(weeks.length)
            setB(0)
            close()
            toast(generated.length + ' semanas adicionadas como rascunho.')
            main.current?.scrollTo(0, 0)
          }}
        />
      )}
      {modal === 'assessments' && sheet && (
        <Assessments
          sheet={sheet}
          studentId={student.id}
          workspace={home.workspaceId}
          flush={flush}
          close={close}
          demo={!home.email}
        />
      )}
      {(modal === 'import' || modal === 'assist') && student && (
        <DraftTools
          ai={modal === 'assist'}
          blocked={blocked}
          workspace={home.workspaceId}
          flush={flush}
          student={student}
          week={weekIndex + 1}
          library={all}
          close={close}
          apply={(blocks, created) => {
            const next = { ...w, blocks: [...w.blocks, ...blocks] }
            const updated = { ...student, weeks: weeks.map((item) => (item.id === w.id ? next : item)) }
            change({
              ...data,
              students: students.map((s) => (s.id === student.id ? updated : s)),
              custom: [...created, ...custom],
            })
            setW(weekIndex)
            setB(w.blocks.length)
            main.current?.scrollTo(0, 0)
            close()
            toast(
              blocks.length === 1
                ? 'Rascunho adicionado à semana.'
                : blocks.length + ' rascunhos adicionados à semana.',
            )
          }}
        />
      )}
      {modal === 'guide' && (
        <Modal title="Primeiros passos" close={close}>
          <div className="stack">
            {home.email ? (
              <p>
                Você já publicou sua primeira ficha. Continue pelo editor ou consulte os registros no painel
                de uso.
              </p>
            ) : (
              <p>
                Explore a demonstração com alunos fictícios. Ao criar uma conta gratuita você começa com uma
                lista vazia.
              </p>
            )}
            <ol className="guideDetails">
              <li>
                <strong>Cadastre o aluno</strong> com nome, objetivo e nível.
              </li>
              <li>
                <strong>Monte a ficha</strong> na biblioteca ou aplique um modelo. Confira séries,
                repetições e descansos.
              </li>
              <li>
                <strong>Confirme o destinatário</strong> e envie o link pelo seu canal privado. O aluno pode
                treinar sem criar uma conta.
              </li>
            </ol>
            <div className="actions">
              <button
                className="btn"
                onClick={() => {
                  close()
                  manage(null)
                }}
              >
                Ir aos treinos
              </button>
              {home.email ? (
                <button
                  className="primary"
                  onClick={() => {
                    close()
                    manage('pilot')
                  }}
                >
                  Planos e uso
                </button>
              ) : (
                <button className="primary" onClick={() => open('register')}>
                  Criar conta gratuita
                </button>
              )}
            </div>
          </div>
        </Modal>
      )}
      {modal === 'help' && (
        <Modal title="Ajuda e atalhos" close={close}>
          <div className="stack">
            {!home.email && (
              <div className="notice">
                Você está na demonstração com dados fictícios. Use uma conta para guardar suas fichas em
                outros dispositivos.{' '}
                <button className="textBtn" onClick={() => open('register')}>
                  Criar conta gratuita
                </button>
              </div>
            )}
            <p className="muted">
              Arraste exercícios da biblioteca ou clique em +. Edite os números na ficha e clique no nome de
              um exercício para incluir cadência e observações. Publicar cria um link só para o aluno
              selecionado.
            </p>
            <div className="shortcuts">
              {shortcuts.map(([title, k]) => (
                <div className="between" key={title}>
                  {title}
                  <kbd>{k}</kbd>
                </div>
              ))}
            </div>
            <a target="_blank" rel="noreferrer" href="/creditos.txt" className="textBtn">
              Créditos das mídias
            </a>
          </div>
        </Modal>
      )}
      {(modal === 'newStudent' || modal === 'editStudent') && (
        <Modal title={modal === 'newStudent' ? 'Novo aluno' : 'Editar aluno'} close={close}>
          <StudentForm
            s={modal === 'editStudent' ? student : undefined}
            close={close}
            save={(s) => {
              if (modal === 'newStudent') {
                change({ ...data, students: [s, ...students] })
                select(s)
              } else update(s)
              toast('Aluno salvo')
            }}
          />
          {modal === 'editStudent' && (
            <button className="textBtn danger delete" onClick={() => open('deleteStudent')}>
              Excluir aluno
            </button>
          )}
        </Modal>
      )}
      {modal === 'directory' && (
        <Modal title="Alunos" close={close}>
          <div className="stack">
            <SearchBox placeholder="Buscar por nome" value={filter} onChange={setFilter} />
            <button className="textBtn" onClick={() => open('newStudent')}>
              <Plus /> Novo aluno
            </button>

            <div className="items">
              {students
                .filter((s) => clean(s.name).includes(clean(filter)))
                .map((s) => (
                  <button className="item" key={s.id} onClick={() => select(s)}>
                    <Avatar person={s} />
                    <span className="twoLines">
                      <strong>{s.name}</strong>
                      <small>
                        {statusOf(s, home.logs).text}
                        {s.expires ? ' · Vencimento em ' + formatDate(s.expires) : ''}
                      </small>
                    </span>
                    <ChevronRight size={16} />
                  </button>
                ))}
            </div>
          </div>
        </Modal>
      )}
      {modal === 'profile' && (
        <Modal title="Meu perfil" close={close}>
          <Profile person={trainer} save={(trainer) => change({ ...data, trainer })} close={close} />
          <p className="muted">{home.email || 'Conta de demonstração'}</p>
        </Modal>
      )}
      {modal === 'privacy' && !home.email && (
        <Modal title="Privacidade e dados" close={close}>
          <div className="stack">
            <p>
              Você está em uma demonstração com alunos fictícios. Use apenas dados de teste. A demonstração
              guarda as alterações no servidor e usa um cookie de sessão neste navegador.
            </p>
            <p>
              Em uma conta cadastrada, você pode exportar a conta ou os dados de um aluno, confirmar o
              e-mail e excluir a conta com os links publicados.
            </p>
            <p className="notice">
              A nova conta começa vazia. As fichas da demonstração permanecem separadas.
            </p>
            <div className="actions">
              <button className="btn" onClick={() => open('login')}>
                Entrar
              </button>
              <button className="primary" onClick={() => open('register')}>
                Criar conta gratuita
              </button>
            </div>
          </div>
        </Modal>
      )}
      {modal === 'privacy' && home.email && (
        <Privacy
          close={close}
          open={open}
          students={students}
          flush={flush}
          workspaceId={home.workspaceId}
        />
      )}
      {(modal === 'login' ||
        modal === 'byEmail' ||
        modal === 'register' ||
        modal === 'recover' ||
        modal === 'security' ||
        modal === 'password') && (
        <Account
          key={modal}
          page={modal}
          mailEnabled={!!home.mailEnabled}
          email={home.email}
          open={open}
          close={close}
          flush={flush}
        />
      )}
      {modal === 'newExercise' && (
        <Modal title="Novo exercício" close={close}>
          <ExerciseForm
            close={close}
            save={(e) => {
              change({ ...data, custom: [e, ...custom] })
              toast('Exercício criado em Meus')
            }}
          />
        </Modal>
      )}
      {modal === 'exercise' && ex && (
        <Modal title={ex.name} close={close}>
          <div className="stack">
            <Media e={ex} />
            <TechniqueGuide key={ex.id} e={ex} />
            <div className="between">
              <span className="muted">
                {ex.muscle} · {ex.equipment} · {ex.kind}
              </span>
              <button
                className="icon"
                title="Favoritar"
                onClick={() =>
                  change({
                    ...data,
                    favorites: favorites.includes(ex.id)
                      ? favorites.filter((x) => x !== ex.id)
                      : [...favorites, ex.id],
                  })
                }
              >
                <Star color="var(--accent)" fill={favorites.includes(ex.id) ? 'var(--accent)' : 'none'} />
              </button>
            </div>
            <button
              className="primary"
              disabled={ex.suspended || blocked.has(ex.id)}
              onClick={() => add(ex)}
            >
              <Plus />
              Adicionar ao treino
            </button>
            <Alternatives e={ex} key={'alt' + ex.id} library={available} show={show} />
          </div>
        </Modal>
      )}
      {modal === 'row' && row && (
        <Modal title={library.find((e) => e.id === row.exercise)!.name} close={close}>
          <Form
            close={close}
            save="Salvar detalhes"
            submit={(f) =>
              changeBlock({
                ...b,
                rows: b.rows.map((r) =>
                  r.id === row.id ? { ...r, tempo: val(f, 'tempo'), note: val(f, 'note') } : r,
                ),
              })
            }
          >
            <Field
              label="Cadência"
              name="tempo"
              value={row.tempo}
              required={false}
              placeholder="Ex. 3-1-2-0"
              max={30}
            />
            <label className="formLabel">
              Observações do exercício
              <textarea
                maxLength={1200}
                rows={4}
                defaultValue={row.note}
                name="note"
                placeholder="Instruções de execução para o aluno"
              />
            </label>
          </Form>
        </Modal>
      )}
      {modal === 'saveModel' && (
        <Modal title="Salvar como modelo" close={close}>
          <Form
            save="Salvar modelo"
            close={close}
            submit={(f) => {
              change({ ...data, templates: [{ ...cloneBlock(b), title: val(f, 'title') }, ...templates] })
              toast('Modelo salvo')
            }}
          >
            <Field label="Nome do modelo" name="title" value={b.title} />
          </Form>
        </Modal>
      )}
      {modal === 'models' && (
        <Modal title="Modelos de treino" close={close}>
          <div className="stack">
            <SearchBox placeholder="Buscar modelo..." value={filter} onChange={setFilter} />
            {b?.rows.length > 0 && (
              <button className="textBtn" onClick={() => open('saveModel')}>
                Salvar treino atual como modelo
              </button>
            )}
            <div className="items">
              {templates
                .filter((t) => clean(t.title).includes(clean(filter)))
                .map((t) => (
                  <button
                    className="item"
                    key={t.id}
                    onClick={() => {
                      pick(t)
                      open('apply')
                    }}
                  >
                    <LayoutTemplate size={21} />
                    <span className="twoLines">
                      <strong>{t.title}</strong>
                      <small>
                        {t.rows.length} exercícios · {stats(t).sets}{' '}
                        {t.techniques?.length ? 'etapas' : 'séries'}
                      </small>
                    </span>
                    <ChevronRight size={18} />
                  </button>
                ))}
            </div>
          </div>
        </Modal>
      )}
      {modal === 'apply' && model && (
        <Modal title={model.title} close={close}>
          <div className="stack">
            {model.rows.map((r) => (
              <div className="between" key={r.id}>
                <span className="twoLines">
                  {library.find((e) => e.id === r.exercise)?.name}
                  {summaryFor(model, r.id) && <small>{summaryFor(model, r.id)}</small>}
                </span>
                <b>
                  {r.sets} × {r.reps}
                </b>
              </div>
            ))}
            {student ? (
              <>
                <p>
                  Aplicar para <b>{student.name}</b>?
                </p>
                <div className="actions">
                  {b.rows.length > 0 && (
                    <button
                      className="btn"
                      onClick={() => {
                        addBlock(cloneBlock(model))
                        close()
                      }}
                    >
                      Adicionar novo treino
                    </button>
                  )}
                  <button
                    className="primary"
                    onClick={() => {
                      changeBlock({ ...cloneBlock(model), id: b.id })
                      close()
                    }}
                  >
                    {b.rows.length ? 'Substituir ' : 'Aplicar ao '}
                    {label(index)}
                  </button>
                </div>
              </>
            ) : (
              <button className="primary" onClick={() => open('newStudent')}>
                Cadastrar aluno
              </button>
            )}
            <button className="textBtn danger" onClick={() => open('deleteModel')}>
              Excluir modelo
            </button>
          </div>
        </Modal>
      )}
      {modal.startsWith('delete') && (
        <Modal title="Confirmar exclusão" close={close}>
          <div className="stack">
            {modal === 'deleteStudent' && home.links.some((l) => l.student === student.id) ? (
              <p>Revogue os links ativos de {student.name} no histórico de cada treino antes de excluir.</p>
            ) : (
              <>
                {modal === 'deleteStudent' && (
                  <p className="notice">
                    Excluir o aluno também apaga suas restrições, avaliações físicas, cobranças e seu
                    histórico de publicações e treinos concluídos. Esta ação é permanente.
                  </p>
                )}
                <p>
                  Excluir{' '}
                  <b>
                    {
                      {
                        deleteStudent: student?.name,
                        deleteBlock: b?.title,
                        deleteWeek: 'Semana ' + (weekIndex + 1),
                        deleteModel: model?.title,
                      }[modal]
                    }
                  </b>
                  {modal === 'deleteStudent' ? ' e todas as fichas deste aluno' : ''}?
                </p>
                <div className="actions">
                  <button className="btn" onClick={close}>
                    Cancelar
                  </button>
                  <button
                    className="primary destructive"
                    onClick={() => {
                      if (modal === 'deleteStudent') {
                        change({ ...data, students: students.filter((s) => s.id !== student.id) })
                        resetHistory()
                        setW(0)
                        setB(0)
                        close()
                        flush()
                          .then(refresh)
                          .then(() => toast('Aluno excluído.'))
                          .catch((e) => toast(errorMessage(e)))
                        return
                      }
                      if (modal === 'deleteModel')
                        change({ ...data, templates: templates.filter((t) => t.id !== model?.id) })
                      if (modal === 'deleteBlock') {
                        changeWeek({
                          ...w,
                          blocks: w.blocks.length === 1 ? [block()] : w.blocks.filter((x) => x.id !== b.id),
                        })
                        setB(0)
                      }
                      if (modal === 'deleteWeek') {
                        update({ ...student, weeks: weeks.filter((x) => x.id !== w.id) })
                        setW(0)
                        setB(0)
                      }
                      close()
                      toast('Exclusão realizada. Ctrl + Z para desfazer.')
                    }}
                  >
                    Excluir
                  </button>
                </div>
              </>
            )}
          </div>
        </Modal>
      )}
      {modal === 'preview' && sheet && (
        <Modal title="Visão do aluno" cls="preview" close={close}>
          <Suspense fallback={<div className="loading" />}>
            <Player preview={sheet} />
          </Suspense>
        </Modal>
      )}
      {modal === 'publish' && (
        <Modal title={'Publicar ' + label(index) + '?'} close={closeModal}>
          <div className="stack">
            {person}
            <p>
              Publicar este treino apenas para <b>{student.name}</b>?
            </p>
            <p className="notice">
              {link
                ? 'A nova versão substituirá a ficha no link atual.'
                : 'Você receberá um link individual para compartilhar.'}{' '}
              Quem tiver o link pode acessar o treino e registrar séries. Nenhuma mensagem será enviada
              automaticamente.
            </p>
            {messages}
            <div className="actions">
              <button className="btn" disabled={busy} onClick={close}>
                Cancelar
              </button>
              <button className="primary" disabled={busy || pending} onClick={() => action('publish')}>
                <Send size={16} />
                {busy ? 'Publicando…' : 'Confirmar publicação'}
              </button>
            </div>
          </div>
        </Modal>
      )}
      {modal === 'share' && (
        <Modal title="Treino publicado" close={close}>
          <div className="stack">
            {person}
            <p>
              Compartilhe este link somente com <b>{student.name}</b>.
            </p>
            <DeliveryLink
              workspace={home.workspaceId}
              canonical={canonical}
              current={url}
              choose={(next) => {
                setUrl(next)
                copy(false)
              }}
            />
            <input id="shareUrl" readOnly onFocus={(e) => e.target.select()} value={url} />
            <div className="pair">
              <button className="primary" onClick={copyLink}>
                {copied ? <Check /> : <Copy />}
                {copied ? 'Copiado' : 'Copiar link'}
              </button>
              <a
                className="btn"
                href={
                  'https://wa.me/?text=' +
                  encodeURIComponent('Olá, ' + student.name + '! Aqui está seu treino: ' + url)
                }
                target="_blank"
                rel="noreferrer"
              >
                <MessageCircle />
                WhatsApp
              </a>
            </div>
            <a className="textBtn inline" href={url} target="_blank" rel="noreferrer">
              Abrir página do aluno <ExternalLink size={15} />
            </a>
            {messages}
            <button className="textBtn" onClick={() => open('history')}>
              Gerenciar publicação
            </button>
          </div>
        </Modal>
      )}
      {modal === 'history' && (
        <Modal title="Histórico do aluno" close={close}>
          <div className="stack">
            {person}
            {messages}
            {link && (
              <div className="notice stack">
                {link.suspended ? (
                  <b>Link suspenso · revise e publique novamente</b>
                ) : (
                  <button className="textBtn" onClick={() => shared(link.token, link.slug)}>
                    <Link2 />
                    Acessar link atual
                  </button>
                )}
                <div className="between">
                  <button disabled={link.suspended} onClick={() => open('undo')}>
                    <Undo2 size={16} />
                    Desfazer publicação
                  </button>
                  <button className="danger" onClick={() => open('revoke')}>
                    <Link2Off size={16} />
                    Revogar link
                  </button>
                </div>
              </div>
            )}
            {!!partials.length && (
              <>
                <h3>Registros parciais</h3>
                {partials.map((l) => (
                  <details key={l.id}>
                    <summary>
                      Registro parcial · {formatDate(l.date)} · {l.title}
                    </summary>
                    <p>Interrompido por suspensão. Sem progressão de carga.</p>
                    {l.sets.map((s, i) => (
                      <p key={i}>
                        <b>{l.names[s.row]}</b> · {describeStep(s)} · {s.actualReps ?? s.reps} ×{' '}
                        {s.load || '0'} kg
                        {s.set === 1 && <Prescribed log={l} row={s.row} />}
                      </p>
                    ))}
                  </details>
                ))}
              </>
            )}
            <h3>Treinos concluídos</h3>
            {!records.length && <small>Ainda não há séries registradas pelo link.</small>}
            {records.map((l) => (
              <details key={l.id}>
                <summary>
                  {formatDate(l.date)} · {l.title} · {l.sets.length}{' '}
                  {l.sets.some((x) => x.technique) ? 'etapas' : 'séries'}
                </summary>
                {l.sets.some((x) => x.technique)
                  ? l.sets.map((x, i) => (
                      <p key={i}>
                        <b>{l.names[x.row]}</b> · {describeStep(x)} · {x.actualReps ?? x.reps} ×{' '}
                        {x.load || '0'} kg
                        {x.set === 1 && <Prescribed log={l} row={x.row} />}
                      </p>
                    ))
                  : Array.from(new Set(l.sets.map((s) => s.row))).map((key) => (
                      <p key={key}>
                        <b>{l.names[key]}</b> ·{' '}
                        {l.sets
                          .filter((x) => x.row === key)
                          .map((x) => (x.actualReps ?? x.reps) + ' × ' + (x.load || '0') + ' kg')
                          .join(', ')}
                        <Prescribed log={l} row={key} />
                      </p>
                    ))}
              </details>
            ))}
            <h3>Publicações</h3>
            {!events.length && <small>Nenhuma publicação ainda.</small>}
            {events.map((e) => (
              <div key={e.version} className="twoLines">
                <strong>
                  {e.kind} · {e.label} · {e.title}
                  {e.suspended ? ' · Versão suspensa' : ''}
                </strong>
                <small>{new Date(e.created).toLocaleString('pt-BR')}</small>
              </div>
            ))}
          </div>
        </Modal>
      )}
      {['revoke', 'undo'].includes(modal) && (
        <Modal title={modal === 'undo' ? 'Desfazer publicação?' : 'Revogar link?'} close={closeModal}>
          <div className="stack">
            {person}
            <p>
              {modal === 'undo'
                ? 'O link voltará à versão anterior. Se esta foi a primeira publicação, o link será desativado.'
                : 'O link será desativado. Cópias baixadas ou salvas offline podem continuar disponíveis.'}{' '}
              O rascunho não muda.
            </p>
            {messages}
            <button disabled={busy} className="primary destructive" onClick={() => action(modal)}>
              Confirmar
            </button>
          </div>
        </Modal>
      )}
    </div>
  )
}
