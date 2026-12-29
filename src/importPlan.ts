import type { Origin } from './ocr.ts'
import Fuse from 'fuse.js'
import { newRow, block, id, validRow, type Block, type Exercise, type Row } from './model.ts'
import type { Table } from './readWorkbook.ts'
const normalize = (s: string) =>
  s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
export const headers = {
  exercise: 'Exercício',
  title: 'Treino',
  sets: 'Séries',
  reps: 'Repetições',
  load: 'Carga (kg)',
  rest: 'Descanso (s)',
  tempo: 'Cadência',
  note: 'Observações',
}
export type Field = keyof typeof headers
export const fields = Object.keys(headers) as Field[]
const aliases: Record<Field, RegExp> = {
  exercise: /^(?:nome (?:do )?)?(?:exercicios?|atividade|movimento|exercise|nome)$/,
  title: /^(treinos?|ficha|dia|divisao|bloco|workout|rotina|nome do treino)$/,
  sets: /^(?:n |numero de )?(series?|sets?|series? x (?:reps?|repeticoes))$/,
  reps: /^(repeticoes|repeticao|reps?|repet|repeticoes tempo|tempo|quantidade)$/,
  load: /^(?:carga|peso|load)(?: kg| em kg| kilos)?$|^kg$/,
  rest: /^(?:descanso|intervalo|pausa|recuperacao|rest)(?: em)?( s| seg| segs| segundos?| min|minutos| minutos| mm ss)?$/,
  tempo: /^(cadencia|ritmo|tempo de execucao)$/,
  note: /^(observacoes?|observacao|obs|notas?|instrucoes|comentarios?|notes?)$/,
}
export type Mapping = Record<Field, number>
export function columns(row: string[]): Mapping {
  return Object.fromEntries(
    fields.map((k) => [k, row.findIndex((h) => aliases[k].test(normalize(h)))]),
  ) as Mapping
}
export function guess(table: Table) {
  const found = table.rows.slice(0, 30).findIndex((r) => columns(r).exercise >= 0)
  return found
}
export function restSeconds(value: string, header = '') {
  if (!value) return '60'
  const s = normalize(header),
    t = value.toLowerCase().trim()
  const clock = t.match(/^(?:(\d{1,2}):)?(\d{1,2}):([0-5]\d)$/)
  if (clock) return String(Number(clock[1] || 0) * 3600 + Number(clock[2]) * 60 + Number(clock[3]))
  const minutes = t.match(/^(\d+(?:[.,]\d+)?)\s*(?:min(?:utos?)?|m|')\s*(?:(\d+)\s*(?:s|seg|")?)?$/)
  if (minutes)
    return String(Math.round(Number(minutes[1].replace(',', '.')) * 60) + Number(minutes[2] || 0))
  if (/\bmin(?:utos?)?$/.test(s) && /^\d+(?:[.,]\d+)?$/.test(t))
    return String(Math.round(Number(t.replace(',', '.')) * 60))
  return t.replace(/\s*(?:s|segundos?|seg|")\.?$/, '')
}
export type DraftRow = Row & {
  source?: string
  hint?: string
  skip?: boolean
  line?: number
  ocr?: Origin
  checked?: boolean
}
export type Draft = Omit<Block, 'rows'> & { rows: DraftRow[] }
export const createExercise = '__new__'
export function makeDrafts(table: Table, header: number, map: Mapping, library: Exercise[]): Draft[] {
  const groups = new Map<string, Draft>()
  const fuse = new Fuse(library, { keys: ['name', 'aliases'], ignoreDiacritics: true, threshold: 0.38 })
  let title = table.name
  for (let i = header + 1; i < table.rows.length; i++) {
    const row = table.rows[i],
      get = (f: Field) => row[map[f]] || ''
    if (!fields.some((k) => get(k))) continue
    if (get('title')) title = get('title')
    if (!fields.some((k) => k !== 'title' && get(k))) continue
    const source = get('exercise')
    const matches = library.filter((e) => source && normalize(e.name) === normalize(source))
    const match = matches.length === 1 ? matches[0] : undefined
    const hint = !match && source ? fuse.search(source.slice(0, 90), { limit: 1 })[0]?.item.id : undefined
    const combined = !get('reps') && get('sets').match(/^(\d+)\s*[x×]\s*(.+)$/i)
    const r = newRow(
      match?.id || '',
      combined ? combined[1] : get('sets') || '3',
      combined ? combined[2] : get('reps') || '12',
      get('load')
        .replace(/\s*kg$/i, '')
        .replace('.', ','),
      restSeconds(get('rest'), table.rows[header]?.[map.rest]),
    )
    const scan = table.pdf?.scans.find((s) => s.page === table.pdf?.rowPages[i - 1])
    const attention = scan ? { ocr: { page: scan.page, confidence: scan.confidence } } : {}
    if (!groups.has(title)) groups.set(title, block(title))
    groups
      .get(title)!
      .rows.push({ ...r, ...attention, source, hint, line: i + 1, tempo: get('tempo'), note: get('note') })
  }
  if (!groups.size)
    throw Error('Nenhum exercício encontrado abaixo do cabeçalho. Confira a linha e as colunas.')
  return [...groups.values()]
}
export function issues(r: DraftRow) {
  const problems: string[] = []
  if (r.ocr && !r.checked) problems.push('Confira a leitura da página ' + r.ocr.page)
  if (!r.exercise || (r.exercise === createExercise && (!r.source || r.source.length > 90)))
    problems.push('Escolha o exercício')
  if (!/^\d{1,2}$/.test(r.sets) || !Number(r.sets)) problems.push('Séries de 1 a 99')
  if (/^[-+]?\d+(?:[.,]\d+)?$/.test(r.reps.trim()) && Number(r.reps.replace(',', '.')) <= 0)
    problems.push('Repetições devem ser positivas')
  if (!r.reps.trim() || r.reps.length > 12) problems.push('Repetições de 1 a 12 caracteres')
  if (r.ocr && /[a-z()?]/i.test(r.load)) problems.push('Carga com unidade incerta. Informe o valor em kg.')
  else if (r.load && !/^\d{1,4}([,.]\d{1,2})?$/.test(r.load)) problems.push('Carga de 0 a 9999,99 kg')
  if (r.ocr && /[a-z()?]/i.test(r.rest))
    problems.push('Descanso com unidade incerta. Informe o valor em segundos.')
  else if (!/^\d{1,4}$/.test(r.rest) || Number(r.rest) > 3600) problems.push('Descanso de 0 a 3600 s')
  if (r.tempo.length > 30 || r.note.length > 1200) problems.push('Reduza a cadência ou a observação')
  return problems
}
export function materialize(drafts: Draft[]) {
  const custom = new Map<string, Exercise>(),
    blocks: Block[] = []
  for (const draft of drafts) {
    const rows: Row[] = []
    for (const r of draft.rows) {
      if (r.skip) continue
      if (issues(r).length || !validRow(r)) throw Error('Corrija as linhas indicadas.')
      let exercise = r.exercise
      if (exercise === createExercise) {
        const name = r.source!,
          key = normalize(name)
        if (!custom.has(key))
          custom.set(key, {
            id: id(),
            name,
            muscle: 'Outros',
            equipment: 'Outro',
            kind: 'Força',
            image: '',
            video: '',
          })
        exercise = custom.get(key)!.id
      }
      rows.push({ ...newRow(exercise, r.sets, r.reps, r.load, r.rest), tempo: r.tempo, note: r.note })
    }
    if (!rows.length) continue
    if (!draft.title.trim() || draft.title.length > 90 || rows.length > 120)
      throw Error('Use títulos de 1 a 90 caracteres e até 120 exercícios por treino.')
    blocks.push(block(draft.title.trim(), rows))
  }
  if (!blocks.length) throw Error('Selecione pelo menos um exercício.')
  return { blocks, custom: [...custom.values()] }
}
