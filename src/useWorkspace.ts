import { useState, useRef, useEffect } from 'react'
import type { Home, Workspace } from './model'
import { api, errorMessage } from './common'

export function useWorkspace(initial: Home) {
  const [home, setHome] = useState(initial),
    [data, setData] = useState(initial.data)
  const [status, setStatus] = useState('Salvo'),
    [error, setError] = useState('')
  const latest = useRef(data),
    persisted = useRef(data),
    revision = useRef(initial.revision),
    running = useRef<Promise<void> | null>(null)
  const back = useRef<Workspace[]>([]),
    forward = useRef<Workspace[]>([])
  const last = useRef({ key: '', time: 0 })
  function change(next: Workspace, key = '') {
    if (!key || key !== last.current.key || Date.now() - last.current.time > 800)
      back.current = [...back.current.slice(-39), latest.current]
    last.current = { key, time: Date.now() }
    forward.current = []
    latest.current = next
    setData(next)
    setStatus('Salvando…')
  }
  function travel(redo = false) {
    const entry = (redo ? forward : back).current.pop()
    if (!entry) return
    ;(redo ? back : forward).current.push(latest.current)
    last.current.key = ''
    latest.current = entry
    setData(entry)
    setStatus('Salvando…')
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
  async function refresh() {
    const updated = await api<Home>('workspace')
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
          setError('Há alterações em outra aba ou pela equipe. Recarregue antes de continuar.')
        }
      }
      setHome(updated)
    } else setError('A sessão mudou. Recarregue a página antes de editar.')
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
