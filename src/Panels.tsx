import { useMemo, useState, useRef, useEffect } from 'react'
import {
  Plus,
  Star,
  Video,
  ArrowUpDown,
  Check,
  SearchX,
  Keyboard,
  ChevronDown,
  UserPlus,
} from 'lucide-react'
import Fuse from 'fuse.js'
import { Avatar, SearchBox, Menu, Thumb, Select, clean } from './common'
import { today, type Student, type Exercise, type RecordLog } from './model'

export function statusOf(s: Student, logs: RecordLog[]) {
  const last = [s.last, ...logs.filter((l) => l.student === s.id).map((l) => l.date)].sort().at(-1)
  const days = s.expires ? (Date.parse(s.expires) - Date.parse(today())) / 86400000 : Infinity
  const past = last ? (Date.parse(today()) - Date.parse(last)) / 86400000 : Infinity
  const has = s.weeks.some((w) => w.blocks.some((b) => b.rows.length))
  const type = !has || days < 0 ? 'inactive' : days <= 7 ? 'expiring' : 'active'
  const text = !has
    ? 'Sem treino'
    : days < 0
      ? 'Treino vencido'
      : days === 0
        ? 'Vence hoje'
        : days === 1
          ? 'Vence amanhã'
          : days <= 7
            ? 'Vence em ' + days + ' dias'
            : !last
              ? 'Treino ativo'
              : past <= 0
                ? 'Treinou hoje'
                : past === 1
                  ? 'Treinou ontem'
                  : 'Há ' + past + ' dias'
  return { type, text, days, last }
}
export function Students({
  students,
  active,
  logs,
  choose,
  create,
  help,
}: {
  students: Student[]
  active?: Student
  logs: RecordLog[]
  choose: (s: Student) => void
  create: () => void
  help: () => void
}) {
  const [query, setQuery] = useState(''),
    [filter, setFilter] = useState('Todos'),
    [sort, setSort] = useState('Nome (A a Z)')
  const list = students
    .map((s) => ({ s, ...statusOf(s, logs) }))
    .filter(
      ({ s, type }) =>
        clean(s.name).includes(clean(query)) &&
        (filter === 'Todos' ||
          type ===
            ({ Ativos: 'active', Vencendo: 'expiring', Inativos: 'inactive' } as Record<string, string>)[
              filter
            ]),
    )
    .sort((a, b) =>
      sort === 'Vencimento'
        ? a.days - b.days
        : sort === 'Último treino'
          ? (b.last || '').localeCompare(a.last || '')
          : a.s.name.localeCompare(b.s.name, 'pt-BR'),
    )
  return (
    <aside className="students side">
      <div className="sideTop">
        <div className="between paneHeading">
          <h2>
            Alunos <span className="count">{students.length}</span>
          </h2>
          <button className="addPerson" title="Novo aluno" aria-label="Novo aluno" onClick={create}>
            <Plus size={19} />
          </button>
        </div>
        <SearchBox id="studentSearch" placeholder="Buscar aluno..." value={query} onChange={setQuery} />
        <div className="between filterLine">
          <Menu
            cls="minor"
            align="left"
            title="Filtrar alunos"
            items={['Todos', 'Ativos', 'Vencendo', 'Inativos'].map((x) => ({
              label: x === 'Todos' ? 'Todos os alunos' : x,
              active: filter === x,
              action: () => setFilter(x),
            }))}
          >
            {filter === 'Todos' ? 'Todos os alunos' : filter}
            <ChevronDown size={14} />
          </Menu>
          <Menu
            title="Ordenar alunos"
            items={['Nome (A a Z)', 'Último treino', 'Vencimento'].map((x) => ({
              label: x,
              active: x === sort,
              action: () => setSort(x),
            }))}
          >
            <ArrowUpDown size={16} />
          </Menu>
        </div>
      </div>
      <div className="studentList scroll">
        {list.map(({ s, type, text, last }) => (
          <button
            key={s.id}
            title={last ? 'Último treino em ' + last.split('-').reverse().join('/') : 'Sem registro'}
            className={'student ' + (active?.id === s.id ? 'current' : '')}
            onClick={() => choose(s)}
          >
            <Avatar person={s} />
            <span className="twoLines">
              <strong>{s.name}</strong>
              <small>{text}</small>
            </span>
            <span
              title={type === 'active' ? 'Ativo' : type === 'expiring' ? 'Vencendo' : 'Inativo'}
              className={'dot ' + type}
            />
          </button>
        ))}
        {!list.length && (
          <div className="empty">
            <UserPlus />
            Nenhum aluno encontrado
            <button className="textBtn" onClick={create}>
              Cadastrar aluno
            </button>
          </div>
        )}
      </div>
      <button className="keys" onClick={help}>
        <Keyboard size={18} />
        Atalhos de teclado<kbd>?</kbd>
      </button>
    </aside>
  )
}
type LibraryProps = {
  library: Exercise[]
  favorites: string[]
  show: (e: Exercise) => void
  add: (e: Exercise) => void
  create?: () => void
  custom: Exercise[]
}
export function Library({ library, favorites, show, add, create, custom }: LibraryProps) {
  const [query, setQuery] = useState(''),
    [muscle, setMuscle] = useState(''),
    [equipment, setEquipment] = useState(''),
    [kind, setKind] = useState(''),
    [mine, setMine] = useState(false),
    [media, setMedia] = useState<'' | 'video' | 'motion'>(''),
    [fav, setFav] = useState(false)
  const [added, setAdded] = useState('')
  const list = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (list.current) list.current.scrollTop = 0
  }, [query, muscle, equipment, kind, mine, media, fav])
  const fuse = useMemo(
    () =>
      new Fuse(
        library.map((e) => ({
          ...e,
          words: clean([e.name, e.aliases, e.equipment, e.muscle, e.kind].join(' ')),
          title: clean(e.name),
        })),
        // A shorter variation must not outrank the base exercise for the same alias.
        {
          keys: [{ name: 'title', weight: 2 }, 'words'],
          threshold: 0.36,
          ignoreLocation: true,
          ignoreFieldNorm: true,
        },
      ),
    [library],
  )
  // Reviewers can paste the stable ID from the comparison sheet without fuzzy neighbours.
  const term = clean(query.trim())
  const exact = term && library.find((e) => e.id.toLowerCase() === term)
  const results = !term ? library : exact ? [exact] : fuse.search(term).map((x) => x.item)
  const filtered = results.filter(
    (e) =>
      (!fav || favorites.includes(e.id)) &&
      (!muscle || muscle === e.muscle) &&
      (!equipment || equipment === e.equipment) &&
      (!kind || kind === e.kind) &&
      (!media || (media === 'video' ? e.video : e.motion)) &&
      (!mine || custom.some((x) => x.id === e.id)),
  )
  function options(key: 'muscle' | 'equipment' | 'kind') {
    return Array.from(new Set(library.map((e) => e[key]))).sort((a, b) => a.localeCompare(b, 'pt-BR'))
  }
  function addItem(e: Exercise) {
    add(e)
    setAdded(e.id)
    setTimeout(() => setAdded(''), 900)
  }
  return (
    <aside className="library side">
      <div className="sideTop">
        <div className="between paneHeading">
          <h2>
            Biblioteca{' '}
            <span className="count" aria-live="polite">
              {filtered.length}
            </span>
          </h2>
          {create && (
            <button className="textBtn" onClick={create} title="Cadastrar exercício">
              <Plus size={16} /> Novo
            </button>
          )}
        </div>
        <div
          onKeyDown={(e) => {
            if (e.key === 'Enter' && filtered.length) {
              e.preventDefault()
              addItem(filtered[0])
              setQuery('')
            }
          }}
        >
          <SearchBox
            id="librarySearch"
            placeholder="Buscar exercício..."
            value={query}
            onChange={setQuery}
            shortcut="/"
          />
        </div>
        <div className="filterSelects">
          <Select title="Músculo" value={muscle} onChange={setMuscle} options={options('muscle')} />
          <Select
            title="Equipamento"
            value={equipment}
            onChange={setEquipment}
            options={options('equipment')}
          />
          {create && (
            <button
              className={'icon favorite ' + (fav ? 'on' : '')}
              aria-pressed={fav}
              aria-label="Favoritos"
              title="Favoritos"
              onClick={() => setFav(!fav)}
            >
              <Star size={16} fill={fav ? 'currentColor' : 'none'} />
            </button>
          )}
        </div>
        <div className="kinds">
          <Select title="Categoria" value={kind} onChange={setKind} options={options('kind')} />
          {library.some((e) => e.motion) && (
            <button
              type="button"
              aria-label="3D interativo"
              className="motionFilter"
              title="3D interativo em revisão"
              aria-pressed={media === 'motion'}
              onClick={() => setMedia(media === 'motion' ? '' : 'motion')}
            >
              3D
            </button>
          )}
          <button
            aria-label="Com vídeo"
            className="videoFilter"
            aria-pressed={media === 'video'}
            onClick={() => setMedia(media === 'video' ? '' : 'video')}
          >
            <Video size={15} />
            <span>Com vídeo</span>
            <span className="compact">Vídeo</span>
          </button>
          {create && (
            <button aria-pressed={mine} onClick={() => setMine(!mine)}>
              Meus
            </button>
          )}
        </div>
      </div>
      <div
        ref={list}
        className="exerciseList scroll"
        onDragStart={(e) => {
          e.dataTransfer.effectAllowed = 'copy'
        }}
      >
        {filtered.map((e) => (
          <div
            className="exercise"
            key={e.id}
            draggable
            onDragStart={(ev) => ev.dataTransfer.setData('exercise', e.id)}
          >
            <button className="exerciseInfo" onClick={() => show(e)} title={'Ver ' + e.name}>
              <Thumb e={e} />
              <span className="twoLines">
                <strong>{e.name}</strong>
                <small>
                  {e.muscle} <span>·</span> {e.equipment}
                </small>
              </span>
            </button>
            <button
              className={'icon addInline ' + (added === e.id ? 'added' : '')}
              title={'Adicionar ' + e.name}
              aria-label={'Adicionar ' + e.name}
              onClick={() => addItem(e)}
            >
              {added === e.id ? <Check size={17} /> : <Plus size={18} />}
            </button>
          </div>
        ))}
        {!filtered.length && (
          <div className="empty">
            <SearchX />
            <strong>{fav ? 'Nenhum favorito por aqui' : 'Nenhum resultado'}</strong>
            {fav
              ? 'Abra um exercício e toque na estrela.'
              : 'Experimente remover os filtros ou usar outro nome.'}
            <button
              className="textBtn"
              onClick={() => {
                setQuery('')
                setMuscle('')
                setEquipment('')
                setKind('')
                setMedia('')
                setMine(false)
                setFav(false)
              }}
            >
              Limpar filtros
            </button>
          </div>
        )}
      </div>
    </aside>
  )
}
