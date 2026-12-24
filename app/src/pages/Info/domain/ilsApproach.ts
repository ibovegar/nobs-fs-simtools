// Runways and their approaches drawn to scale in the wind graphic, and the range ring that
// sets the scale around the aircraft (5, 10, 20 or 40 nm: the pilot's pick, or on Auto the
// smallest that holds what matters). A runway is drawn with its final approach course out
// from the threshold: the flight plan's ILS, another ILS, or (without one) the extended
// centreline. Pure.

import { greatCircleNm, initialBearingDeg } from '~/flightPlan/domain'
import type { LandingEnd } from './ilsFrequencies'

/** A line, px from the compass centre (y down). */
export interface CompassSegment {
  x1: number
  y1: number
  x2: number
  y2: number
}

export interface CompassPoint {
  x: number
  y: number
}

/** A position → px from the compass centre (y down), as the graphic draws it. */
export type CompassProjection = (p: { lat: number; lon: number }) => CompassPoint

/** The range ring around the aircraft: its range and how the graphic shows it. */
export interface RangeRing {
  /** A menu range, or Whole plan's own (rounded) range. */
  rangeNm: number
  /** '10 nm'. */
  rangeText: string
  /** Half of it, for the faint ring halfway out: '5 nm', '2.5 nm'. */
  halfRangeText: string
  /**
   * The aircraft symbol's size against its usual one: bigger zoomed in, smaller zoomed out
   * (a hint of the scale; the aircraft itself would be far too small to see).
   */
  aircraftScale: number
}

/** Which approach course: the flight plan's ILS, another ILS / LOC, or none (centreline). */
export type ApproachKind = 'plan' | 'ils' | 'plain'

export interface RunwayApproachShape {
  /** The runway, to scale (cut at the ring); none when it's outside the ring. */
  runway: CompassSegment | undefined
  /** The final approach course, from the threshold outward, cut at the ring. */
  course: CompassSegment | undefined
  kind: ApproachKind
  /** The threshold is inside the ring. */
  inRange: boolean
  /**
   * Beside the runway (past its far end, else to a side): label lines (the airport's code,
   * course, distance); none out of range or when they don't fit inside the ring.
   */
  label: readonly { text: string; x: number; y: number }[]
}

/** The ranges the menu offers, nm. */
const MENU_RANGES = [5, 10, 20, 40, 80, 160, 320] as const
export type RangeNm = (typeof MENU_RANGES)[number]
/** Auto zooms to a runway only this close (further off, its marker on the ring shows it). */
const RUNWAY_RANGES: readonly RangeNm[] = [5, 10, 20, 40]
/** The aircraft symbol's size at each range, against its usual one. */
const AIRCRAFT_SCALES: Record<RangeNm, number> = {
  5: 1.1,
  10: 1,
  20: 0.8,
  40: 0.65,
  80: 0.6,
  160: 0.55,
  320: 0.55,
}
/** The range picked: Auto, the whole flight plan, or fixed. */
export type RangeChoice = 'auto' | 'plan' | RangeNm

export interface RangeOption {
  value: RangeChoice
  /** 'Auto', '10 nm'. */
  label: string
  selected: boolean
}

/** The range button over the graph and its menu. */
export interface RangeMenu {
  /** On the button: 'Range: Auto', 'Range: 10 nm'. */
  buttonText: string
  options: readonly RangeOption[]
  /** The options laid out in short rows (Auto / Whole plan, then the ranges), so the menu needs no scrolling. */
  rows: readonly (readonly RangeOption[])[]
}

/** Fixed ranges per row in the menu. */
const RANGES_PER_ROW = 4

const RANGE_LABELS: Record<'auto' | 'plan', string> = { auto: 'Auto', plan: 'Whole plan' }
const rangeLabel = (choice: RangeChoice) =>
  choice === 'auto' || choice === 'plan' ? RANGE_LABELS[choice] : `${choice} nm`

/**
 * The range button's text and its menu's choices, the current one selected; Whole plan only
 * while a flight plan is shown.
 */
export function rangeMenu(choice: RangeChoice, hasPlan = false): RangeMenu {
  const choices: RangeChoice[] = ['auto', ...(hasPlan ? ['plan' as const] : []), ...MENU_RANGES]
  const options = choices.map((value) => ({
    value,
    label: rangeLabel(value),
    selected: value === choice,
  }))
  const modes = options.filter((o) => o.value === 'auto' || o.value === 'plan')
  const ranges = options.filter((o) => o.value !== 'auto' && o.value !== 'plan')
  const rows: RangeOption[][] = [modes]
  for (let k = 0; k < ranges.length; k += RANGES_PER_ROW) {
    rows.push(ranges.slice(k, k + RANGES_PER_ROW))
  }
  return { buttonText: `Range: ${rangeLabel(choice)}`, options, rows }
}

