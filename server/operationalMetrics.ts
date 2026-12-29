import type { EventEmitter } from 'node:events'
import type { RequestHandler } from 'express'

type ResponseEvents = Pick<EventEmitter, 'once' | 'off'> & { statusCode: number }
const blank = () => ({ completed: 0, clientError: 0, serverError: 0, interrupted: 0 })

// Filter at the HTTP boundary. The counter receives only response events.
export function apiMetrics(observe: (response: ResponseEvents) => void): RequestHandler {
  return ({ path }, res, next) => {
    if (path.startsWith('/api/') && path !== '/api/health' && path !== '/api/health/') observe(res)
    next()
  }
}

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
