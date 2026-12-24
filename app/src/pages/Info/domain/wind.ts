// The wind card: the wind at the aircraft (with its heading) or at an airport (from its
// METAR, with its runways), as a north-up (or heading-up) graphic with the wind's figures
// at the arrow, and the other one (airport or aircraft) on the ring. Every bearing is true
// (the sim's wind and METARs are true). Pure.

import { greatCircleNm } from '~/flightPlan/domain'
import {
  aroundAircraft,
  autoRangeNm,
  LARGEST_MENU_RANGE,
  planRangeNm,
  type RangeChoice,
  type RangeRing,
  type RunwayApproachShape,
  rangeRing,
  runwayApproach,
  thresholdOf,
} from './ilsApproach'
import {
  type IlsRunwayInput,
  ilsFrequencyByEnd,
  type LandingEnd,
  sameRunwayEnd,
} from './ilsFrequencies'
import { nextFixNm, type PlanFix, type PlanRouteShape, planRoute } from './planOverlay'
import {
  type AircraftFix,
  type ApproachLine,
  aircraftMarker,
  approachLines,
  bearingText,
  type MarkedAirport,
  type RingMarker,
} from './ringMarkers'
import { type RunwayShape, runwayDiagram, runwayDiagramProjection } from './runwayDiagram'

export { bearingText }

/** Below this the wind is calm: no direction to show. */
export const CALM_KT = 1

/** The runway diagram's radius in the graphic (px, unscaled): most of the compass ring. */
export const RUNWAY_DIAGRAM_R = 86

/** The compass ring's radius in the graphic (px, unscaled). */
export const COMPASS_RING_R = 120

/** A runway's extended centreline starts this far past its threshold: clear of its number. */
const APPROACH_GAP_PX = 24
/** The extended centrelines run this far past the ring, px: they show clearly. */
const APPROACH_PAST_RING_PX = 32

/** The wind's figures, at the arrow's tail (or under the compass without an arrow). */
export interface WindText {
  /** Where it blows from: '250°'; 'VRB', 'Calm'; '—' without a value. */
  direction: string
  /** '14 kt', '18G27 kt'; undefined when calm or unknown. */
  speed: string | undefined
}

export interface WindView {
  /** In the middle: the aircraft on its heading, or the airport's runways. */
  center: 'aircraft' | 'airport'
  /** The wind arrow (degrees from north, where it blows from); none without a direction. */
  arrowDeg: number | undefined
  /** How strong the wind is, 0–1 (full at 30 kt): the arrow's length. */
  strength: number | undefined
  windText: WindText
  /** The aircraft, turned to it; none without a heading (or at an airport). */
  headingDeg: number | undefined
  /** An airport's runways, to scale; none for the aircraft (or before they're loaded). */
  runways: readonly RunwayShape[]
  /**
   * The bearing drawn at the top: 0 north up; the aircraft's heading when heading-up (the
   * compass and the wind turn with it, the aircraft points up).
   */
  upDeg: number
  /**
   * On the ring: the picked airport (seen from the aircraft), or the aircraft (seen from
   * the airport); none when unknown or too close to point at.
   */
  marker: RingMarker | undefined
  /** The extended centrelines of the runway ends to land on, out to the ring. */
  approaches: readonly ApproachLine[]
  /**
   * The aircraft's view: the ring as a range ring around the aircraft, everything below
   * drawn to its scale; none when nothing is near enough to draw (then not to scale).
   */
  rangeRing?: RangeRing | undefined
  /** The aircraft's view: the picked airport's landing runway and its approach. */
  approach?: RunwayApproachShape | undefined
  /** With the flight plan shown: its legs and fixes. */
  planRoute?: PlanRouteShape | undefined
  /** With the flight plan shown: its destination runway's ILS (when not `approach` itself). */
  planIls?: RunwayApproachShape | undefined
}

/** The flight plan to show in the graphic: its fixes, and its destination runway's ILS. */
export interface FlightPlanView {
  fixes: readonly PlanFix[]
  ils: LandingEnd | undefined
}

/** The wind is drawn at full strength from this speed on. */
const FULL_STRENGTH_KT = 30

/** How strong the wind looks, 0–1: a light breeze short, 30 kt or more at full length. */
export function windStrength(kt: number): number {
  return Math.max(0.25, Math.min(1, kt / FULL_STRENGTH_KT))
}

const known = (v: number | undefined): v is number => v !== undefined && Number.isFinite(v)

const NO_WIND: WindText = { direction: '—', speed: undefined }
const CALM: WindText = { direction: 'Calm', speed: undefined }

