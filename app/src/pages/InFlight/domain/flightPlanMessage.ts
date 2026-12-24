// The Flight plan tab's message when there's no profile to show: no sim, still loading, no
// flight plan (and why SimBrief gave none), or a plan the sim couldn't resolve. Pure.

export type FlightPlanMessageStatus = 'unavailable' | 'loading' | 'none' | 'unresolved'

export interface FlightPlanMessageView {
  title: string
  text: string
  /** Reload is offered (the plan may come later). */
  canReload: boolean
}

const MESSAGES: Record<FlightPlanMessageStatus, { title: string; text: string }> = {
  unavailable: {
    title: 'No sim connection',
    text: 'The flight plan is read from MSFS. Open SimTools in the sim to see it here.',
  },
  loading: {
    title: 'Loading flight plan…',
    text: 'Reading the route, procedures and fixes from the sim.',
  },
  none: {
    title: 'No flight plan',
    text: 'Plan a route in the EFB or the World Map, or set your SimBrief Pilot ID in Settings. It shows up here automatically.',
  },
  unresolved: {
    title: "Couldn't load the route",
    text: "There is a flight plan, but the sim didn't give SimTools its airports and fixes. Try Reload in a moment.",
  },
}

/** The message for a status; with no flight plan, SimBrief's reason when it gave one. */
export function flightPlanMessage(
  status: FlightPlanMessageStatus,
  simbriefError?: string,
): FlightPlanMessageView {
  const { title, text } = MESSAGES[status]
  const withSimbrief =
    status === 'none' && simbriefError ? `${text} SimBrief: ${simbriefError}.` : text
  return { title, text: withSimbrief, canReload: status === 'none' || status === 'unresolved' }
}
