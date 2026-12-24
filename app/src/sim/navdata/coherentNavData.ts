import { logLine } from '~/diagnostics'
import { getRegisterViewListener, translateSimText } from '../simGlobals'
import {
  facilityIcao,
  hasCruiseAltitude,
  icaoKey,
  isEmptyRoute,
  parseIcaoString,
  sameRouteAirports,
} from './icao'
import { cleanMetar } from './metar'
import type { NavData, NavDataSession } from './NavData'
import type {
  NavAirport,
  NavAirportSummary,
  NavFacility,
  NavFlightPlanRoute,
  NavIcao,
  NavMetar,
} from './navTypes'

// MSFS 2024 SDK: JS_LISTENER_PLANNEDROUTE and JS_LISTENER_FACILITY (LOAD_*_FROM_STRUCT,
// answered by a Send* event). Mirrors how Microsoft's msfs-avionics-mirror
// FlightPlanRouteManager and FacilityLoader use them.
//
// The sim keeps several routes. The EFB's saved route (GET_EFB_ROUTE / EfbRouteUpdated) can
// be empty while the avionics have a plan: the EFB's "Send to avionics" goes to them
// directly (AvionicsRouteSync), and "Send to ATC" files a separate ATC route
// (GET_ATC_ROUTE). So the plan is read from the avionics first (REQUEST_AVIONICS_ROUTE,
// answered by AvionicsRouteRequestResponse when an avionics package replies), then the
// EFB, then ATC.

/**
 * Airport data to load: approaches | departures | arrivals | frequencies | runways (SDK
 * AirportFacilityDataFlags). Frequencies too: without them the runways come without their
 * ILS / localizer frequencies (Microsoft's Garmin maps load Frequencies | Runways to draw
 * localizers).
 */
const AIRPORT_DATA_FLAGS = 1 | 2 | 4 | 8 | 64
/** A summary: the runways only (for the longest runway's length). */
const SUMMARY_DATA_FLAGS = 64

/** The longest of an airport's runways, metres; undefined without runways. */
function longestRunwayM(runways: readonly { length?: number }[] | undefined) {
  let longest = 0
  for (const r of runways ?? []) longest = Math.max(longest, r.length ?? 0)
  return longest > 0 ? longest : undefined
}

const LOAD_CALLS: Record<string, string> = {
  A: 'LOAD_AIRPORT_FROM_STRUCT',
  V: 'LOAD_VOR_FROM_STRUCT',
  N: 'LOAD_NDB_FROM_STRUCT',
  W: 'LOAD_INTERSECTION_FROM_STRUCT',
}
const FACILITY_EVENTS = ['SendAirport', 'SendIntersection', 'SendVor', 'SendNdb']

// Airport search, nearest airports and METARs, as msfs-sdk FacilityLoader calls them:
// SEARCH_BY_IDENT(_WITH_STRUCT) (ident, FacilitySearchType, max),
// START_NEAREST_SEARCH_SESSION(_WITH_STRUCT) (FacilitySearchType) → session id,
// SEARCH_NEAREST (session, lat, lon, radius m, max) → search id, answered by a
// NearestSearchCompleted(WithStruct) event with the airports added / removed since the
// session's last search, and GET_METAR_BY_IDENT (ident).

/** SDK FacilitySearchType.Airport. */
const SEARCH_AIRPORTS = 1
const METRES_PER_NM = 1852
const NEAREST_EVENTS = ['NearestSearchCompleted', 'NearestSearchCompletedWithStruct']

interface NearestResults {
  searchId: number
  added?: readonly unknown[]
  removed?: readonly unknown[]
}

/** A search result as a NavIcao: the 2024 struct, or the older 12-character string. */
function toIcao(value: unknown): NavIcao | undefined {
  if (typeof value === 'string') return parseIcaoString(value)
  if (!value || typeof value !== 'object') return undefined
  const v = value as Partial<NavIcao>
  if (typeof v.ident !== 'string') return undefined
  return {
    type: String(v.type ?? ''),
    region: String(v.region ?? ''),
    airport: String(v.airport ?? ''),
    ident: v.ident.trim(),
  }
}

