import { suggestionCatalog as catalog } from '../src/catalog.ts'
import { mainEquipment, requiredSupports } from '../src/assistEquipment.ts'
import { newRow, exerciseRow, block, stats } from '../src/model.ts'
import type { Brief, Suggestion } from '../src/assist.ts'
import { blockedExercises, type Restriction } from '../src/restrictions.ts'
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
  if (['Alongamento', 'Mobilidade', 'Cardio', 'Liberação'].includes(e.kind)) return exerciseRow(e)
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
// A trainer must explicitly select work with a partner or a spotter.
const assisted = new Set(['f50', 'f51', 'f112', 'f116', 'pm198', 'pm200', 'pm259', 'pm285', 'pm301'])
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
  'pm288',
  'pm298',
  'pm303',
  'pm304',
])
export async function suggest(q: Brief, rules: Restriction[] = []): Promise<Suggestion | undefined> {
  const blocked = blockedExercises(catalog, rules)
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
    /\b(?:so|somente|apenas) (?:com )?(?:a |o |as |os )?(halter(?:es)?|barras?(?: hexagona(?:l|is)| fixas?(?: baixas?)?)?|paralelas?|polias?|maquinas?|elasticos?|kettlebells?|bancos?|bolas? (?:medicinais|medicinal|suicas?|de massagem)|caixas?|cordas?(?: de pular| nava(?:l|is)| de tracao)?|bast(?:ao|oes)|fitas? de suspensao|rolos?|trenos?)\b/,
  )?.[1]
  const root = (t: string) =>
    t
      .replace(/^(?:a |o |as |os )/, '')
      .trim()
      .replace(/^bastoes$/, 'bastao')
      .replace(/^barras? fixas?$/, 'barra fixa')
      .replace(/^barras? fixas? baixas?$/, 'barra fixa baixa')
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
    const required = requiredSupports(ex)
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
        !blocked.has(ex.id) &&
        kinds.includes(ex.kind) &&
        allowed(ex) &&
        q.available.some((t) => mainEquipment(ex) === t) &&
        !q.exclude.includes(ex.id) &&
        !assisted.has(ex.id) &&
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
    ...new Set(chosen.flatMap((e) => [mainEquipment(e), ...requiredSupports(e)])),
  ].join(' · ')
  return {
    block: draft,
    summary,
    alternatives: [...chosen, ...candidates.map((c) => c.ex)].map((e) => e.id),
  }
}
