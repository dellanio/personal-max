import { catalog } from '../src/catalog.ts'
import { newRow, exerciseRow, block, stats } from '../src/model.ts'
import type { Brief, Suggestion } from '../src/assist.ts'
import { similarities } from './encoder.ts'

const lower = ['Quadríceps', 'Glúteos', 'Posteriores', 'Panturrilhas', 'Adutores', 'Pés']
const upper = ['Peito', 'Costas', 'Ombros', 'Bíceps', 'Tríceps', 'Trapézio']
const groups: [RegExp, string[]][] = [
  [/\b(pernas?|inferiores|coxas?)\b/, lower],
  [/\b(superiores|tronco)\b/, upper],
  [/\b(empurrar|push)\b/, ['Peito', 'Ombros', 'Tríceps']],
  [/\b(puxar|pull)\b/, ['Costas', 'Bíceps']],
  [/\bbracos?\b/, ['Bíceps', 'Tríceps']],
  [/\b(peito|peitora(?:l|is)|supino)\b/, ['Peito']],
  [/\b(costas|dorsal|dorsais|remada|puxada)\b/, ['Costas']],
  [/\b(gluteos?|bumbum|quadril)\b/, ['Glúteos']],
  [/\b(ombros?|deltoides?)\b/, ['Ombros']],
  [/\b(abdome\w*|abdomina\w*|core|barriga|prancha)\b/, ['Abdômen']],
  [/\bposterior(?:es)?\b/, ['Posteriores']],
  ...[...lower, ...upper].map((g): [RegExp, string[]] => [new RegExp('\\b' + plain(g) + '\\b'), [g]]),
]
function plain(t: string) {
  return t
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim()
}
const hard =
  /terra|livre|búlgaro|paralelas|barra fixa|militar|nórdico|pendlay|meadows|burpee|sprawl|swing|thruster|moinho|canivete|na barra|com salto|suspensão|oito com kettlebell|acima da cabeça|postura do pombo|joelho suspenso/i
const compound =
  /supino|remada|agachamento|puxada|press|flexão|terra|passada|afundo|desenvolvimento|barra fixa|elevação pélvica/i
