// Each runway end's ILS or localizer frequency, from the runways the sim loads for the
// airport: written at the runway ends in the wind graphic, and the landing one shown around
// the aircraft. Pure.

import { type RunwayInput, runwayEndNames } from './runwayDiagram'

/** A runway end's ILS / localizer as the sim reports it (msfs-sdk FacilityILSFrequency). */
export interface IlsInput {
  freqMHz?: number
  hasGlideslope?: boolean
}

/** A runway with its two ends' ILS / localizer, when the sim gave them. */
export interface IlsRunwayInput extends RunwayInput {
  primaryILSFrequency?: IlsInput
  secondaryILSFrequency?: IlsInput
}

/** A runway end to land on, with its ILS or localizer when it has one. */
export interface LandingEnd {
  /** '19R'. */
  name: string
  /** Degrees true, landing on it. */
  headingDeg: number
  /** A localizer without a glideslope is a LOC; 'none' without either. */
  kind: 'ILS' | 'LOC' | 'none'
  /** '110.30'; '' without an ILS. */
  frequency: string
  runway: IlsRunwayInput
}

/** Localizer frequencies are 108.10–111.95 MHz (0 or none: the end has none). */
const MIN_MHZ = 108
const MAX_MHZ = 112
const RAD = Math.PI / 180

/** Every runway end, with its ILS / localizer when it has one, in runway order ('01L', '01R'). */
function runwayEnds(runways: readonly IlsRunwayInput[]): LandingEnd[] {
  const ends: LandingEnd[] = []
  for (const runway of runways) {
    const [primary, secondary] = runwayEndNames(runway)
    const both = [
      { name: primary, headingDeg: runway.direction, ils: runway.primaryILSFrequency },
      { name: secondary, headingDeg: runway.direction + 180, ils: runway.secondaryILSFrequency },
    ]
    for (const { name, headingDeg, ils } of both) {
      const mhz = ils?.freqMHz
      const hasIls = mhz !== undefined && mhz >= MIN_MHZ && mhz < MAX_MHZ
      const kind = !hasIls ? 'none' : ils?.hasGlideslope ? 'ILS' : 'LOC'
      const frequency = hasIls ? mhz.toFixed(2) : ''
      ends.push({ name, headingDeg, kind, frequency, runway })
    }
  }
  ends.sort((a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : 0))
  return ends
}

/** Each runway end's ILS / localizer frequency ('19R' → '110.30'), for the runway diagram. */
export function ilsFrequencyByEnd(runways: readonly IlsRunwayInput[]): Record<string, string> {
  const byEnd: Record<string, string> = {}
  for (const end of runwayEnds(runways)) if (end.frequency) byEnd[end.name] = end.frequency
  return byEnd
}

/** Of these ends, the one with the most headwind; none without a wind. */
function mostHeadwind(ends: readonly LandingEnd[], windFromDeg: number | undefined) {
  if (windFromDeg === undefined) return undefined
  let best: LandingEnd | undefined
  let most = -Infinity
  for (const end of ends) {
    const headwind = Math.cos((windFromDeg - end.headingDeg) * RAD)
    if (headwind > most) {
      most = headwind
      best = end
    }
  }
  return best
}

/**
 * The runway end to land on: the flight plan's, else of the ends with an ILS / localizer the
 * one with the most headwind (or the only one), else of all ends the one with the most
 * headwind, else the longest runway's first end. Undefined without runways.
 */
export function landingRunwayEnd(
  runways: readonly IlsRunwayInput[],
  plannedRunway: string | undefined,
  /** Where the wind blows from, degrees true; undefined when calm or unknown. */
  windFromDeg: number | undefined,
): LandingEnd | undefined {
  const ends = runwayEnds(runways)
  const withIls = ends.filter((end) => end.kind !== 'none')
  const longest = ends.reduce<LandingEnd | undefined>(
    (best, end) => (!best || end.runway.length > best.runway.length ? end : best),
    undefined,
  )
  return (
    ends.find((end) => end.name === plannedRunway) ??
    mostHeadwind(withIls, windFromDeg) ??
    (withIls.length === 1 ? withIls[0] : undefined) ??
    mostHeadwind(ends, windFromDeg) ??
    longest
  )
}

/** The runway end called `name` ('19R') when it has an ILS / localizer; else undefined. */
export function ilsEndNamed(
  runways: readonly IlsRunwayInput[],
  name: string | undefined,
): LandingEnd | undefined {
  if (!name) return undefined
  return runwayEnds(runways).find((end) => end.name === name && end.kind !== 'none')
}

/** The same runway end (same name, same runway position). */
export function sameRunwayEnd(a: LandingEnd | undefined, b: LandingEnd | undefined): boolean {
  return (
    !!a &&
    !!b &&
    a.name === b.name &&
    a.runway.latitude === b.runway.latitude &&
    a.runway.longitude === b.runway.longitude
  )
}