/** Airport data to load: everything a route needs, or nothing but the name and position. */
type LoadKind = 'full' | 'summary'

/** Give up on a sim answer after this long (missing facility, listener never bound). */
const TIMEOUT_MS = 8000

/** Wait this long for the avionics to answer a route request (they may never). */
const AVIONICS_TIMEOUT_MS = 1500

/** After an empty route event made us read again, ignore further ones for this long. */
const REREAD_PAUSE_MS = 5000

/**
 * At most this many facility loads waiting on the sim at once. A flight plan asks for every
 * waypoint plus two full airports; sent in one go they can make the sim stutter (seen as a
 * motion rig pausing the first time SimTools opened in a flight).
 */
const MAX_FACILITY_LOADS = 3

interface Bound {
  listener: SimViewListener
  ready: Promise<boolean>
}

interface Pending {
  kind: LoadKind
  icao: NavIcao
  resolve: (facility: NavFacility | null) => void
  timer: ReturnType<typeof setTimeout>
}

interface BindOptions {
  /** Share one listener of this name per view. */
  singleton?: boolean
  /**
   * Wait this long after the sim says the listener is bound before using it. Microsoft's
   * FacilityLoader waits 2 s for JS_LISTENER_FACILITY: requests sent sooner get no answer.
   */
  settleMs?: number
}

function bind(name: string, options: BindOptions = {}): Bound | undefined {
  const { singleton = false, settleMs = 0 } = options
  const register = getRegisterViewListener()
  if (!register) return undefined
  try {
    let onReady: (ok: boolean) => void = () => {}
    const ready = new Promise<boolean>((resolve) => {
      onReady = resolve
    })
    const started = Date.now()
    const listener = register(
      name,
      () => {
        logLine(`${name} bound (${Date.now() - started} ms)`)
        setTimeout(() => onReady(true), settleMs)
      },
      singleton,
    )
    setTimeout(() => onReady(false), TIMEOUT_MS + settleMs)
    return { listener, ready }
  } catch {
    return undefined
  }
}

function withTimeout<T>(promise: Promise<T>, fallback: T, ms = TIMEOUT_MS): Promise<T> {
  return new Promise((resolve) => {
    const timer = setTimeout(() => resolve(fallback), ms)
    promise.then(
      (value) => {
        clearTimeout(timer)
        resolve(value)
      },
      () => {
        clearTimeout(timer)
        resolve(fallback)
      },
    )
  })
}

function describeIcao(icao: NavIcao) {
  return `${icao.type} ${icao.ident}${icao.airport ? ` (${icao.airport})` : ''}`
}

/** One line about a route for the log: what came back from the sim. */
function describeRoute(plan: NavFlightPlanRoute | null) {
  if (!plan) return 'none'
  const dep = plan.departureAirport?.ident || '?'
  const dest = plan.destinationAirport?.ident || '?'
  const procedures = [plan.departure, plan.arrival, plan.approach?.type].filter(Boolean)
  const named = procedures.length > 0 ? `, ${procedures.join(' / ')}` : ''
  const cruise = plan.cruiseAltitude
  const altitude = hasCruiseAltitude(plan)
    ? `, cruise ${cruise?.isFlightLevel ? 'FL' : ''}${cruise?.altitude}`
    : ', no cruise altitude'
  return `${dep} → ${dest}, ${plan.enroute?.length ?? 0} enroute legs${named}${altitude}`
}

/**
 * Same facility, ignoring the airport field (terminal fixes may come back without it). An
 * airport's ident is unique on its own: the route names it without a region, and the
 * answer may come back with one.
 */
function looseMatch(a: NavIcao, b: NavIcao) {
  if (a.type !== b.type || a.ident.trim() !== b.ident.trim()) return false
  return a.type === 'A' || a.region === b.region
}

let instance: NavData | undefined

/**
 * Reads the flight plan and navigation database through the sim's Coherent listeners.
 *
 * One instance per panel (the app may remount, e.g. once the sim's storage is ready). The
 * listeners are registered on the first `open()` and then kept, as Microsoft's own
 * FlightPlanRouteManager and FacilityLoader do: never unregistered. Unregistering a
 * listener while the sim still owes it an answer (a route or facility request in flight)
 * crashed the sim. A registered listener costs nothing while nobody calls it, so the
 * last `close()` only drops the subscribers.
 */