/** A saved range that is no longer offered reads as Auto. */
export function rangeChoice(saved: unknown): RangeChoice {
  if (saved === 'plan') return 'plan'
  return MENU_RANGES.find((r) => r === saved) ?? 'auto'
}

/** On Auto, a distance must sit within this share of the ring's radius. */
const FIT = 0.85

/** The smallest of these ranges that holds a distance well inside the ring. */
const fitting = (nm: number | undefined, ranges: readonly RangeNm[]) =>
  nm === undefined ? undefined : ranges.find((r) => nm <= r * FIT)

/**
 * The range Auto picks: the smallest that holds the picked runway (up to 40 nm), else the
 * next fix of the flight plan (up to 320 nm); undefined when neither fits.
 */
export function autoRangeNm(
  runwayNm: number | undefined,
  nextFixNm?: number | undefined,
): RangeNm | undefined {
  return fitting(runwayNm, RUNWAY_RANGES) ?? fitting(nextFixNm, MENU_RANGES)
}

/**
 * The range that holds the whole flight plan, its farthest fix well inside the ring: rounded
 * up to a round number (to 10 nm up to 100, 50 up to 500, then 100), so the plan fills the
 * ring. At least 5 nm.
 */
export function planRangeNm(farthestNm: number): number {
  const nm = Math.max(5, farthestNm / FIT)
  const step = nm <= 100 ? 10 : nm <= 500 ? 50 : 100
  return Math.max(5, Math.ceil(nm / step) * step)
}

/** The largest range the menu offers: Auto's fallback for a flight plan farther off. */
export const LARGEST_MENU_RANGE: RangeNm = 320

/** The aircraft's size at a range: the next menu range's at or above it. */
function aircraftScale(rangeNm: number): number {
  const range = MENU_RANGES.find((r) => r >= rangeNm) ?? 320
  return AIRCRAFT_SCALES[range]
}

/** The range ring for a range. */
export function rangeRing(rangeNm: number): RangeRing {
  return {
    rangeNm,
    rangeText: `${rangeNm} nm`,
    halfRangeText: `${rangeNm / 2} nm`,
    aircraftScale: aircraftScale(rangeNm),
  }
}

const RAD = Math.PI / 180
const METRES_PER_NM = 1852

/**
 * Positions around the aircraft: `pxPerNm`, turned so `upDeg` is at the top. Each at its
 * great-circle bearing and distance from the aircraft, so a whole long flight plan keeps
 * its shape.
 */
export function aroundAircraft(
  aircraft: { lat: number; lon: number },
  pxPerNm: number,
  upDeg = 0,
): CompassProjection {
  return (p) => {
    const nm = greatCircleNm(aircraft, p) * pxPerNm
    const deg = (initialBearingDeg(aircraft, p) - upDeg) * RAD
    return { x: Math.sin(deg) * nm, y: -Math.cos(deg) * nm }
  }
}

/** A point `nm` from `p` along `headingDeg` (flat). */
function offset(p: { lat: number; lon: number }, headingDeg: number, nm: number) {
  return {
    lat: p.lat + (Math.cos(headingDeg * RAD) * nm) / 60,
    lon: p.lon + (Math.sin(headingDeg * RAD) * nm) / (60 * Math.cos(p.lat * RAD)),
  }
}

/** The runway end's threshold: half the runway back from its centre along the landing heading. */
export function thresholdOf(end: LandingEnd): { lat: number; lon: number } {
  const centre = { lat: end.runway.latitude, lon: end.runway.longitude }
  return offset(centre, end.headingDeg, -end.runway.length / METRES_PER_NM / 2)
}

/** The course is drawn this far out from the threshold, nm. */
const COURSE_NM = 10
/**
 * Beside the runway: label lines as one block (line height px), this far clear of the
 * runway whatever its angle (px).
 */
const LABEL_LINE_PX = 12
const LABEL_GAP_PX = 6
/** About how wide the block is, px: characters × font px × this (mono, 11 px). */
const LABEL_CHAR_PX = 11 * 0.62
/** Nothing is drawn this close to the ring (px), so text stays inside it. */
const RING_MARGIN_PX = 6