function prescription(e: (typeof catalog)[number], q: Brief) {
  const novice = q.level === 'Iniciante',
    heavy = q.goal === 'Força' && compound.test(e.name) && !novice
  if (novice && e.kind === 'Cardio') return newRow(e.id, '1', '30 s', '', '30')
  if (['Alongamento', 'Mobilidade', 'Cardio'].includes(e.kind)) return exerciseRow(e)
  const sets = novice ? '2' : q.level === 'Avançado' && compound.test(e.name) ? '4' : '3'
  const reps = /Prancha/.test(e.name)
    ? novice
      ? '20 s'
      : '30 s'
    : heavy
      ? '6-8'
      : q.goal === 'Condicionamento'
        ? '12-15'
        : '10-12'
  return newRow(
    e.id,
    sets,
    reps,
    '',
    heavy ? '120' : q.goal === 'Condicionamento' ? '45' : compound.test(e.name) ? '75' : '60',
  )
}
// Secondary equipment visible in the demo must also be available.
const supports: Record<string, Brief['available']> = {
  '73': ['Banco'],
  '75': ['Banco'],
  '81': ['Banco'],
  '161': ['Banco'],
  '238': ['Banco'],
  '245': ['Banco'],
  '246': ['Banco'],
  '294': ['Banco'],
  '465': ['Banco'],
  '537': ['Banco'],
  '538': ['Banco'],
  '566': ['Banco'],
  '567': ['Banco'],
  '655': ['Banco'],
  '1480': ['Banco'],
  '1706': ['Banco'],
  f73: ['Bola suíça'],
  f91: ['Barra'],
  f93: ['Barra', 'Banco'],
  f123: ['Banco'],
  f126: ['Banco'],
  f131: ['Banco'],
  f132: ['Banco'],
  f136: ['Banco'],
  f137: ['Banco'],
  f138: ['Banco'],
  f140: ['Banco'],
  pm015: ['Banco'],
  pm017: ['Banco'],
  pm141: ['Alças de tração'],
  pm142: ['Corda de tração'],
  pm143: ['Alças de tração'],
  pm169: ['Banco'],
  pm188: ['Banco'],
  pm189: ['Banco'],
  pm194: ['Caixa'],
  pm197: ['Banco'],
  pm198: ['Banco'],
  pm199: ['Banco'],
  pm200: ['Banco'],
  pm202: ['Banco'],
  pm203: ['Banco'],
  pm208: ['Banco'],
  pm209: ['Banco'],
  pm213: ['Banco'],
  pm224: ['Cones'],
  pm247: ['Base para barra'],
  pm248: ['Base para barra'],
  pm249: ['Base para barra'],
  pm250: ['Base para barra'],
  pm251: ['Base para barra'],
  pm256: ['Banco'],
  pm264: ['Cinto de tração'],
  pm294: ['Blocos'],
  pm296: ['Banco'],
  pm297: ['Caixa'],
  pm301: ['Banco'],
  pm303: ['Base para barra'],
  pm305: ['Banco'],
  pm322: ['Banco'],
}
// Some catalogue groups describe a family of implements, not interchangeable hardware.
const hardware: Record<string, Brief['available'][number]> = {
  '194': 'Paralelas',
  '475': 'Barra fixa',
  w162440159: 'Barra fixa',
  w162440157: 'Barra fixa',
  f142: 'Barra fixa',
  f143: 'Barra fixa',
  pm281: 'Barra fixa',
  pm293: 'Barra hexagonal',
}
function mainEquipment(ex: (typeof catalog)[number]) {
  return hardware[ex.id] ?? ex.equipment
}
// Coordination, single-leg balance or a loaded overhead transition.
const advanced = new Set([
  'pm049',
  'pm051',
  'pm077',
  'pm095',
  'pm097',
  'pm101',
  'pm105',
  'pm112',
  'pm134',
  'pm144',
  'pm145',
  'pm151',
  'pm154',
  'pm177',
  'pm179',
  'pm184',
  'pm186',
  'pm192',
  'pm198',
  'pm200',
  'pm217',
  'pm225',
  'pm236',
  'pm247',
  'pm248',
  'pm249',
  'pm250',
  'pm251',
  'pm252',
  'pm255',
  'pm256',
  'pm257',
  'pm260',
  'pm280',
  'pm281',
  'pm282',
  'pm284',
  'pm285',
  'pm288',
  'pm298',
  'pm301',
  'pm303',
  'pm304',
])
export async function suggest(q: Brief): Promise<Suggestion | undefined> {
  // Handle common explicit restrictions separately from semantic similarity.
  // A negative phrase should never boost the movement it excludes.
  const omitted: string[] = []
  const prompt = plain(q.prompt).replace(
    /\b(?:sem|evitar|evitando|excluir|nao incluir|nao usar)\s+(?:uso de |usar |fazer )?([^,.;\n]+)/g,
    (_, terms: string) => {
      omitted.push(...terms.split(/\s+(?:e|ou|nem)\s+/))
      return ' '
    },
  )
  const bodyOnly =
    omitted.some((t) => /^(?:equipamento|materia(?:l|is)|aparelho|peso|carga)/.test(t)) ||
    /\b(?:so|somente|apenas) (?:com )?(?:o )?peso (?:do corpo|corporal)/.test(prompt)
  const only = prompt.match(
    /\b(?:so|somente|apenas) (?:com )?(?:a |o |as |os )?(halter(?:es)?|barras?(?: hexagona(?:l|is)| fixas?)?|paralelas?|polias?|maquinas?|elasticos?|kettlebells?|bancos?|bolas? (?:medicinais|medicinal|suicas?|de massagem)|caixas?|cordas?(?: de pular| nava(?:l|is)| de tracao)?|bast(?:ao|oes)|fitas? de suspensao|rolos?|trenos?)\b/,
  )?.[1]
  const root = (t: string) =>
    t
      .replace(/^(?:a |o |as |os )/, '')
      .trim()
      .replace(/^bastoes$/, 'bastao')
      .replace(/^barras? fixas?$/, 'barra fixa')
      .replace(/^(corda|cinto|alca)s? de tracao$/, '$1 de tracao')
      .replace(/^barras? hexagona(?:l|is)$/, 'barra hexagonal')
      .replace(/^cordas? nava(?:l|is)$/, 'corda naval')
      .replace(/^cordas? de pular$/, 'corda')
      .replace(/^bolas medicinais$/, 'bola medicinal')
      .replace(/^(bola|fita)s /, '$1 ')
      .replace(/s$/, '')
      .replace(/haltere$/, 'halter')
  function allowed(ex: (typeof catalog)[number]) {
    if (bodyOnly && mainEquipment(ex) !== 'Peso corporal') return false
    const required = supports[ex.id] || []
    if (required.length && (bodyOnly || only || required.some((t) => !q.available.includes(t))))
      return false
    if (only && root(only) !== root(plain(mainEquipment(ex)))) return false
    return !omitted.some((term) => {
      const key = root(term)
      if (!key || /^(equipamento|materia(?:l|i)|aparelho|peso|carga)$/.test(key)) return false
      if (['corda', 'corda naval', 'corda de tracao', 'alca de tracao', 'cinto de tracao'].includes(key))
        return [mainEquipment(ex), ...required].some((t) => root(plain(t)) === key)
      return (
        plain([ex.name, mainEquipment(ex), ex.muscle, ex.kind, ...required].join(' ')).includes(key) ||
        (/^(perna|inferiore)$/.test(key) && lower.includes(ex.muscle)) ||
        (key === 'superiore' && upper.includes(ex.muscle)) ||
        (key === 'braco' && ['Bíceps', 'Tríceps'].includes(ex.muscle)) ||
        (key === 'core' && ex.muscle === 'Abdômen')
      )
    })
  }
  const focus = [
    ...new Set(groups.filter(([pattern]) => pattern.test(prompt)).flatMap(([, muscles]) => muscles)),
  ]
  const full = /corpo (inteiro|todo)|full ?body|geral/.test(prompt)
  const strength = q.goal === 'Força' || q.goal === 'Hipertrofia'
  const includeCore = full || focus.includes('Abdômen')
  const kinds = strength
    ? includeCore
      ? ['Força', 'Core']
      : ['Força']
    : q.goal === 'Condicionamento'
      ? ['Força', 'Core', 'Cardio', 'Funcional']
      : [q.goal]
  const scores = await similarities(prompt + '. ' + q.goal)
  const candidates = catalog
    .map((ex, i) => ({ ex, score: scores[i] }))
    .filter(
      ({ ex }) =>
        kinds.includes(ex.kind) &&
        allowed(ex) &&
        q.available.some((t) => mainEquipment(ex) === t) &&
        !q.exclude.includes(ex.id) &&
        !['f51', 'f112', 'f116', 'pm259'].includes(ex.id) && // Partner work is added manually.
        (full || !focus.length || focus.includes(ex.muscle)) &&
        !(q.level === 'Iniciante' && (advanced.has(ex.id) || hard.test(ex.name))),
    )
  if (!candidates.length) return
  const chosen: typeof catalog = [],
    draft = block(
      focus.length && !full && focus.length <= 3
        ? focus.join(' • ')
        : full
          ? 'Corpo inteiro'
          : focus.length === lower.length && lower.every((g) => focus.includes(g))
            ? 'Membros inferiores'
            : q.goal,
    )
  const count = Number(prompt.match(/\b(\d{1,2}) exercicios?\b/)?.[1])
  const minutes = Math.min(
    q.minutes,
    Number(prompt.match(/\b(\d{1,2})\s*min(?:utos?)?\b/)?.[1]) || q.minutes,
  )
  const max = strength ? (q.level === 'Iniciante' ? 6 : 9) : 10
  // Re-rank after each pick so that repeated movement patterns and muscles
  // do not crowd out other targets. Variation only affects eligible items.
  while (candidates.length && chosen.length < Math.min(max, count || max)) {
    const ranked = candidates
      .map(({ ex, score }, i) => {
        const times = chosen.filter((c) => c.muscle === ex.muscle).length
        const repeated = chosen.some((c) => c.name.split(' ')[0] === ex.name.split(' ')[0])
        const varied = q.variation ? 0.115 * Math.sin((catalog.indexOf(ex) + 1) * q.variation * 43) : 0
        const priority =
          score +
          varied +
          (compound.test(ex.name) ? 0.055 : 0) -
          times * (full ? 0.65 : 0.24) -
          (repeated ? 0.22 : 0)
        return { i, ex, times, priority, row: prescription(ex, q) }
      })
      .filter((item) => item.times < (q.level === 'Iniciante' ? 3 : 4))
      .filter((item) => stats({ ...draft, rows: [...draft.rows, item.row] }).minutes <= minutes)
      .sort((a, b) => b.priority - a.priority)
    if (!ranked.length) break
    const next = ranked[0]
    candidates.splice(next.i, 1)
    chosen.push(next.ex)
    draft.rows.push(next.row)
  }
  if (!draft.rows.length) return
  draft.rows.sort(
    (a, b) =>
      Number(compound.test(catalog.find((e) => e.id === b.exercise)!.name)) -
      Number(compound.test(catalog.find((e) => e.id === a.exercise)!.name)),
  )
  const summary = [
    q.goal,
    q.level,
    'Meta de até ' + minutes + ' min',
    ...new Set(chosen.flatMap((e) => [mainEquipment(e), ...(supports[e.id] || [])])),
  ].join(' · ')
  return {
    block: draft,
    summary,
    alternatives: [...chosen, ...candidates.map((c) => c.ex)].map((e) => e.id),
  }
}
