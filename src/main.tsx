import { createRoot } from 'react-dom/client'
import '@fontsource-variable/inter'
import '@fontsource-variable/manrope'
import './common.css'
import { useState, useEffect, lazy, Suspense } from 'react'
import { api, Brand, errorMessage } from './common'
import type { Home } from './model'
const Trainer = lazy(() => import('./Trainer'))
const Student = lazy(() => import('./Student'))
const Portal = lazy(() => import('./Portal'))
const portal = /^\/portal\/?$/.test(location.pathname)
const token = location.pathname.match(/^\/t\/(?:[a-z0-9-]+\/)?([\w-]{32})\/?$/)?.[1]
const loading = (
  <div className="splash">
    <Brand />
    <div className="loading" />
  </div>
)
function Start() {
  const [home, setHome] = useState<Home>(),
    [error, setError] = useState('')
  useEffect(() => {
    if (token || portal) return
    api<Home | null>('workspace')
      .then(async (current) => {
        if (current) return current
        await api('demo', {})
        return api<Home>('workspace')
      })
      .then(setHome)
      .catch((e) => setError(errorMessage(e)))
  }, [])
  return (
    <Suspense fallback={loading}>
      {portal ? (
        <Portal />
      ) : token ? (
        <Student token={token} />
      ) : home ? (
        <Trainer initial={home} />
      ) : error ? (
        <div className="splash">
          {error}
          <button className="primary" onClick={() => location.reload()}>
            Recarregar
          </button>
        </div>
      ) : (
        loading
      )}
    </Suspense>
  )
}
createRoot(document.getElementById('root')!).render(<Start />)
if ('serviceWorker' in navigator && import.meta.env.PROD)
  navigator.serviceWorker.register('/sw.js').catch(() => {})
