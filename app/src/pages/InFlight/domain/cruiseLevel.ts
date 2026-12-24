// The cruise altitude the Flight plan profile is planned at: the plan's, or the one the
// pilot set (ATC or the weather gave a new level), or an assumed one when the plan has
// none. Pure and unit-tested.
import { formatAltitude, TRANSITION_ALTITUDE_FT } from './format'
import { PROFILE_ASSUMPTIONS } from './profileAssumptions'

export type CruiseSource = 'plan' | 'pilot' | 'assumed'

export interface CruiseLevel {
  ft: number
  source: CruiseSource
  /** The plan's own cruise altitude; undefined when it has none. */
  planFt: number | undefined
}

/** The cruise stepper's range and steps (ft). */
export const CRUISE_MIN_FT = 1000
export const CRUISE_MAX_FT = 45_000
export const CRUISE_STEPS_FT = [500, 1000] as const

/** A pilot's pick only counts when it differs from the plan's. */
export function cruiseLevel(planFt: number | undefined, pilotFt: number | undefined): CruiseLevel {
  if (pilotFt !== undefined && pilotFt !== planFt) {
    return { ft: pilotFt, source: 'pilot', planFt }
  }
  if (planFt !== undefined) return { ft: planFt, source: 'plan', planFt }
  return { ft: PROFILE_ASSUMPTIONS.fallbackCruiseFt, source: 'assumed', planFt }
}

/** The cruise altitude in the route line: 'FL240', 'FL260 set', '10,000 assumed'. */
export function cruiseRouteText(level: CruiseLevel): string {
  const altitude = formatAltitude(level.ft)
  if (level.source === 'pilot') return `${altitude} set`
  if (level.source === 'assumed') return `${altitude} assumed`
  return altitude
}

/** The aircraft's altitude as a cruise level: to the nearest 500 ft, within the range. */
export function cruiseFromAltitude(altitudeFt: number): number {
  const rounded = Math.round(altitudeFt / 500) * 500
  return Math.min(CRUISE_MAX_FT, Math.max(CRUISE_MIN_FT, rounded))
}

export interface CruiseFieldView {
  help: string
  /** The stepper's unit: 'ft', or none for a flight level ('FL240'). */
  unit: string | undefined
  /** What the reset button returns to, for its name; undefined when there's nothing to reset. */
  resetWhat: string | undefined
}

/** Texts for the cruise altitude field. */
export function cruiseField(level: CruiseLevel): CruiseFieldView {
  const plan =
    level.planFt === undefined
      ? `The plan has no cruise altitude, so ${formatAltitude(level.ft)} is assumed.`
      : `The plan's is ${formatAltitude(level.planFt)}.`
  return {
    unit: level.ft >= TRANSITION_ALTITUDE_FT ? undefined : 'ft',
    help: `The altitude the profile, TOC and TOD are planned at. Change it when ATC or the weather gives you another level. ${plan}`,
    resetWhat:
      level.source !== 'pilot'
        ? undefined
        : level.planFt === undefined
          ? `cruise altitude to the assumed ${formatAltitude(PROFILE_ASSUMPTIONS.fallbackCruiseFt)}`
          : `cruise altitude to the plan's ${formatAltitude(level.planFt)}`,
  }
}