/** The wind at the aircraft, with its heading; north up, or heading up. */
export function windView(
  windFromDeg: number | undefined,
  windKt: number | undefined,
  headingDeg: number | undefined,
  /** Draw the aircraft's heading at the top instead of north (needs a heading). */
  headingUp = false,
  /** The picked airport on the ring. */
  marker?: RingMarker,
): WindView {
  const heading = known(headingDeg) ? headingDeg : undefined
  const still = {
    center: 'aircraft' as const,
    headingDeg: heading,
    upDeg: headingUp && heading !== undefined ? heading : 0,
    runways: [],
    marker,
    approaches: [],
    arrowDeg: undefined,
    strength: undefined,
  }
  if (!known(windKt) || windKt < 0 || !known(windFromDeg)) return { ...still, windText: NO_WIND }
  if (windKt < CALM_KT) return { ...still, windText: CALM }
  return {
    ...still,
    arrowDeg: windFromDeg,
    strength: windStrength(windKt),
    windText: { direction: bearingText(windFromDeg), speed: `${Math.round(windKt)} kt` },
  }
}

/** The wind part of a METAR, as the sim reports it (speeds in `windSpeedUnits`). */
export interface MetarWind {
  hour: number
  min: number
  windDir?: number
  windSpeed?: number
  gust?: number
  /** -1 not given, 0 knots, 1 metres per second, 2 km/h. */
  windSpeedUnits: number
  vrb: boolean
  /** The raw METAR text (its pressure group: Q1013 / A2992). */
  metarString?: string
}

/** An airport's METAR as the wind card follows it. */
export type MetarState =
  | { status: 'loading' }
  | { status: 'none' }
  | { status: 'ready'; metar: MetarWind }

const KT_PER_UNIT: Record<number, number> = { 0: 1, 1: 1.943_844, 2: 0.539_957 }

/** A METAR speed in knots (a speed without a unit is taken as knots). */
export function metarKnots(speed: number, units: number): number {
  return speed * (KT_PER_UNIT[units] ?? 1)
}

/** Where the aircraft is, for an airport's wind: on its ring, and heading up. */
export interface AirportViewOptions {
  /** The airport shown, with its position (for the aircraft marker). */
  airport?: MarkedAirport | null
  aircraft?: AircraftFix
  /** The aircraft's heading at the top, as the runways look from the cockpit (else north up). */
  headingUp?: boolean
  /** The flight plan, when shown: drawn at the runways' scale. */
  plan?: FlightPlanView | undefined
}

/**
 * The wind at an airport, from its METAR, with its runways (the one to land on, with the
 * most headwind, marked, its centreline extended to the ring), and the aircraft on the
 * ring on the side it is.
 */
export function airportWindView(
  state: MetarState,
  /** With their ILS / localizers: each frequency is written at its runway end. */
  runways: readonly IlsRunwayInput[] = [],
  /** The flight plan's runway end at this airport ('19R'). */
  plannedRunway?: string,
  options: AirportViewOptions = {},
): WindView {
  const { airport = null, aircraft, headingUp = false, plan } = options
  const heading = aircraft && known(aircraft.headingDeg) ? aircraft.headingDeg : undefined
  // As on a chart, north up; or heading up, as seen from the aircraft.
  const upDeg = headingUp && heading !== undefined ? heading : 0
  const ilsByEnd = ilsFrequencyByEnd(runways)
  const diagram = (wind?: { fromDeg: number; kt: number }) => {
    const shapes = runwayDiagram(runways, RUNWAY_DIAGRAM_R, wind, plannedRunway, upDeg, ilsByEnd)
    return {
      runways: shapes,
      approaches: approachLines(
        shapes,
        APPROACH_GAP_PX,
        COMPASS_RING_R,
        COMPASS_RING_R + APPROACH_PAST_RING_PX,
      ),
    }
  }
  // The flight plan at the runways' scale: its legs run out to the ring; the destination's
  // ILS course (its runway is drawn already).
  const project = plan && runwayDiagramProjection(runways, RUNWAY_DIAGRAM_R, upDeg, ilsByEnd)
  const planIls = plan?.ils
  const planIlsHere =
    planIls &&
    runways.some(
      (r) => r.latitude === planIls.runway.latitude && r.longitude === planIls.runway.longitude,
    )
  const planLayer = project && {
    planRoute: planRoute(plan.fixes, project, COMPASS_RING_R),
    planIls: planIlsHere
      ? { ...runwayApproach(project, planIls, COMPASS_RING_R, true), runway: undefined }
      : undefined,
  }
  const still = {
    center: 'airport' as const,
    headingDeg: undefined,
    upDeg,
    marker: aircraft ? aircraftMarker(aircraft, airport) : undefined,
    ...planLayer,
    ...diagram(),
    arrowDeg: undefined,
    strength: undefined,
  }
  if (state.status !== 'ready') return { ...still, windText: NO_WIND }
  const { metar } = state
  const kt =
    metar.windSpeed === undefined ? undefined : metarKnots(metar.windSpeed, metar.windSpeedUnits)
  if (kt === undefined) return { ...still, windText: NO_WIND }
  if (Math.round(kt) < CALM_KT) return { ...still, windText: CALM }

  const gust =
    metar.gust === undefined ? '' : `G${Math.round(metarKnots(metar.gust, metar.windSpeedUnits))}`
  const speed = `${Math.round(kt)}${gust} kt`
  const direction = metar.vrb || metar.windDir === undefined ? undefined : metar.windDir
  if (direction === undefined) {
    return { ...still, windText: { direction: 'VRB', speed } }
  }
  return {
    ...still,
    arrowDeg: direction,
    strength: windStrength(kt),
    windText: { direction: bearingText(direction), speed },
    ...diagram({ fromDeg: direction, kt }),
  }
}

