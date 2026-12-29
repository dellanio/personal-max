import { useState, useRef, useEffect } from 'react'
import type { Home, Workspace } from './model'
import { api, errorMessage } from './common'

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
  async function flush(): Promise<number> {
    while (persisted.current !== latest.current) {
      if (!running.current) {
        const sent = latest.current
        running.current = api(
          'workspace',
          { data: sent, revision: revision.current, workspaceId: initial.workspaceId },
          'PUT',
        )
          .then((r) => {
            revision.current = r.revision
            if (r.incompatible) setHome((h) => ({ ...h, incompatible: r.incompatible }))
            persisted.current = sent
            setError('')
          })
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
    const request = ++reads.current.started
    const updated = await api<Home | null>('workspace')
    // Links and exclusions change independently of the editor revision. Never roll back a
    // newer read. A dialog requiring confirmation must still check for workspace conflicts.
    if (request < reads.current.applied) {
      if (requireCurrent) await loadWorkspace(true)
      return
    }
    reads.current.applied = request
    if (updated?.workspaceId === initial.workspaceId) {
      if (updated.revision > revision.current) {
        if (
          latest.current === persisted.current &&
          !running.current &&
          !document.querySelector('dialog[open], .workout input:focus, .workout textarea:focus')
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
  async function commit(next: Workspace) {
    const version = await flush()
    const result = await api(
      'workspace',
      { data: next, revision: version, workspaceId: initial.workspaceId },
      'PUT',
    )
    back.current = []
    forward.current = []
    revision.current = result.revision
    if (result.incompatible) setHome((h) => ({ ...h, incompatible: result.incompatible }))
    latest.current = next
    persisted.current = next
    setData(next)
    setError('')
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
