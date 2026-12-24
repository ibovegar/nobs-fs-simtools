// The planned vertical profile along the route: a climb from the departure runway, cruise,
// and a descent to the destination runway, shaped by the procedures' altitude limits.
// Pure and unit-tested.
//
// Like a simple FMS VNAV: the climb is worked out forwards at the climb gradient (levelling
// off below SID "at or below" limits), the descent backwards from the runway at the
// descent gradient (respecting STAR / approach limits, so the latest descent that meets
// them). An optional reference fix is crossed at exactly its altitude, so the descent from
// cruise is planned to it (by default the first approach fix, see descentReference). The
// profile is the lower of the two; TOC and TOD are where it reaches and leaves its highest
// altitude.
//
// As flown for real: the final approach (from the final approach fix to the runway) at the
// 3° glide path, and a continuous descent (CDO) below it: where the limits would have the
// aircraft fly level for a long way until the glide path comes down to it, it keeps
// descending gently instead and levels only shortly before joining the glide path, at the
// final approach fix where there is one.

import type { AltitudeConstraint, RoutePhase } from '~/flightPlan/domain'

export interface ProfileWaypoint {
  distanceNm: number
  phase: RoutePhase
  altitude?: AltitudeConstraint
}

export interface ProfileInputs {
  waypoints: readonly ProfileWaypoint[]
  /** Altitude at the start of the route (departure runway / airport elevation). */
  startFt: number
  /** Altitude at the end (destination threshold + crossing height). */
  endFt: number
  cruiseFt: number
  /** Feet gained per nautical mile in the climb. */
  climbFtPerNm: number
  /** Feet lost per nautical mile in the descent. */
  descentFtPerNm: number
  /**
   * The fix the descent from cruise is planned to, crossed at exactly this altitude (level
   * at it before the fix when the path from the runway gets there earlier, and after it
   * when the runway path is still higher). Omitted: straight down to the runway.
   */
  reference?: DescentTarget
  /**
   * The final approach: from the waypoint at `fromIndex` (the final approach fix) to the
   * runway, at this gradient (the 3° glide path) instead of `descentFtPerNm`.
   */
  finalApproach?: { fromIndex: number; ftPerNm: number }
  /**
   * Where the climb ahead starts: the aircraft once it's flying (or where it reached
   * cruise). The flown part runs straight from the runway to it. Omitted: the climb starts
   * at the runway.
   */
  climbFrom?: ProfilePoint
}

export interface DescentTarget {
  /** Index into `waypoints`. */
  index: number
  altitudeFt: number
  /**
   * The pilot's own pick: the descent from cruise runs straight to this fix, ignoring the
   * altitude limits of the fixes before it. Otherwise they still shape the path, as on an
   * FMS.
   */
  overridesEarlierLimits?: boolean
  /**
   * The altitude is a floor: crossed higher when the path from the runway is higher there
   * (one straight descent), raised to it when lower. Otherwise crossed at exactly it.
   */
  orHigher?: boolean
}

export interface ProfilePoint {
  distanceNm: number
  altitudeFt: number
}

export interface VerticalProfile {
  points: ProfilePoint[]
  /** Top of climb: where the profile first reaches its highest altitude. */
  tocNm: number
  /** Top of descent: where it last leaves it. */
  todNm: number
  /** The highest altitude flown: the cruise altitude, or lower on a short route. */
  topFt: number
  reachesCruise: boolean
  totalNm: number
}

/** A continuous descent levels this long before joining the glide path, as a CDO does. */
export const LEVEL_BEFORE_INTERCEPT_NM = 2
/** Without a final approach fix, the glide path is joined this far from the runway. */
export const DEFAULT_INTERCEPT_NM = 8
/** Level stretches no longer than this are left as they are. */
const SHORT_LEVEL_NM = LEVEL_BEFORE_INTERCEPT_NM + 0.5

const climbPhase = (phase: RoutePhase) => phase === 'departure'
const descentPhase = (phase: RoutePhase) => phase === 'arrival' || phase === 'approach'

