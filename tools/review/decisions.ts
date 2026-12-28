// Shared by the fully offline reviewer and the import command.
export const reviewFormat = 'personalmax-revisao-1'
export type Role = 'coach' | 'rights'
export type Opinion = {
  id: string
  role: Role
  decision: 'approved' | 'changes'
  signature: string
  by: string
  date: string
  note: string
}
type Source = {
  id: string
  signature: string
  returned?: Partial<Record<Role, { signature: string }>>
}

export const quantity = (n: number, singular: string, plural: string) =>
  n + ' ' + (n === 1 ? singular : plural)

export const today = () => new Date().toISOString().slice(0, 10)

export function validDate(date: unknown): date is string {
  if (typeof date !== 'string' || !/^\d{4}-\d\d-\d\d$/.test(date) || date > today()) return false
  const parsed = new Date(date)
  return Number.isFinite(parsed.getTime()) && parsed.toISOString().slice(0, 10) === date
}
export function validReviewer(code: unknown): code is string {
  return (
    typeof code === 'string' &&
    code === code.trim() &&
    /^[\p{L}\p{N}][\p{L}\p{M}\p{N} _./-]{1,63}$/u.test(code)
  )
}
export function titleKey(id: string, role: Role) {
  return role + '/' + id
}
export function keyOf(opinion: Opinion) {
  return titleKey(opinion.id, opinion.role)
}

function hasFields(value: unknown, fields: string): value is Record<string, unknown> {
  return (
    !!value &&
    typeof value === 'object' &&
    !Array.isArray(value) &&
    Object.keys(value).sort().join(',') === fields
  )
}
export function parseReport(data: unknown, source: Source[]): Opinion[] {
  if (
    !hasFields(data, 'format,opinions') ||
    data.format !== reviewFormat ||
    !Array.isArray(data.opinions) ||
    !data.opinions.length ||
    data.opinions.length > source.length * 2
  ) {
    throw Error('Escolha um arquivo JSON de pareceres desta biblioteca.')
  }
  const versions = new Map(source.map((item) => [item.id, item]))
  const seen = new Set<string>()
  return data.opinions.map((input: unknown, index: number) => {
    if (
      !hasFields(input, 'by,date,decision,id,note,role,signature') ||
      typeof input.id !== 'string' ||
      !validReviewer(input.by) ||
      !validDate(input.date) ||
      (input.role !== 'coach' && input.role !== 'rights') ||
      (input.decision !== 'approved' && input.decision !== 'changes') ||
      typeof input.note !== 'string' ||
      input.note.length > 1000 ||
      (input.decision === 'changes' && !input.note.trim())
    ) {
      throw Error('Confira os dados do parecer ' + (index + 1) + '.')
    }
    const { id, role, by, date, signature, decision, note } = input
    const item = versions.get(id)
    if (typeof signature !== 'string' || !/^[a-f0-9]{64}$/.test(signature) || item?.signature !== signature)
      throw Error('Exercício ausente ou versão desatualizada em ' + id.slice(0, 32) + '.')
    if (decision === 'approved' && item.returned?.[role]?.signature === signature)
      throw Error('Há um pedido de ajuste para esta versão de ' + id + '. Reavalie o conteúdo corrigido.')
    const key = titleKey(id, role)
    if (seen.has(key)) throw Error('Parecer repetido para ' + id + '.')
    seen.add(key)
    return { id, role, by, date, signature, decision, note }
  })
}

export function mergeReviews(current: Opinion[], incoming: Opinion[]) {
  const all = new Map(current.map((row) => [keyOf(row), row]))
  for (const next of incoming) {
    const key = keyOf(next)
    const prior = all.get(key)
    if (prior && (Object.keys(prior) as (keyof Opinion)[]).some((k) => prior[k] !== next[k]))
      throw Error(
        'Já existe outro parecer para ' +
          next.id +
          ' nesta função. Confira os dois registros antes de juntar os arquivos.',
      )
    all.set(key, next)
  }
  return [...all.values()]
}
