// The flight plan in the wind graphic: its legs as lines and its fixes as small circles
// with their names, projected to the graphic's scale and cut at the ring. Pure.

import { greatCircleNm } from '~/flightPlan/domain'
import {
  type CompassPoint,
  type CompassProjection,
  type CompassSegment,
  clipToCircle,
} from './ilsApproach'

/** A fix of the flight plan, where it is; its name '' when not written (airports, runways). */
export interface PlanFix {
  ident: string
  lat: number
  lon: number
}

/**
 * The route's waypoints as fixes to draw: the airports and runway thresholds unnamed (the
 * graphic shows them already), the rest by name.
 */
export function planFixes(
  waypoints: readonly { ident: string; lat: number; lon: number; runway?: string | undefined }[],
  airportIdents: readonly string[],
): PlanFix[] {
  return waypoints.map((w) => ({
    ident: w.runway || airportIdents.includes(w.ident) ? '' : w.ident,
    lat: w.lat,
    lon: w.lon,
  }))
}

export interface PlanRouteShape {
  /** The legs, cut at the ring. */
  legs: readonly (CompassSegment & { key: string })[]
  /** The fixes inside the ring, with their names. */
  fixes: readonly (CompassPoint & { key: string; ident: string })[]
}

/** Fixes this close to the ring (px) are left out, so their names stay inside it. */
const FIX_MARGIN_PX = 10
const RAD = Math.PI / 180

/** The flight plan's legs and fixes, projected and cut at the ring (`ringR` px). */
export function planRoute(
  fixes: readonly PlanFix[],
  project: CompassProjection,
  ringR: number,
  /** Write the fixes' names (left off zoomed far out, where they'd crowd). */
  withNames = true,
): PlanRouteShape {
  const points = fixes.map(project)
  const legs: (CompassSegment & { key: string })[] = []
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1]
    const b = points[i]
    if (!a || !b) continue
    const leg = clipToCircle(a, b, ringR)
    if (leg) legs.push({ key: String(i), ...leg })
  }
  const shown: (CompassPoint & { key: string; ident: string })[] = []
  points.forEach((p, i) => {
    const fix = fixes[i]
    if (!fix || Math.hypot(p.x, p.y) > ringR - FIX_MARGIN_PX) return
    shown.push({ key: `${i}-${fix.ident}`, ident: withNames ? fix.ident : '', x: p.x, y: p.y })
  })
  return { legs, fixes: shown }
}

/**
 * How far the next fix ahead is (nm): the nearest within 90° either side of the heading,
 * else the nearest; undefined without fixes.
 */
export function nextFixNm(
  fixes: readonly PlanFix[],
  aircraft: { lat: number; lon: number },
  headingDeg: number | undefined,
): number | undefined {
  let ahead: number | undefined
  let nearest: number | undefined
  for (const fix of fixes) {
    const nm = greatCircleNm(aircraft, fix)
    if (nearest === undefined || nm < nearest) nearest = nm
    if (headingDeg === undefined) continue
    const e = (fix.lon - aircraft.lon) * Math.cos(aircraft.lat * RAD)
    const n = fix.lat - aircraft.lat
    const bearing = Math.atan2(e, n) / RAD
    const off = Math.abs(((((bearing - headingDeg) % 360) + 540) % 360) - 180)
    if (off <= 90 && (ahead === undefined || nm < ahead)) ahead = nm
  }
  return ahead ?? nearest
}
