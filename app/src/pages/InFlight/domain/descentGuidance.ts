// What to fly in the descent: one constant speed, the V/S that reaches the next planned
// altitude from where the aircraft is (so wind, speed changes and being high or low correct
// themselves) without going below the planned path on the way (0 where the path is level),
// and a cue when a speed limit ahead needs slowing down. Pure and unit-tested.

import type { RouteWaypoint } from '~/flightPlan/domain'
import { MIN_GROUNDSPEED_KT } from './descentMath'
import { chartLabel } from './profileChart'
import { altitudeAt, type PlannedWaypoint, type ProfilePoint } from './verticalProfile'

/** Fixes closer than this are not aimed at: a small error would ask for a huge V/S. */
const MIN_TARGET_NM = 1
/** The steepest descent asked for, as a share of the planned gradient. */
export const MAX_DESCENT_STEEPNESS = 1.5
/** A gentle slowdown in the descent. */
const DECEL_KT_PER_SEC = 0.5
/** Be at the speed this long before the fix. */
const SLOWDOWN_MARGIN_NM = 1
/** The cue appears this long before slowing is due. */
const SLOWDOWN_CUE_NM = 5
/** Within this of a limit counts as having slowed to it. */
const AT_SPEED_MARGIN_KT = 2
/** A path segment this flat (ft per nm) is level. */
const LEVEL_FT_PER_NM = 1
/** Within this of the path's altitude, the aircraft is flying its level stretch. */
const ON_LEVEL_FT = 300

type GuidanceWaypoint = Pick<RouteWaypoint, 'ident' | 'runway' | 'distanceNm' | 'phase' | 'speed'>

export interface DescentGuidanceInput {
  waypoints: readonly PlannedWaypoint<GuidanceWaypoint>[]
  /** The fix the TOD is planned to. */
  referenceIndex: number
  /** Distance along the route, as the waypoints' `distanceNm`. */
  flownNm: number | undefined
  altitudeFt: number | undefined
  groundSpeedKt: number | undefined
  iasKt: number | undefined
  /** The planned gradient, which sets the steepest V/S asked for. */
  descentFtPerNm: number
  /** The aircraft's published descent speed, when it has one. */
  descentSpeedKias?: number
  /** The speed to be at by the approach's first fix (the aircraft's, when it has one). */
  approachStartKias?: number
  /**
   * The planned path (the profile's points): the V/S never takes the aircraft below it, so
   * it is 0 over a level stretch. Omitted: only the fixes are aimed at.
   */
  path?: readonly ProfilePoint[]
}

export interface DescentGuidance {
  /** The speed to hold now; undefined without a descent speed or a limit. */
  speedKias: number | undefined
  /** Descent rate (positive, fpm); undefined close to the end of the route. */
  rateFpm: number | undefined
  /** The fix that can't be made at a flyable descent rate. */
  tooHighFor?: string
  /** A speed limit ahead: slow to `kt` in `inNm` (0: now). */
  slowdown?: { kt: number; inNm: number }
  /** The path is level here, at the aircraft's altitude: hold `altitudeFt` for `forNm`. */
  level?: { altitudeFt: number; forNm: number }
}

/** The fixes the descent aims at: up to the reference, or to the runway once past it. */
function targets(i: DescentGuidanceInput, flownNm: number) {
  const ahead = i.waypoints
    .map((planned, index) => ({ planned, index }))
    .filter(({ planned }) => planned.waypoint.distanceNm > flownNm + MIN_TARGET_NM)
  const toReference = ahead.filter(({ index }) => index <= i.referenceIndex)
  return (toReference.length > 0 ? toReference : ahead).map(({ planned }) => planned)
}

/** The V/S that meets every planned altitude up to the target, within a flyable limit. */
function requiredRate(i: DescentGuidanceInput, flownNm: number, altitudeFt: number, gs: number) {
  let required: number | undefined
  let critical: GuidanceWaypoint | undefined
  for (const { waypoint, plannedFt } of targets(i, flownNm)) {
    const minutes = ((waypoint.distanceNm - flownNm) / gs) * 60
    const rate = (altitudeFt - plannedFt) / minutes
    if (required === undefined || rate > required) {
      required = rate
      critical = waypoint
    }
  }
  if (required === undefined) return { rateFpm: undefined }
  const maxRate = (i.descentFtPerNm * gs * MAX_DESCENT_STEEPNESS) / 60
  if (required > maxRate && critical) {
    return { rateFpm: maxRate, tooHighFor: chartLabel(critical) }
  }
  // Not below the path on the way to the fix that sets the rate (the rate changes there).
  const floor =
    i.path && critical
      ? pathFloorRate(i.path, flownNm, critical.distanceNm, altitudeFt, gs)
      : undefined
  const rate = floor === undefined ? required : Math.min(required, floor)
  return { rateFpm: Math.max(0, rate) }
}

