import { useEffect, useRef, useState } from 'react'
import { logLine } from '~/diagnostics'
import {
  type CloakConnection,
  type CloakSettings,
  type CloakStatus,
  parseCloakStatus,
  withSettings,
} from '~/pages/Mouse/domain'
import { cloakRequest } from './cloakClient'

/**
 * Asked this often while the app answers: the diagram's trail moves at this rate.
 * Every 2 s while it doesn't (to notice it starting).
 */
const LIVE_INTERVAL_MS = 100
const OFFLINE_INTERVAL_MS = 2000

/**
 * The Nobs CursorCloak app: is it running (the connected indicator), its status and settings,
 * and changing them. Polls only while the page is shown (the page unmounts when the panel
 * closes or another tab opens): one small request at a time, the next only after the answer.
 * A change shows at once and is sent; an answer to a poll sent before it is ignored, so the
 * value never jumps back.
 */
export function useCursorCloak() {
  const [connection, setConnection] = useState<CloakConnection>('connecting')
  const [status, setStatus] = useState<CloakStatus | undefined>(undefined)
  /** Bumped by every change: a poll started before it is stale. */
  const writes = useRef(0)
  const lastJson = useRef('')

  useEffect(() => {
    let alive = true
    let timer: ReturnType<typeof setTimeout> | undefined
    let wasConnected = false

    const poll = () => {
      const writesAtStart = writes.current
      cloakRequest('GET', '/api/status')
        .then((json) => {
          if (!alive) return
          const next = parseCloakStatus(json)
          if (!next) throw new Error('not CursorCloak')
          if (!wasConnected) logLine(`CursorCloak ${next.version} connected`)
          wasConnected = true
          setConnection('connected')
          // Re-render only when something changed (a still mouse sends the same answer).
          const text = JSON.stringify(next)
          if (writesAtStart === writes.current && text !== lastJson.current) {
            lastJson.current = text
            setStatus(next)
          }
          timer = setTimeout(poll, LIVE_INTERVAL_MS)
        })
        .catch(() => {
          if (!alive) return
          if (wasConnected) logLine('CursorCloak not answering')
          wasConnected = false
          setConnection('offline')
          timer = setTimeout(poll, OFFLINE_INTERVAL_MS)
        })
    }

    poll()
    return () => {
      alive = false
      if (timer) clearTimeout(timer)
    }
  }, [])

  const send = (path: string, body?: unknown) => {
    writes.current++
    cloakRequest('POST', path, body)
      .then((json) => {
        const next = parseCloakStatus(json)
        if (next) {
          lastJson.current = JSON.stringify(next)
          setStatus(next)
        }
      })
      .catch(() => setConnection('offline'))
  }

  const updateSettings = (patch: Partial<CloakSettings>) => {
    setStatus((prev) => prev && withSettings(prev, patch))
    send('/api/settings', patch)
  }

  const calibrate = () => send('/api/calibrate')

  /** Turn the mouse off (the app does only when it may be) or back on. */
  const setMouseOff = (off: boolean) => send('/api/mouse', { off })

  /** The next button pressed on a game controller (within 10 s) becomes the wake button. */
  const pickWakeButton = () => send('/api/wake-button/pick')

  return { connection, status, updateSettings, calibrate, setMouseOff, pickWakeButton }
}
