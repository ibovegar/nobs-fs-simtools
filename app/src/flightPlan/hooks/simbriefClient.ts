// Fetches the pilot's latest SimBrief flight plan (SimBrief's public JSON feed, which allows
// requests from any origin). XMLHttpRequest, which the sim's Coherent browser has for certain.

import { parseSimbrief, type SimbriefResult, simbriefUrl } from '~/flightPlan/domain'

/** SimBrief answers in a second or two; past this it counts as unreachable. */
const TIMEOUT_MS = 15_000

export function fetchSimbriefPlan(pilotId: string): Promise<SimbriefResult> {
  return new Promise((resolve) => {
    const xhr = new XMLHttpRequest()
    let settled = false
    const finish = (result: SimbriefResult) => {
      if (settled) return
      settled = true
      clearTimeout(timer)
      resolve(result)
    }
    const timer = setTimeout(() => {
      xhr.abort()
      finish({ ok: false, error: 'SimBrief did not answer' })
    }, TIMEOUT_MS)
    xhr.onreadystatechange = () => {
      if (xhr.readyState !== 4) return
      let json: unknown
      try {
        json = JSON.parse(xhr.responseText)
      } catch {
        finish({
          ok: false,
          error: xhr.status ? `SimBrief: HTTP ${xhr.status}` : 'SimBrief unreachable',
        })
        return
      }
      // An error (e.g. an unknown Pilot ID) comes as HTTP 400 with its reason in the JSON.
      finish(parseSimbrief(json))
    }
    xhr.onerror = () => finish({ ok: false, error: 'SimBrief unreachable' })
    xhr.open('GET', simbriefUrl(pilotId), true)
    xhr.send()
  })
}

/** The last SimBrief fetch, by Pilot ID: shared by everything that needs the plan. */
let latest: { pilotId: string; result: Promise<SimbriefResult> } | undefined

/**
 * The pilot's latest SimBrief plan, fetched once a sim session and shared (the route loader
 * and Info's airport field ask the same request); `refresh` fetches it again (Reload).
 */
export function latestSimbriefPlan(pilotId: string, refresh = false): Promise<SimbriefResult> {
  if (refresh || !latest || latest.pilotId !== pilotId) {
    latest = { pilotId, result: fetchSimbriefPlan(pilotId) }
  }
  return latest.result
}