/** Altitude on a polyline at a distance (clamped to its ends). */
export function altitudeAt(points: readonly ProfilePoint[], distanceNm: number): number {
  const first = points[0]
  if (!first) return 0
  if (distanceNm <= first.distanceNm) return first.altitudeFt
  for (let i = 1; i < points.length; i++) {
    const b = points[i] as ProfilePoint
    if (distanceNm <= b.distanceNm) {
      const a = points[i - 1] as ProfilePoint
      const span = b.distanceNm - a.distanceNm
      if (span <= 0) return b.altitudeFt
      return a.altitudeFt + ((distanceNm - a.distanceNm) / span) * (b.altitudeFt - a.altitudeFt)
    }
  }
  return (points[points.length - 1] as ProfilePoint).altitudeFt
}

/**
 * Forwards from the runway (or from `climbFrom`): climb at the gradient, level below SID
 * "at or below" limits.
 */
function climbPass(i: ProfileInputs): ProfilePoint[] {
  const wps = i.waypoints
  const first = wps[0] as ProfileWaypoint
  const last = wps[wps.length - 1] as ProfileWaypoint
  const points: ProfilePoint[] = [{ distanceNm: first.distanceNm, altitudeFt: i.startFt }]
  let alt = i.startFt
  let d = first.distanceNm

  const from = i.climbFrom
  if (from && from.distanceNm > first.distanceNm && from.distanceNm < last.distanceNm) {
    d = from.distanceNm
    alt = Math.max(i.startFt, Math.min(from.altitudeFt, i.cruiseFt))
    points.push({ distanceNm: d, altitudeFt: alt })
  }

  for (let k = 1; k < wps.length; k++) {
    const wp = wps[k] as ProfileWaypoint
    if (wp.distanceNm <= d) continue
    const upper = climbPhase(wp.phase) ? wp.altitude?.upperFt : undefined
    const cap = upper === undefined ? i.cruiseFt : Math.min(i.cruiseFt, upper)
    const end = wp.distanceNm
    if (alt < cap && i.climbFtPerNm > 0) {
      const reach = d + (cap - alt) / i.climbFtPerNm
      if (reach < end) {
        points.push({ distanceNm: reach, altitudeFt: cap })
        alt = cap
      } else {
        alt += i.climbFtPerNm * (end - d)
      }
    }
    points.push({ distanceNm: end, altitudeFt: alt })
    d = end
  }
  return points
}

/**
 * Backwards from the runway: the latest descent at the gradient. Approaching an "at or
 * below" limit it levels at the limit (descend to it earlier); an "at or above" limit
 * raises the path at that fix (a steeper segment after it). The reference fix, if any, is
 * an "at" limit whatever its phase (an "at or above" one when it is `orHigher`); a picked one
 * also clears the limits before it.
 */
/** The altitude limits the descent meets at waypoint `k` (as the descent pass reads them). */
function descentLimitsAt(
  i: ProfileInputs,
  k: number,
): { lowerFt?: number; upperFt?: number } | undefined {
  const wp = i.waypoints[k] as ProfileWaypoint
  const ref = i.reference
  if (ref?.index === k) {
    return ref.orHigher
      ? { lowerFt: ref.altitudeFt }
      : { lowerFt: ref.altitudeFt, upperFt: ref.altitudeFt }
  }
  const cleared = ref?.overridesEarlierLimits === true && k < ref.index
  return descentPhase(wp.phase) && !cleared ? wp.altitude : undefined
}

/** The gradient of the descent from waypoint `k` to the next: the final approach's, or the descent's. */
function descentGradientAt(i: ProfileInputs, k: number): number {
  const final = i.finalApproach
  return final && k >= final.fromIndex ? final.ftPerNm : i.descentFtPerNm
}

