import type { EventEmitter } from 'node:events'

type ResponseEvents = Pick<EventEmitter, 'once' | 'off'> & { statusCode: number }
const blank = () => ({ completed: 0, clientError: 0, serverError: 0, interrupted: 0 })

// Process-wide response totals only. No request, path, account, payload or
// per-user dimension is accepted. Small windows are discarded at rotation.
export function operationalMetrics(
  setting: string | undefined,
  emit: (entry: string) => void = console.info,
) {
  const enabled = setting === '1'
  let counts = blank()
  function observe(response: ResponseEvents) {
    if (!enabled) return
    function finished() {
      response.off('close', interrupted)
      if (response.statusCode >= 500) counts.serverError++
      else if (response.statusCode >= 400) counts.clientError++
      else counts.completed++
    }
    function interrupted() {
      response.off('finish', finished)
      counts.interrupted++
    }
    response.once('finish', finished)
    response.once('close', interrupted)
  }
  function report() {
    const api = counts
    counts = blank()
    if (enabled && Object.values(api).reduce((n, v) => n + v, 0) >= 10) emit(JSON.stringify({ api }))
  }
  return { enabled, observe, report }
}