/** Fix names are written up to this range (nm); farther out the route is a line with dots. */
const FIX_NAMES_MAX_RANGE = 40

export interface AircraftRangeOptions {
  aircraft: AircraftFix
  /** The picked airport's runway end to land on. */
  landing: LandingEnd | undefined
  range: RangeChoice
  /** The flight plan, when shown. */
  plan?: FlightPlanView | undefined
}

/**
 * The aircraft's view on a range ring (Auto: the smallest range that holds the picked
 * airport's runway, else the next fix of the flight plan, else 320 nm; Whole plan: out to
 * its farthest fix): the landing runway and its approach with the airport's label beside it (its ring
 * marker then left out), and with the flight plan shown, its legs, fixes and destination
 * ILS. Without anything near enough on Auto, the view as it was.
 */
export function withAircraftRange(view: WindView, options: AircraftRangeOptions): WindView {
  const { aircraft, landing, range, plan } = options
  if (!known(aircraft.lat) || !known(aircraft.lon)) return view
  const at = { lat: aircraft.lat, lon: aircraft.lon }
  const fixes = plan?.fixes ?? []
  const auto = () =>
    autoRangeNm(
      landing && greatCircleNm(at, thresholdOf(landing)),
      fixes.length > 0 ? nextFixNm(fixes, at, aircraft.headingDeg) : undefined,
    ) ?? (fixes.length > 0 ? LARGEST_MENU_RANGE : undefined)
  // The whole flight plan: out to its farthest fix (Auto without a plan).
  const wholePlan = () =>
    fixes.length > 0 ? planRangeNm(Math.max(...fixes.map((f) => greatCircleNm(at, f)))) : auto()
  const rangeNm = range === 'auto' ? auto() : range === 'plan' ? wholePlan() : range
  if (rangeNm === undefined || (!landing && fixes.length === 0)) return view

  const project = aroundAircraft(at, COMPASS_RING_R / rangeNm, view.upDeg)
  const landingIsPlan = sameRunwayEnd(landing, plan?.ils)
  const lines = view.marker?.lines ?? []
  const approach = landing && runwayApproach(project, landing, COMPASS_RING_R, landingIsPlan, lines)
  const planIls =
    plan?.ils && !landingIsPlan
      ? runwayApproach(project, plan.ils, COMPASS_RING_R, true)
      : undefined
  return {
    ...view,
    marker: approach?.inRange ? undefined : view.marker,
    rangeRing: rangeRing(rangeNm),
    approach,
    planRoute: plan
      ? planRoute(fixes, project, COMPASS_RING_R, rangeNm <= FIX_NAMES_MAX_RANGE)
      : undefined,
    planIls,
  }
}

/** A point on the compass: `radius` from its centre toward `bearingDeg` (y grows down). */
export function compassPoint(bearingDeg: number, radius: number): { x: number; y: number } {
  const rad = (bearingDeg * Math.PI) / 180
  return { x: Math.sin(rad) * radius, y: -Math.cos(rad) * radius }
}

const CARDINALS: Record<number, string> = { 0: 'N', 90: 'E', 180: 'S', 270: 'W' }

/** The compass's labels every 30°: the cardinal letters, else the degrees ('30', '120'). */
export function compassLabel(deg: number): { text: string; cardinal: boolean } {
  const cardinal = CARDINALS[deg]
  return cardinal ? { text: cardinal, cardinal: true } : { text: String(deg), cardinal: false }
}
