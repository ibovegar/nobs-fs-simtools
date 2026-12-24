import {
  type AirportCandidate,
  type RangeChoice,
  rangeChoice,
  rememberRecent,
} from '~/pages/Info/domain'
import { usePersistentState } from '~/storage'

export type WindSource = 'aircraft' | 'airport'

interface WindSourceState {
  source: WindSource
  /** The last airport picked; kept when switching back to the aircraft. */
  airport: AirportCandidate | null
  /** The wind graph is drawn heading up (else north up), for the aircraft or an airport. */
  headingUp: boolean
  /** The aircraft view's range ring around a drawn ILS: Auto or a fixed range (added later). */
  range?: RangeChoice
  /** The flight plan is drawn in the graphic (added later). */
  showPlan?: boolean
  /** The airports shown lately, latest first (added later). */
  recent?: AirportCandidate[]
}

const DEFAULT_SOURCE: WindSourceState = {
  source: 'aircraft',
  airport: null,
  headingUp: false,
  range: 'auto',
  showPlan: false,
}

/**
 * Whose wind the wind card shows: the aircraft's, or a picked airport's; whether the graph
 * is drawn heading up; the range ring's range around a drawn ILS; and whether the flight
 * plan is drawn. Saved at once, so reopening SimTools shows the same.
 */
export function useWindSource() {
  const [stored, setStored] = usePersistentState<WindSourceState>('info.wind.v1', DEFAULT_SOURCE, {
    debounceMs: 0,
  })
  const state: WindSourceState = { ...DEFAULT_SOURCE, ...stored }
  const airport = state.airport
  const source: WindSource = state.source === 'airport' && airport ? 'airport' : 'aircraft'
  // Saved before the list was kept: the last airport is the one recent airport.
  const recent = state.recent ?? (airport ? [airport] : [])

  return {
    source,
    airport,
    recent,
    headingUp: state.headingUp,
    setHeadingUp: (headingUp: boolean) => setStored((prev) => ({ ...prev, headingUp })),
    range: rangeChoice(state.range),
    setRange: (range: RangeChoice) => setStored((prev) => ({ ...prev, range })),
    showPlan: state.showPlan === true,
    setShowPlan: (showPlan: boolean) => setStored((prev) => ({ ...prev, showPlan })),
    showAircraft: () => setStored((prev) => ({ ...prev, source: 'aircraft' })),
    showAirport: (picked: AirportCandidate) =>
      setStored((prev) => ({
        ...prev,
        source: 'airport',
        airport: picked,
        recent: rememberRecent(prev.recent ?? (prev.airport ? [prev.airport] : []), picked),
      })),
  }
}