function descentPass(i: ProfileInputs): ProfilePoint[] {
  const wps = i.waypoints
  const last = wps[wps.length - 1] as ProfileWaypoint
  let reversed: ProfilePoint[] = [{ distanceNm: last.distanceNm, altitudeFt: i.endFt }]
  let alt = i.endFt
  let d = last.distanceNm

  for (let k = wps.length - 2; k >= 0; k--) {
    const wp = wps[k] as ProfileWaypoint
    const ref = i.reference
    const target = ref?.index === k && !ref.orHigher ? ref.altitudeFt : undefined
    const limits = descentLimitsAt(i, k)
    const gradient = descentGradientAt(i, k)
    const upper = limits?.upperFt
    const cap = upper === undefined ? i.cruiseFt : Math.min(i.cruiseFt, upper)
    const start = wp.distanceNm
    if (alt < cap && gradient > 0) {
      const reach = d - (cap - alt) / gradient
      if (reach > start) {
        reversed.push({ distanceNm: reach, altitudeFt: cap })
        alt = cap
      } else {
        alt += gradient * (d - start)
      }
    }
    const lower = limits?.lowerFt
    if (lower !== undefined && alt < lower) alt = Math.min(lower, i.cruiseFt)
    // The reference is crossed at its altitude even when the path from the runway is still
    // higher there: hold that altitude after the fix until the runway path comes down to it.
    if (target !== undefined && alt > cap) {
      reversed = clampBelow(reversed, cap)
      alt = cap
    }
    reversed.push({ distanceNm: start, altitudeFt: alt })
    d = start
  }
  return reversed.reverse()
}

/** A backwards path (rising as it goes) held at or below an altitude, plus where it gets there. */
function clampBelow(reversed: readonly ProfilePoint[], ft: number): ProfilePoint[] {
  const out: ProfilePoint[] = []
  for (let j = 0; j < reversed.length; j++) {
    const p = reversed[j] as ProfilePoint
    const prev = reversed[j - 1]
    if (prev && prev.altitudeFt < ft && p.altitudeFt > ft) {
      const t = (ft - prev.altitudeFt) / (p.altitudeFt - prev.altitudeFt)
      out.push({
        distanceNm: prev.distanceNm + t * (p.distanceNm - prev.distanceNm),
        altitudeFt: ft,
      })
    }
    out.push({ distanceNm: p.distanceNm, altitudeFt: Math.min(p.altitudeFt, ft) })
  }
  return out
}

/** Pointwise minimum of two polylines over the same span, with their crossings. */
function lowerEnvelope(a: readonly ProfilePoint[], b: readonly ProfilePoint[]): ProfilePoint[] {
  const xs = [...new Set([...a, ...b].map((p) => p.distanceNm))].sort((x, y) => x - y)
  const out: ProfilePoint[] = []
  const add = (p: ProfilePoint) => {
    const prev = out[out.length - 1]
    if (prev && Math.abs(prev.distanceNm - p.distanceNm) < 1e-9) {
      prev.altitudeFt = Math.min(prev.altitudeFt, p.altitudeFt)
    } else {
      out.push(p)
    }
  }

  let prevX: number | undefined
  let prevDiff = 0
  let prevA = 0
  for (const x of xs) {
    const va = altitudeAt(a, x)
    const vb = altitudeAt(b, x)
    const diff = va - vb
    if (prevX !== undefined && prevDiff * diff < 0) {
      const t = prevDiff / (prevDiff - diff)
      add({ distanceNm: prevX + t * (x - prevX), altitudeFt: prevA + t * (va - prevA) })
    }
    add({ distanceNm: x, altitudeFt: Math.min(va, vb) })
    prevX = x
    prevDiff = diff
    prevA = va
  }
  return out
}

export function computeVerticalProfile(i: ProfileInputs): VerticalProfile {
  const wps = i.waypoints
  const first = wps[0]
  const last = wps[wps.length - 1]
  if (!first || !last || wps.length < 2) {
    const alt = i.startFt
    return {
      points: [{ distanceNm: 0, altitudeFt: alt }],
      tocNm: 0,
      todNm: 0,
      topFt: alt,
      reachesCruise: false,
      totalNm: 0,
    }
  }

  const envelope = lowerEnvelope(climbPass(i), descentPass(i))
  let topFt = Number.NEGATIVE_INFINITY
  for (const p of envelope) topFt = Math.max(topFt, p.altitudeFt)
  const atTop = envelope.filter((p) => p.altitudeFt >= topFt - 0.5)
  const points = continuousDescent(envelope, i, atTop[atTop.length - 1]?.distanceNm ?? 0, topFt)

  return {
    points,
    tocNm: atTop[0]?.distanceNm ?? 0,
    todNm: atTop[atTop.length - 1]?.distanceNm ?? 0,
    topFt,
    reachesCruise: topFt >= i.cruiseFt - 0.5,
    totalNm: last.distanceNm - first.distanceNm,
  }
}