/** The part of a→b inside a circle of radius r around 0,0; undefined when none is. */
export function clipToCircle(
  a: CompassPoint,
  b: CompassPoint,
  r: number,
): CompassSegment | undefined {
  const dx = b.x - a.x
  const dy = b.y - a.y
  // |a + t·d| = r → t² d·d + 2t a·d + a·a − r² = 0
  const qa = dx * dx + dy * dy
  const qb = 2 * (a.x * dx + a.y * dy)
  const qc = a.x * a.x + a.y * a.y - r * r
  if (qa === 0) return qc <= 0 ? { x1: a.x, y1: a.y, x2: b.x, y2: b.y } : undefined
  const disc = qb * qb - 4 * qa * qc
  if (disc <= 0) return undefined
  const root = Math.sqrt(disc)
  const t1 = Math.max(0, (-qb - root) / (2 * qa))
  const t2 = Math.min(1, (-qb + root) / (2 * qa))
  if (t1 >= t2) return undefined
  return { x1: a.x + dx * t1, y1: a.y + dy * t1, x2: a.x + dx * t2, y2: a.y + dy * t2 }
}

/**
 * A runway end and its approach course (10 nm out from the threshold), projected and cut at
 * the ring (`ringR` px). Drawn along the runway's true heading (an offset localizer is drawn
 * along its runway).
 */
export function runwayApproach(
  project: CompassProjection,
  end: LandingEnd,
  ringR: number,
  /** The flight plan lands here: its ILS is drawn as the plan's. */
  isPlan: boolean,
  /** Label lines written beside the runway while it's in range (the airport's code…). */
  labelLines: readonly string[] = [],
): RunwayApproachShape {
  const threshold = thresholdOf(end)
  const t = project(threshold)
  const f = project(offset(threshold, end.headingDeg, end.runway.length / METRES_PER_NM))
  const out = project(offset(threshold, end.headingDeg, -COURSE_NM))
  const inner = ringR - RING_MARGIN_PX
  const inRange = Math.hypot(t.x, t.y) <= inner
  // The runway as drawn (cut at the ring): the label goes beside what shows.
  const shown = clipToCircle(t, f, ringR)
  const label =
    inRange && shown
      ? besideRunway({ x: shown.x1, y: shown.y1 }, { x: shown.x2, y: shown.y2 }, labelLines, inner)
      : []
  const kind: ApproachKind = end.kind === 'none' ? 'plain' : isPlan ? 'plan' : 'ils'
  return { runway: shown, course: clipToCircle(t, out, ringR), kind, inRange, label }
}

/**
 * The label lines as one block beside the runway t→f, clear of it by the block's own size:
 * past its far end, else to either side of its middle; the first spot inside the ring
 * (`inner` px from the centre). None when no spot fits.
 */
function besideRunway(
  t: CompassPoint,
  f: CompassPoint,
  lines: readonly string[],
  inner: number,
): { text: string; x: number; y: number }[] {
  if (lines.length === 0) return []
  let widest = 0
  for (const line of lines) widest = Math.max(widest, line.length)
  const w = widest * LABEL_CHAR_PX
  const h = lines.length * LABEL_LINE_PX
  const rl = Math.hypot(f.x - t.x, f.y - t.y) || 1
  const ox = (f.x - t.x) / rl
  const oy = (f.y - t.y) / rl
  const mid = { x: (t.x + f.x) / 2, y: (t.y + f.y) / 2 }
  // From a point, out along (dx, dy) far enough for the block to clear it.
  const spot = (from: CompassPoint, dx: number, dy: number) => {
    const d = LABEL_GAP_PX + (Math.abs(dx) * w) / 2 + (Math.abs(dy) * h) / 2
    return { x: from.x + dx * d, y: from.y + dy * d }
  }
  const spots = [spot(f, ox, oy), spot(mid, -oy, ox), spot(mid, oy, -ox)]
  // Inside the ring: all four corners of the block.
  const fits = (c: CompassPoint) =>
    [-1, 1].every((sx) =>
      [-1, 1].every((sy) => Math.hypot(c.x + (sx * w) / 2, c.y + (sy * h) / 2) <= inner),
    )
  const centre = spots.find(fits)
  if (!centre) return []
  const top = centre.y - h / 2 + LABEL_LINE_PX / 2
  return lines.map((text, i) => ({ text, x: centre.x, y: top + i * LABEL_LINE_PX }))
}

/** Where the range labels may go, degrees as drawn (0 up): lower right, else lower left. */
const RANGE_LABEL_SIDES = [140, 220]

/**
 * The side for the range labels (degrees as drawn): the one furthest from what else sits on
 * the ring there, the airport's marker and the wind arrow (degrees as drawn; none: free).
 */
export function rangeLabelDeg(...taken: (number | undefined)[]): number {
  const clearance = (side: number) => {
    let nearest = 180
    for (const deg of taken) {
      if (deg === undefined) continue
      const d = Math.abs((((side - deg) % 360) + 360) % 360)
      nearest = Math.min(nearest, d > 180 ? 360 - d : d)
    }
    return nearest
  }
  const [right = 140, left = 220] = RANGE_LABEL_SIDES
  return clearance(left) > clearance(right) + 20 ? left : right
}
