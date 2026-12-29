import type { Workspace } from './model.ts'

// Object order can change when the server validates a draft. Array order is
// significant, and undefined fields are omitted from the JSON sent to it.
function json(value: unknown) {
  return JSON.stringify(value, (_key, v) =>
    v && typeof v === 'object' && !Array.isArray(v)
      ? Object.fromEntries(
          Object.keys(v)
            .sort()
            .map((key) => [key, v[key]]),
        )
      : v,
  )
}
const same = (a: unknown, b: unknown) => a === b || json(a) === json(b)
const withoutInvoices = (data: Workspace) => ({
  ...data,
  students: data.students.map(({ invoices: _invoices, ...student }) => student),
})

// Every other part of the remote workspace must still match our saved base.
// Only copy invoices by student ID. A draft may have reordered the roster.
export function invoiceUpdate(base: Workspace, remote: Workspace) {
  const original = new Map(base.students.map((s) => [s.id, s.invoices]))
  const changed = remote.students.filter((s) => !same(original.get(s.id), s.invoices))
  if (!changed.length || !same(withoutInvoices(base), withoutInvoices(remote))) return
  const incoming = new Map(changed.map((s) => [s.id, s.invoices]))
  const required = remote.students.filter((s) => s.invoices?.length || original.get(s.id)?.length)
  return (draft: Workspace): Workspace | undefined => {
    const present = new Set<string>()
    const students = []
    for (const s of draft.students) {
      if (!same(original.get(s.id), s.invoices)) return
      present.add(s.id)
      students.push(incoming.has(s.id) ? { ...s, invoices: incoming.get(s.id) } : s)
    }
    // Undo must never drop a student whose account now carries an invoice.
    if (required.some((s) => !present.has(s.id))) return
    return { ...draft, students }
  }
}
