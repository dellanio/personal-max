import { useState, useRef, useEffect } from 'react'
import type { Home, Workspace } from './model'
import type { StudentRemoval } from './billingModel'
import { api, errorMessage, HttpError } from './common'
import { invoiceUpdate } from './workspaceInvoices'

export class WorkspaceChanged extends Error {}
type Selection = { student: string; before: [number, number]; after: [number, number] }
type HistoryEntry = { data: Workspace; selection?: Selection }

export function useWorkspace(initial: Home) {
  const [home, setHome] = useState(initial),
    [data, setData] = useState(initial.data)
  const [status, setStatus] = useState('Salvo'),
    [error, setError] = useState('')
  const latest = useRef(data),
    persisted = useRef(data),
    revision = useRef(initial.revision),
    running = useRef<Promise<void> | null>(null)
  const back = useRef<HistoryEntry[]>([]),
    forward = useRef<HistoryEntry[]>([])
  const last = useRef({ key: '', time: 0 })
  const reads = useRef({ started: 0, applied: 0 })
  function change(next: Workspace, key = '', selection?: Selection) {
    if (!key || key !== last.current.key || Date.now() - last.current.time > 800)
      back.current = [...back.current.slice(-39), { data: latest.current, selection }]
    last.current = { key, time: Date.now() }
    forward.current = []
    latest.current = next
    setData(next)
    setStatus('Salvando…')
  }
  function travel(redo = false) {
    const entry = (redo ? forward : back).current.pop()
    if (!entry) return
    ;(redo ? back : forward).current.push({ data: latest.current, selection: entry.selection })
    last.current.key = ''
    latest.current = entry.data
    setData(entry.data)
    setStatus('Salvando…')
    return entry.selection
  }
  async function readWorkspace() {
    const request = ++reads.current.started
    const updated = await api<Home | null>('workspace')
    if (request < reads.current.applied) return
    reads.current.applied = request
    return updated
  }
  function reconcileInvoices(updated: Home, sent?: Workspace) {
    if (updated.workspaceId !== initial.workspaceId || updated.revision <= revision.current) return false
    const apply = invoiceUpdate(persisted.current, updated.data)
    if (!apply || (sent && sent !== latest.current && !apply(sent))) return false
    const draft = latest.current === persisted.current ? updated.data : apply(latest.current)
    if (!draft) return false
    // Keep the contiguous safe part of each stack, including selection metadata.
    for (const stack of [back.current, forward.current]) {
      for (let i = stack.length - 1; i >= 0; i--) {
        const next = apply(stack[i].data)
        if (!next) {
          stack.splice(0, i + 1)
          break
        }
        stack[i] = { ...stack[i], data: next }
      }
    }
    revision.current = updated.revision
    persisted.current = updated.data
    latest.current = draft
    setData(draft)
    setError('')
    return true
  }
  async function write(sent: Workspace, studentRemoval?: StudentRemoval) {
    const result = await api(
      'workspace',
      { data: sent, revision: revision.current, workspaceId: initial.workspaceId, studentRemoval },
      'PUT',
    )
    revision.current = result.revision
    if (result.incompatible) setHome((h) => ({ ...h, incompatible: result.incompatible }))
    persisted.current = sent
    setError('')
  }
  async function saveDraft() {
    const sent = latest.current
    try {
      await write(sent)
    } catch (e) {
      if (!(e instanceof HttpError) || e.status !== 409) throw e
      const remote = await readWorkspace()
      if (!remote || !reconcileInvoices(remote, sent)) throw e
      setHome(remote)
      // One retry, using edits typed while the first save or read was pending.
      await write(latest.current)
    }
  }
  async function flush(): Promise<number> {
    while (persisted.current !== latest.current) {
      if (!running.current) {
        running.current = saveDraft()
          .catch((e) => {
            setStatus('Falha ao salvar')
            setError(errorMessage(e))
            throw e
          })
          .finally(() => {
            running.current = null
          })
      }
      await running.current
    }
    setStatus('Salvo')
    return revision.current
  }
  useEffect(() => {
    const t = setTimeout(() => flush().catch(() => {}), 280)
    return () => clearTimeout(t)
  }, [data])
  useEffect(() => {
    const leave = (e: BeforeUnloadEvent) => {
      if (latest.current !== persisted.current) {
        e.preventDefault()
        e.returnValue = true
      }
    }
    const sync = () => {
      if (document.hidden) flush().catch(() => {})
    }
    const resume = () => flush().catch(() => {})
    addEventListener('beforeunload', leave)
    document.addEventListener('visibilitychange', sync)
    addEventListener('online', resume)
    return () => {
      removeEventListener('beforeunload', leave)
      document.removeEventListener('visibilitychange', sync)
      removeEventListener('online', resume)
    }
  }, [])
  async function loadWorkspace(requireCurrent: boolean): Promise<void> {
    function stale(message: string) {
      setError(message)
      if (requireCurrent) throw new WorkspaceChanged(message)
    }
    const updated = await readWorkspace()
    // Links and exclusions change independently of the editor revision. Never roll back a
    // newer read. A dialog requiring confirmation must still check for workspace conflicts.
    if (updated === undefined) {
      if (requireCurrent) await loadWorkspace(true)
      return
    }
    if (updated?.workspaceId === initial.workspaceId) {
      if (updated.revision > revision.current) {
        const available = !running.current && !document.querySelector('dialog[open]')
        if (available && reconcileInvoices(updated)) {
          setHome(updated)
          return
        }
        if (
          available &&
          latest.current === persisted.current &&
          !document.querySelector('.workout input:focus, .workout textarea:focus')
        ) {
          revision.current = updated.revision
          latest.current = persisted.current = updated.data
          back.current = []
          forward.current = []
          setData(updated.data)
          setError('')
        } else {
          stale('Há alterações em outra aba ou pela equipe. Recarregue antes de continuar.')
        }
      }
      setHome(updated)
    } else stale('A sessão mudou. Recarregue a página antes de editar.')
  }
  const refresh = () => loadWorkspace(false)
  async function refreshCurrent() {
    await flush()
    await loadWorkspace(true)
  }
  useEffect(() => {
    const reload = () => refresh().catch(() => {})
    addEventListener('focus', reload)
    return () => removeEventListener('focus', reload)
  }, [])
  // Keep payment and branding operations outside the keyboard undo stack.
  async function commit(next: Workspace, studentRemoval?: StudentRemoval) {
    const before = latest.current
    await flush()
    if (before !== latest.current) {
      const merged = invoiceUpdate(before, latest.current)?.(next)
      if (!merged) throw new HttpError(409, 'Os dados mudaram. Confira a operação antes de salvar.')
      next = merged
    }
    await write(next, studentRemoval)
    back.current = []
    forward.current = []
    latest.current = next
    setData(next)
  }
  return {
    commit,
    home,
    data,
    change,
    flush,
    refresh,
    refreshCurrent,
    status,
    error,
    travel,
    canUndo: !!back.current.length,
    canRedo: !!forward.current.length,
    resetHistory: () => {
      back.current = []
      forward.current = []
    },
  }
}