/**
 * The descent as a CDO: each long level stretch below cruise (after TOD) that ends where the
 * path descends again becomes a gentle descent to the glide path, with a short level stretch
 * just before joining it. The glide path is joined at the first fix with an altitude limit
 * after the stretch (the final approach fix), or else `DEFAULT_INTERCEPT_NM` from the runway.
 * Only where every limit on the way still holds; otherwise the stretch stays level.
 */
function continuousDescent(
  points: readonly ProfilePoint[],
  i: ProfileInputs,
  todNm: number,
  topFt: number,
): ProfilePoint[] {
  const wps = i.waypoints
  const runwayNm = (wps[wps.length - 1] as ProfileWaypoint).distanceNm
  let out = [...points]
  for (let k = 0; k + 2 < out.length; k++) {
    const a = out[k] as ProfilePoint
    const b = out[k + 1] as ProfilePoint
    const c = out[k + 2] as ProfilePoint
    const level = Math.abs(b.altitudeFt - a.altitudeFt) < 0.5
    if (!level || a.distanceNm < todNm - 1e-6 || a.altitudeFt >= topFt - 0.5) continue
    if (b.distanceNm - a.distanceNm <= SHORT_LEVEL_NM || c.altitudeFt >= b.altitudeFt) continue

    const fixIndex = wps.findIndex(
      (wp, n) => wp.distanceNm > b.distanceNm + 1e-6 && n < wps.length - 1 && descentLimitsAt(i, n),
    )
    const interceptNm =
      fixIndex >= 0
        ? (wps[fixIndex] as ProfileWaypoint).distanceNm
        : runwayNm - DEFAULT_INTERCEPT_NM
    const levelFromNm = interceptNm - LEVEL_BEFORE_INTERCEPT_NM
    if (levelFromNm <= b.distanceNm) continue
    const interceptFt = altitudeAt(out, interceptNm)
    const path = [
      a,
      { distanceNm: levelFromNm, altitudeFt: interceptFt },
      { distanceNm: interceptNm, altitudeFt: interceptFt },
    ]
    if (!meetsLimits(path, i, a.distanceNm, interceptNm)) continue
    out = [
      ...out.slice(0, k + 1),
      ...path.slice(1),
      ...out.filter((p) => p.distanceNm > interceptNm),
    ]
  }
  return out
}

/** Whether a stretch of path meets the descent's limits at every waypoint on it. */
function meetsLimits(
  path: readonly ProfilePoint[],
  i: ProfileInputs,
  fromNm: number,
  toNm: number,
): boolean {
  return i.waypoints.every((wp, k) => {
    if (wp.distanceNm <= fromNm + 1e-6 || wp.distanceNm > toNm + 1e-6) return true
    const limits = descentLimitsAt(i, k)
    const ft = altitudeAt(path, wp.distanceNm)
    if (limits?.lowerFt !== undefined && ft < limits.lowerFt - 0.5) return false
    if (limits?.upperFt !== undefined && ft > limits.upperFt + 0.5) return false
    return true
  })
}

/** A route waypoint with the altitude the profile plans there. */
export interface PlannedWaypoint<T extends ProfileWaypoint = ProfileWaypoint> {
  waypoint: T
  plannedFt: number
}

/** The planned altitude at each waypoint. */
export function planWaypoints<T extends ProfileWaypoint>(
  waypoints: readonly T[],
  profile: VerticalProfile,
): PlannedWaypoint<T>[] {
  return waypoints.map((waypoint) => ({
    waypoint,
    plannedFt: altitudeAt(profile.points, waypoint.distanceNm),
  }))
}
