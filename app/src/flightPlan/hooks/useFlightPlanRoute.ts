import { useEffect, useRef, useState } from 'react'
import { errorMessage, logLine } from '~/diagnostics'
import {
  buildRoute,
  collectRouteFixes,
  fixesToLoad,
  hasDestination,
  icaoKey,
  isSamePlan,
  type PlanRoute,
  planCruiseFt,
  type RouteWaypoint,
} from '~/flightPlan/domain'
import { useSettings } from '~/providers'
import { type NavDataSession, type NavFlightPlanRoute, useNavData } from '~/sim'
import { latestSimbriefPlan } from './simbriefClient'

export interface LoadedRoute {
  /** Where the plan came from: the sim, or (the sim having none) the pilot's SimBrief. */
  source: 'sim' | 'simbrief'
  plan: PlanRoute
  waypoints: RouteWaypoint[]
  totalNm: number
  /** The plan's cruise altitude; undefined when it has none. */
  cruiseFt: number | undefined
  missingFixes: string[]
  missingProcedures: string[]
}

export type RouteState =
  | { status: 'unavailable' } // no sim: nothing to read the flight plan from
  | { status: 'loading' }
  // the sim has no flight plan (and SimBrief none, or why it gave none: `simbriefError`)
  | { status: 'none'; simbriefError?: string }
  | { status: 'unresolved' } // a plan, but the sim gave too few of its airports and fixes
  | { status: 'ready'; route: LoadedRoute }

/** Loads the airports and fixes a plan needs from the sim and builds the route. */
async function resolveRoute(
  session: NavDataSession,
  plan: PlanRoute,
  source: LoadedRoute['source'],
): Promise<LoadedRoute> {
  let started = Date.now()
  const [departure, destination] = await Promise.all([
    plan.departureAirport?.ident ? session.loadAirport(plan.departureAirport) : null,
    plan.destinationAirport?.ident ? session.loadAirport(plan.destinationAirport) : null,
  ])
  logLine(
    `airports loaded (${Date.now() - started} ms): departure ${departure ? 'ok' : 'missing'}, destination ${destination ? 'ok' : 'missing'}`,
  )
  const { fixes, missingProcedures } = collectRouteFixes(plan, departure, destination)

  const icaos = fixesToLoad(fixes)
  started = Date.now()
  const facilities = await Promise.all(icaos.map((icao) => session.loadFacility(icao)))
  const found = facilities.filter(Boolean).length
  logLine(
    `${fixes.length} route fixes; ${found} of ${icaos.length} facilities loaded (${Date.now() - started} ms)`,
  )
  const positions = new Map(icaos.map((icao, i) => [icaoKey(icao), facilities[i]]))
  const built = buildRoute(fixes, (icao) => {
    const facility = positions.get(icaoKey(icao))
    return facility ? { lat: facility.lat, lon: facility.lon } : undefined
  })
  logLine(
    `route built: ${built.waypoints.length} waypoints, ${Math.round(built.totalNm)} nm, cruise ${planCruiseFt(plan) ?? 'none'} ft, missing: ${[...missingProcedures, ...built.missingFixes].join(', ') || 'none'}`,
  )

  return {
    source,
    plan,
    waypoints: built.waypoints,
    totalNm: built.totalNm,
    cruiseFt: planCruiseFt(plan),
    missingFixes: built.missingFixes,
    missingProcedures,
  }
}

/**
 * The last route loaded, kept for the whole sim session (outside React, so it survives tab
 * switches and closing the panel; a few KB, no work while idle). Reopening the tab shows it
 * at once instead of a loader.
 */
let cache: { plan: NavFlightPlanRoute | null; state: RouteState } | undefined
/**
 * The last SimBrief plan built (the fallback when the sim has none), by Pilot ID: fetched
 * once per sim session, again on Reload or for another Pilot ID.
 */
let simbriefCache: { pilotId: string; state: RouteState } | undefined

/**
 * The sim's flight plan (EFB / World Map) as a positioned route with procedure limits; when
 * the sim has none (or one without a destination, or one it can't resolve) and the pilot has
 * set a SimBrief Pilot ID, their latest SimBrief plan
 * (fetched once a sim session, again on Reload; its fixes as positions, no procedures).
 * Loaded the first time it's needed and cached. On later visits the cached route shows at
 * once, and the plan is read again in the background (one request, no loader) in case it
 * was changed while the panel was closed; airports and fixes are only loaded again when it
 * did. While open, the sim's change events load it again in full, as does `reload`. Nothing
 * is polled.
 */
