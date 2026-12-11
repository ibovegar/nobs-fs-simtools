// Talks to the Nobs CursorCloak app on this PC (http://127.0.0.1:47815). XMLHttpRequest, which
// the sim's Coherent browser has for certain. Bodies are sent as text/plain, so the browser
// needs no CORS preflight.

import { CURSOR_CLOAK_URL } from '~/pages/Mouse/domain'

/** A request that hasn't answered in this long counts as "the app isn't there". */
const TIMEOUT_MS = 1500

export function cloakRequest(
  method: 'GET' | 'POST',
  path: string,
  body?: unknown,
): Promise<unknown> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest()
    let settled = false
    const timer = setTimeout(() => {
      if (settled) return
      settled = true
      xhr.abort()
      reject(new Error('timeout'))
    }, TIMEOUT_MS)
    const finish = (error?: Error, value?: unknown) => {
      if (settled) return
      settled = true
      clearTimeout(timer)
      if (error) reject(error)
      else resolve(value)
    }
    xhr.onreadystatechange = () => {
      if (xhr.readyState !== 4) return
      if (xhr.status < 200 || xhr.status >= 300) {
        finish(new Error(`HTTP ${xhr.status}`))
        return
      }
      try {
        finish(undefined, JSON.parse(xhr.responseText))
      } catch {
        finish(new Error('not JSON'))
      }
    }
    xhr.onerror = () => finish(new Error('unreachable'))
    xhr.open(method, CURSOR_CLOAK_URL + path, true)
    if (body === undefined) {
      xhr.send()
    } else {
      xhr.setRequestHeader('Content-Type', 'text/plain')
      xhr.send(JSON.stringify(body))
    }
  })
}
