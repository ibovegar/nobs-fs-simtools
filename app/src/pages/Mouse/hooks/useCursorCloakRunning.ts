import { useEffect, useState } from 'react'
import { parseCloakStatus } from '~/pages/Mouse/domain'
import { cloakRequest } from './cloakClient'

/** How often to look for the app while the panel is open. */
const PROBE_INTERVAL_MS = 5000

/**
 * The last answer, kept for the session: reopening the panel shows the Mouse tab at once
 * (no flash of another page while the first probe is on its way).
 */
let lastKnown = false

/**
 * Is the Nobs CursorCloak app running on this PC? App shows the Mouse tab only then. Asks
 * every 5 s while `active` (the panel is open), never while it is closed.
 */
export function useCursorCloakRunning(active: boolean): boolean {
  const [running, setRunning] = useState(lastKnown)

  useEffect(() => {
    if (!active) return
    let alive = true
    let timer: ReturnType<typeof setTimeout> | undefined
    const settle = (next: boolean) => {
      if (!alive) return
      lastKnown = next
      setRunning(next)
      timer = setTimeout(probe, PROBE_INTERVAL_MS)
    }
    const probe = () => {
      cloakRequest('GET', '/api/status')
        .then((json) => settle(parseCloakStatus(json) !== undefined))
        .catch(() => settle(false))
    }
    probe()
    return () => {
      alive = false
      if (timer) clearTimeout(timer)
    }
  }, [active])

  return running
}