export function createCoherentNavData(): NavData {
  instance ??= buildCoherentNavData()
  return instance
}

function buildCoherentNavData(): NavData {
  let route: Bound | undefined
  let facility: Bound | undefined
  const routeSubscribers = new Set<(route: NavFlightPlanRoute | null) => void>()
  const pending = new Map<string, Pending>()
  const cache = new Map<string, Promise<NavFacility | null>>()

  // Avionics route requests waiting for their answer, by request id.
  const routeRequests = new Map<unknown, (route: NavFlightPlanRoute | null) => void>()

  // When an empty route event last made us read again. Reading asks the avionics for their
  // route, which may itself send a route event: without a pause the two could keep
  // triggering each other and flood the sim.
  let rereadAt = Number.NEGATIVE_INFINITY
  let rereading = false

  // The last cruise altitude seen for a plan. The avionics' copy of the route (read first,
  // and sent on every change) may come without one while the EFB's has it: it's filled in
  // from here, or from the EFB / ATC copy of the same plan.
  let knownCruise: NavFlightPlanRoute | undefined
  const withCruise = (plan: NavFlightPlanRoute): NavFlightPlanRoute => {
    if (hasCruiseAltitude(plan)) {
      knownCruise = plan
      return plan
    }
    if (knownCruise && sameRouteAirports(plan, knownCruise)) {
      logLine(
        `cruise altitude kept from the earlier copy of the plan: ${describeRoute(knownCruise)}`,
      )
      return { ...plan, cruiseAltitude: knownCruise.cruiseAltitude }
    }
    return plan
  }

  const onRouteUpdated = (next: NavFlightPlanRoute) => {
    logLine(`route changed in the sim: ${describeRoute(next)}`)
    // An empty EFB route doesn't clear a plan the avionics may still have: read again.
    if (isEmptyRoute(next)) {
      const now = Date.now()
      if (rereading || now - rereadAt < REREAD_PAUSE_MS) {
        logLine('empty route event ignored (read again moments ago)')
        return
      }
      rereading = true
      rereadAt = now
      void readFlightPlanOnce().then((plan) => {
        rereading = false
        for (const subscriber of routeSubscribers) subscriber(plan)
      })
      return
    }
    const plan = withCruise(next)
    for (const subscriber of routeSubscribers) subscriber(plan)
  }

  const onAvionicsRouteResponse = (next: NavFlightPlanRoute, requestId: unknown) => {
    const resolve = routeRequests.get(requestId)
    if (!resolve) return
    routeRequests.delete(requestId)
    resolve(next)
  }

  /** The avionics' current route, if a package answers the request in time. */
  const requestAvionicsRoute = async (bound: Bound): Promise<NavFlightPlanRoute | null> => {
    try {
      logLine('calling REQUEST_AVIONICS_ROUTE')
      const requestId = await bound.listener.call('REQUEST_AVIONICS_ROUTE')
      const answer = new Promise<NavFlightPlanRoute | null>((resolve) => {
        routeRequests.set(requestId, resolve)
      })
      const route = await withTimeout(answer, null, AVIONICS_TIMEOUT_MS)
      routeRequests.delete(requestId)
      return route
    } catch {
      return null
    }
  }

  const readRoute = async (bound: Bound, call: string) => {
    try {
      logLine(`calling ${call}`)
      return await withTimeout(
        bound.listener.call(call) as Promise<NavFlightPlanRoute | null>,
        null,
      )
    } catch {
      return null
    }
  }

  /** The first non-empty route of: the avionics', the EFB's, the one filed with ATC. */
  const readFlightPlan = async (): Promise<NavFlightPlanRoute | null> => {
    const bound = route
    if (!bound || !(await bound.ready)) {
      logLine('flight plan listener not ready')
      return null
    }
    const sources: [string, () => Promise<NavFlightPlanRoute | null>][] = [
      ['avionics', () => requestAvionicsRoute(bound)],
      ['EFB', () => readRoute(bound, 'GET_EFB_ROUTE')],
      ['ATC', () => readRoute(bound, 'GET_ATC_ROUTE')],
    ]
    for (let i = 0; i < sources.length; i++) {
      const [source, read] = sources[i] as (typeof sources)[number]
      const started = Date.now()
      const plan = await read()
      const took = Date.now() - started
      if (plan && !isEmptyRoute(plan)) {
        logLine(`flight plan from the ${source} route (${took} ms): ${describeRoute(plan)}`)
        if (hasCruiseAltitude(plan)) return withCruise(plan)
        // No cruise altitude in this copy: the next copies of the same plan may have it.
        for (const [other, readOther] of sources.slice(i + 1)) {
          const copy = await readOther()
          if (copy && sameRouteAirports(plan, copy) && hasCruiseAltitude(copy)) {
            logLine(`cruise altitude from the ${other} route: ${describeRoute(copy)}`)
            return withCruise({ ...plan, cruiseAltitude: copy.cruiseAltitude })
          }
        }
        return withCruise(plan)
      }
      logLine(`${source} route empty (${took} ms)`)
    }
    logLine('no flight plan: avionics, EFB and ATC routes are empty')
    return null
  }

  // A read in progress: callers at the same moment (e.g. a remount) share it, so the sim
  // gets one set of requests.
  let reading: Promise<NavFlightPlanRoute | null> | undefined
  const readFlightPlanOnce = () => {
    reading ??= readFlightPlan().then(
      (plan) => {
        reading = undefined
        return plan
      },
      () => {
        reading = undefined
        return null
      },
    )
    return reading
  }

  /** The waiting request this answer is for: same facility, same kind of load. */
  const findPending = (kind: LoadKind, icao: NavIcao) => {
    const exact = `${kind}:${icaoKey(icao)}`
    if (pending.has(exact)) return exact
    for (const [key, p] of pending) {
      if (p.kind === kind && looseMatch(p.icao, icao)) return key
    }
    return undefined
  }

  const onFacility = (
    received: NavFacility & {
      loadedDataFlags?: number
      name?: string
      runways?: readonly { length?: number }[]
    },
  ) => {
    const icao = facilityIcao(received)
    if (!icao) return
    // An airport with its procedures answers a full load and a summary; one without them
    // (a summary, or someone else's load) only a summary.
    const withProcedures =
      received.loadedDataFlags === undefined ||
      (received.loadedDataFlags & AIRPORT_DATA_FLAGS) === AIRPORT_DATA_FLAGS
    const kinds: LoadKind[] =
      icao.type !== 'A' ? ['full'] : withProcedures ? ['full', 'summary'] : ['summary']
    const summary: NavAirportSummary = {
      icaoStruct: icao,
      lat: received.lat,
      lon: received.lon,
      name: translateSimText(String(received.name ?? '')),
      longestRunwayM: longestRunwayM(received.runways),
    }
    let answered = false
    for (const kind of kinds) {
      const key = findPending(kind, icao)
      if (!key) continue
      answered = true
      settle(key, kind === 'summary' ? summary : received)
    }
    if (!answered) logLine(`facility answer not asked for: ${describeIcao(icao)}`)
  }

  const settle = (key: string, value: NavFacility | null) => {
    const waiting = pending.get(key)
    if (!waiting) return
    pending.delete(key)
    clearTimeout(waiting.timer)
    waiting.resolve(value)
  }

  let connected = false
  const connect = () => {
    if (connected) return
    connected = true
    logLine('registering the flight plan and facility listeners')
    route = bind('JS_LISTENER_PLANNEDROUTE')
    route?.listener.on('EfbRouteUpdated', onRouteUpdated)
    route?.listener.on('AvionicsRouteSync', onRouteUpdated)
    route?.listener.on('AvionicsRouteRequestResponse', onAvionicsRouteResponse)
    facility = bind('JS_LISTENER_FACILITY', { singleton: true, settleMs: 2000 })
    for (const event of FACILITY_EVENTS) facility?.listener.on(event, onFacility)
    for (const event of NEAREST_EVENTS) facility?.listener.on(event, onNearest)
  }

  const request = async (icao: NavIcao, kind: LoadKind): Promise<NavFacility | null> => {
    const call = LOAD_CALLS[icao.type]
    const bound = facility
    if (!call || !bound) return null
    if (!(await bound.ready)) {
      logLine(`facility listener not ready: ${describeIcao(icao)} not loaded`)
      return null
    }

    const key = `${kind}:${icaoKey(icao)}`
    const answer = new Promise<NavFacility | null>((resolve) => {
      const timer = setTimeout(() => {
        logLine(`no answer for ${describeIcao(icao)} after ${TIMEOUT_MS / 1000} s`)
        settle(key, null)
      }, TIMEOUT_MS)
      pending.set(key, { kind, icao, resolve, timer })
    })

    try {
      // The sim's bindings expect exactly the C++ struct: tagged with its type, four strings
      // (never undefined or extra fields copied from whatever object the icao came from).
      const struct = {
        __Type: 'JS_ICAO',
        type: String(icao.type ?? ''),
        region: String(icao.region ?? ''),
        airport: String(icao.airport ?? ''),
        ident: String(icao.ident ?? ''),
      }
      logLine(`calling ${call} ${JSON.stringify(struct)}`)
      // A summary loads the airport with its runways only (SDK AirportFacilityDataFlags
      // Minimal | Runways): no procedures.
      const flags = kind === 'summary' ? SUMMARY_DATA_FLAGS : AIRPORT_DATA_FLAGS
      const found =
        icao.type === 'A'
          ? await bound.listener.call(call, struct, flags)
          : await bound.listener.call(call, struct)
      // false = not in the database; the Send* event never comes.
      if (found === false) {
        logLine(`${describeIcao(icao)} not in the database`)
        settle(key, null)
      }
    } catch (error) {
      logLine(`loading ${describeIcao(icao)} failed: ${String(error)}`)
      settle(key, null)
    }
    return answer
  }

  // Facility loads queue here so only MAX_FACILITY_LOADS wait on the sim at a time.
  let loading = 0
  const queued: (() => void)[] = []
  const nextLoad = () => {
    if (loading >= MAX_FACILITY_LOADS) return
    const start = queued.shift()
    if (!start) return
    loading++
    start()
  }
  const queuedRequest = (icao: NavIcao, kind: LoadKind) =>
    new Promise<NavFacility | null>((resolve) => {
      queued.push(() => {
        const done = (found: NavFacility | null) => {
          loading--
          resolve(found)
          nextLoad()
        }
        request(icao, kind).then(done, () => done(null))
      })
      nextLoad()
    })

  const load = (icao: NavIcao, kind: LoadKind = 'full') => {
    const key = `${kind}:${icaoKey(icao)}`
    let promise = cache.get(key)
    if (!promise) {
      promise = queuedRequest(icao, kind)
      cache.set(key, promise)
      // Only found facilities stay cached: a miss (e.g. a timeout) is asked again next time.
      void promise.then((found) => {
        if (!found) cache.delete(key)
      })
    }
    return promise
  }

  /** The facility listener once it can take calls; undefined when it never binds. */
  const readyFacility = async () => {
    const bound = facility
    return bound && (await bound.ready) ? bound : undefined
  }

  const searchAirports = async (prefix: string, max: number): Promise<NavIcao[]> => {
    const bound = await readyFacility()
    if (!bound) return []
    for (const call of ['SEARCH_BY_IDENT_WITH_STRUCT', 'SEARCH_BY_IDENT']) {
      try {
        const results = await withTimeout(
          bound.listener.call(call, prefix, SEARCH_AIRPORTS, max),
          undefined,
        )
        if (Array.isArray(results)) {
          const airports = results.map(toIcao).filter((i): i is NavIcao => i?.type === 'A')
          logLine(`${call} "${prefix}": ${airports.length} airports`)
          return airports
        }
        logLine(`${call} "${prefix}": no list`)
      } catch (error) {
        logLine(`${call} failed: ${String(error)}`)
      }
    }
    return []
  }

  // One nearest-airports session, kept like the listeners. Its searches answer with the
  // airports added and removed since the last one: `nearby` is the running list.
  let nearestSession: Promise<number | undefined> | undefined
  const nearby = new Map<string, NavIcao>()
  const nearestWaiting = new Map<number, (results: NearestResults) => void>()
  const nearestEarly = new Map<number, NearestResults>()

  const onNearest = (results: NearestResults) => {
    const waiting = nearestWaiting.get(results.searchId)
    if (waiting) {
      nearestWaiting.delete(results.searchId)
      waiting(results)
    } else {
      // Answered before the search call returned its id.
      nearestEarly.set(results.searchId, results)
    }
  }

  const startNearestSession = async (bound: Bound) => {
    for (const call of [
      'START_NEAREST_SEARCH_SESSION_WITH_STRUCT',
      'START_NEAREST_SEARCH_SESSION',
    ]) {
      try {
        const id = await withTimeout(bound.listener.call(call, SEARCH_AIRPORTS), undefined)
        if (typeof id === 'number') {
          logLine(`${call}: session ${id}`)
          return id
        }
        logLine(`${call}: no session id`)
      } catch (error) {
        logLine(`${call} failed: ${String(error)}`)
      }
    }
    return undefined
  }

  const nearestAirports = async (
    lat: number,
    lon: number,
    radiusNm: number,
    max: number,
  ): Promise<NavIcao[]> => {
    const bound = await readyFacility()
    if (!bound) return []
    nearestSession ??= startNearestSession(bound)
    const sessionId = await nearestSession
    if (sessionId === undefined) {
      nearestSession = undefined
      return []
    }
    try {
      const answer = await withTimeout(
        bound.listener.call('SEARCH_NEAREST', sessionId, lat, lon, radiusNm * METRES_PER_NM, max),
        undefined,
      )
      let results: NearestResults | undefined
      if (answer && typeof answer === 'object' && 'added' in answer) {
        results = answer as NearestResults
      } else if (typeof answer === 'number') {
        results =
          nearestEarly.get(answer) ??
          (await withTimeout(
            new Promise<NearestResults | undefined>((resolve) =>
              nearestWaiting.set(answer, resolve),
            ),
            undefined,
          ))
        nearestEarly.delete(answer)
        nearestWaiting.delete(answer)
      }
      if (!results) {
        logLine('SEARCH_NEAREST: no answer')
        return [...nearby.values()]
      }
      for (const value of results.removed ?? []) {
        const icao = toIcao(value)
        if (icao) nearby.delete(icao.ident)
      }
      for (const value of results.added ?? []) {
        const icao = toIcao(value)
        if (icao?.type === 'A') nearby.set(icao.ident, icao)
      }
      logLine(
        `SEARCH_NEAREST: +${results.added?.length ?? 0} −${results.removed?.length ?? 0}, ${nearby.size} airports`,
      )
      return [...nearby.values()]
    } catch (error) {
      logLine(`SEARCH_NEAREST failed: ${String(error)}`)
      return []
    }
  }

  const getMetar = async (ident: string): Promise<NavMetar | null> => {
    const bound = await readyFacility()
    if (!bound) return null
    try {
      const metar = cleanMetar(
        await withTimeout(bound.listener.call('GET_METAR_BY_IDENT', ident), null),
      )
      logLine(metar ? `METAR ${metar.metarString}` : `no METAR for ${ident}`)
      return metar
    } catch (error) {
      logLine(`GET_METAR_BY_IDENT ${ident} failed: ${String(error)}`)
      return null
    }
  }

  return {
    open(): NavDataSession {
      connect()
      const mine = new Set<(route: NavFlightPlanRoute | null) => void>()
      let closed = false

      return {
        getFlightPlan: readFlightPlanOnce,
        onFlightPlanChanged(callback) {
          routeSubscribers.add(callback)
          mine.add(callback)
          return () => {
            routeSubscribers.delete(callback)
            mine.delete(callback)
          }
        },
        loadAirport: (icao) => load({ ...icao, type: 'A' }) as Promise<NavAirport | null>,
        loadFacility: (icao) => load(icao),
        loadAirportSummary: (icao) =>
          load({ ...icao, type: 'A' }, 'summary') as Promise<NavAirportSummary | null>,
        searchAirports,
        nearestAirports,
        getMetar,
        close() {
          if (closed) return
          closed = true
          for (const callback of mine) routeSubscribers.delete(callback)
        },
      }
    },
  }
}