/**
 * The steepest V/S that stays on or above the planned path from here to `toNm`: the path is
 * straight between its points, so checking them (and its altitude at `toNm`) is enough. 0 (or
 * less) when the path ahead is level at the aircraft's altitude, or above it.
 */
function pathFloorRate(
  path: readonly ProfilePoint[],
  flownNm: number,
  toNm: number,
  altitudeFt: number,
  gs: number,
): number | undefined {
  let floor: number | undefined
  const points = [...path, { distanceNm: toNm, altitudeFt: altitudeAt(path, toNm) }]
  for (const p of points) {
    if (p.distanceNm <= flownNm + MIN_TARGET_NM || p.distanceNm > toNm) continue
    const minutes = ((p.distanceNm - flownNm) / gs) * 60
    const rate = (altitudeFt - p.altitudeFt) / minutes
    if (floor === undefined || rate < floor) floor = rate
  }
  return floor
}

/** The level stretch the aircraft is flying (on its altitude), and how much of it is left. */
function levelStretch(
  path: readonly ProfilePoint[] | undefined,
  flownNm: number,
  altitudeFt: number,
): DescentGuidance['level'] {
  if (!path) return undefined
  for (let k = 1; k < path.length; k++) {
    const a = path[k - 1] as ProfilePoint
    const b = path[k] as ProfilePoint
    if (b.distanceNm <= flownNm || a.distanceNm > flownNm) continue
    const span = b.distanceNm - a.distanceNm
    const flat = span > 0 && Math.abs(b.altitudeFt - a.altitudeFt) / span < LEVEL_FT_PER_NM
    const levelFt = altitudeAt(path, flownNm)
    if (!flat || Math.abs(altitudeFt - levelFt) > ON_LEVEL_FT) return undefined
    return { altitudeFt: levelFt, forNm: b.distanceNm - flownNm }
  }
  return undefined
}

/** The speed to hold, and the cue for the next speed limit below it. */
function speedPlan(i: DescentGuidanceInput, flownNm: number, gs: number) {
  const limits = i.waypoints
    .map((p) => p.waypoint)
    .filter(
      (wp) =>
        (wp.phase === 'arrival' || wp.phase === 'approach') &&
        (wp.speed?.kind === 'at' || wp.speed?.kind === 'atOrBelow'),
    )
    .map((wp) => ({ distanceNm: wp.distanceNm, kt: wp.speed?.kt as number }))
  // The aircraft's approach speed, as one more limit at the approach's first fix.
  const approachStart = i.waypoints.find((p) => p.waypoint.phase === 'approach')?.waypoint
  if (i.approachStartKias !== undefined && approachStart) {
    limits.push({ distanceNm: approachStart.distanceNm, kt: i.approachStartKias })
    limits.sort((a, b) => a.distanceNm - b.distanceNm)
  }
  const passed = limits.filter((l) => l.distanceNm <= flownNm).map((l) => l.kt)
  const speeds = i.descentSpeedKias === undefined ? passed : [i.descentSpeedKias, ...passed]
  const base = speeds.length > 0 ? Math.min(...speeds) : undefined

  const current = i.iasKt ?? base
  const reference = base ?? i.iasKt
  const next =
    reference === undefined
      ? undefined
      : limits.find((l) => l.distanceNm > flownNm && l.kt < reference)
  if (!next || current === undefined) return { speedKias: base }

  const { kt } = next
  if (current <= kt + AT_SPEED_MARGIN_KT) return { speedKias: kt }
  const slowingNm = ((current - kt) / DECEL_KT_PER_SEC) * (gs / 3600) + SLOWDOWN_MARGIN_NM
  const inNm = next.distanceNm - flownNm - slowingNm
  if (inNm <= 0) return { speedKias: kt, slowdown: { kt, inNm: 0 } }
  if (inNm <= SLOWDOWN_CUE_NM) return { speedKias: base, slowdown: { kt, inNm } }
  return { speedKias: base }
}

/** What to fly now in the descent; undefined without a live position, altitude and speed. */
export function descentGuidance(i: DescentGuidanceInput): DescentGuidance | undefined {
  const { flownNm, altitudeFt, groundSpeedKt: gs } = i
  if (flownNm === undefined || altitudeFt === undefined || gs === undefined) return undefined
  if (gs < MIN_GROUNDSPEED_KT) return undefined
  const level = levelStretch(i.path, flownNm, altitudeFt)
  const guidance = { ...speedPlan(i, flownNm, gs), ...requiredRate(i, flownNm, altitudeFt, gs) }
  return level ? { ...guidance, level } : guidance
}