export function useFlightPlanRoute(
  /** Off: nothing is read or loaded (e.g. while a page doesn't show the route). */
  enabled = true,
) {
  const session = useNavData()
  // The fallback when the sim has no flight plan: the pilot's latest SimBrief plan.
  const pilotId = useSettings().settings.simbriefPilotId
  const [state, setState] = useState<RouteState>(() => cache?.state ?? { status: 'loading' })
  // Reads the plan again; set by the effect for the open session. `force` skips the cache.
  const readAgain = useRef<(force: boolean) => void>(undefined)

  useEffect(() => {
    if (!session || !enabled) return
    let cancelled = false
    let generation = 0

    const publish = (plan: NavFlightPlanRoute | null, next: RouteState) => {
      cache = { plan, state: next }
      setState(next)
    }

    // No plan in the sim: SimBrief's, fetched once a session (again on Reload).
    const loadSimbrief = async (mine: number, force: boolean) => {
      if (!pilotId) {
        publish(null, { status: 'none' })
        return
      }
      if (!force && simbriefCache?.pilotId === pilotId) {
        publish(null, simbriefCache.state)
        return
      }
      setState((prev) => (prev.status === 'ready' ? prev : { status: 'loading' }))
      logLine('no flight plan in the sim: fetching the SimBrief plan')
      const result = await latestSimbriefPlan(pilotId, force)
      if (cancelled || mine !== generation) return
      let next: RouteState
      if (!result.ok) {
        logLine(`SimBrief: ${result.error}`)
        next = { status: 'none', simbriefError: result.error }
      } else {
        try {
          const route = await resolveRoute(session, result.plan, 'simbrief')
          if (cancelled || mine !== generation) return
          next = route.waypoints.length < 2 ? { status: 'unresolved' } : { status: 'ready', route }
        } catch (error) {
          logLine(`building the SimBrief route failed: ${errorMessage(error)}`)
          next = { status: 'none', simbriefError: 'Its route could not be built' }
        }
      }
      simbriefCache = { pilotId, state: next }
      publish(null, next)
    }

    const load = async (plan: NavFlightPlanRoute | null, force = false) => {
      const mine = ++generation
      // No plan, or only the airport you start at (MSFS puts it there): SimBrief's.
      if (!plan || !hasDestination(plan)) {
        if (plan) logLine("the sim's flight plan has no destination")
        await loadSimbrief(mine, force)
        return
      }
      if (!force && cache?.plan && cache.state.status === 'ready' && isSamePlan(cache.plan, plan)) {
        setState(cache.state)
        return
      }
      // Keep showing the old route while a changed one loads.
      setState((prev) => (prev.status === 'ready' ? prev : { status: 'loading' }))
      try {
        const route = await resolveRoute(session, plan, 'sim')
        if (cancelled || mine !== generation) return
        // Not cached as the plan: the next visit or Reload asks the sim again. A plan the
        // sim can't resolve falls back to SimBrief's when the pilot has one.
        if (route.waypoints.length >= 2) publish(plan, { status: 'ready', route })
        else if (pilotId) await loadSimbrief(mine, force)
        else publish(null, { status: 'unresolved' })
      } catch (error) {
        logLine(`building the route failed: ${errorMessage(error)}`)
        if (!cancelled && mine === generation) publish(null, { status: 'none' })
      }
    }

    const read = (force: boolean) => {
      void session.getFlightPlan().then((plan) => {
        if (!cancelled) void load(plan, force)
      })
    }
    read(false)
    readAgain.current = read
    const unsubscribe = session.onFlightPlanChanged((plan) => void load(plan, true))
    return () => {
      cancelled = true
      readAgain.current = undefined
      unsubscribe()
    }
  }, [session, enabled, pilotId])

  return {
    state: session === null ? ({ status: 'unavailable' } as const) : state,
    reload: () => {
      setState({ status: 'loading' })
      readAgain.current?.(true)
    },
  }
}
