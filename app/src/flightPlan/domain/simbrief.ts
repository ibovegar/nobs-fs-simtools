// A SimBrief flight plan (the pilot's latest OFP from SimBrief's JSON feed) as a plan in the
// sim's shape, so the same route building works on it. Its fixes come as positions (SimBrief
// gives each one's latitude and longitude): no SID / STAR / approach is looked up by name, so
// a procedure named differently in the sim's database can't break it; altitude and speed
// limits of procedures are then not known. Pure; read defensively (the feed's values are
// strings, and a one-fix navlog may come as an object).

import type { PlanEnrouteLeg, PlanRoute, RouteIcao, RouteRunwayId } from './route'

/** SimBrief's feed for a pilot's latest flight plan, by their numeric Pilot ID. */
export function simbriefUrl(pilotId: string): string {
  return `https://www.simbrief.com/api/xml.fetcher.php?userid=${encodeURIComponent(pilotId)}&json=1`
}

export type SimbriefResult = { ok: true; plan: PlanRoute } | { ok: false; error: string }

type Json = Record<string, unknown>

const obj = (v: unknown): Json => (v && typeof v === 'object' ? (v as Json) : {})
const str = (v: unknown): string =>
  typeof v === 'string' || typeof v === 'number' ? String(v) : ''
const num = (v: unknown): number | undefined => {
  const n = Number.parseFloat(str(v))
  return Number.isFinite(n) ? n : undefined
}

const icao = (type: string, ident: string): RouteIcao => ({ type, region: '', airport: '', ident })

/** '01L' → { number: '01', designator: 'L' }; '' when SimBrief names none. */
export function simbriefRunway(name: string): RouteRunwayId {
  const match = /^(\d{1,2})([LRCWAB]?)$/.exec(name.trim().toUpperCase())
  return match
    ? { number: match[1] ?? '', designator: match[2] ?? '' }
    : { number: '', designator: '' }
}

/** The navlog's fixes: an array, or one object for a single fix; none for a direct route. */
function navlogFixes(navlog: unknown): Json[] {
  const fix = obj(navlog).fix
  if (Array.isArray(fix)) return fix.map(obj)
  return fix && typeof fix === 'object' ? [obj(fix)] : []
}

/** A navlog fix as a leg to a position (airports and the top of climb / descent left out). */
function enrouteLeg(fix: Json): PlanEnrouteLeg | undefined {
  const type = str(fix.type)
  const ident = str(fix.ident)
  const lat = num(fix.pos_lat)
  const lon = num(fix.pos_long)
  // 'apt' are the airports (added from the plan's ends); TOC / TOD are no fixes.
  if (
    type === 'apt' ||
    ident === 'TOC' ||
    ident === 'TOD' ||
    lat === undefined ||
    lon === undefined
  )
    return undefined
  return {
    fixIcao: icao('W', ident),
    via: str(fix.is_sid_star) === '1' ? '' : str(fix.via_airway).replace(/^DCT$/, ''),
    isPpos: false,
    hasLatLon: true,
    lat,
    lon,
    hasPointBearingDistance: false,
    referenceIcao: icao('', ''),
    bearing: 0,
    distance: 0,
    altitude: null,
  }
}

/**
 * The plan from SimBrief's JSON feed; an error (SimBrief's own words when it gave one) when
 * there is no usable plan.
 */
export function parseSimbrief(json: unknown): SimbriefResult {
  const root = obj(json)
  const status = str(obj(root.fetch).status)
  if (status && status !== 'Success') return { ok: false, error: status }
  const origin = obj(root.origin)
  const destination = obj(root.destination)
  const from = str(origin.icao_code)
  const to = str(destination.icao_code)
  if (!from || !to) return { ok: false, error: 'No flight plan in SimBrief' }

  const enroute: PlanEnrouteLeg[] = []
  for (const fix of navlogFixes(root.navlog)) {
    const leg = enrouteLeg(fix)
    if (leg) enroute.push(leg)
  }
  const cruiseFt = num(obj(root.general).initial_altitude)
  const destinationRunway = simbriefRunway(str(destination.plan_rwy))

  return {
    ok: true,
    plan: {
      departureAirport: icao('A', from),
      destinationAirport: icao('A', to),
      enroute,
      departureRunway: simbriefRunway(str(origin.plan_rwy)),
      departure: '',
      departureTransition: '',
      destinationRunway,
      arrival: '',
      arrivalTransition: '',
      approach: { type: '', runway: destinationRunway, suffix: '' },
      approachTransition: '',
      cruiseAltitude: cruiseFt ? { altitude: cruiseFt, isFlightLevel: false } : null,
    },
  }
}
