import { useFlightPlanRoute } from '~/flightPlan'
import { type FlightPlanView, ilsEndNamed, planFixes, planRunwayName } from '~/pages/Info/domain'
import { useAirportData } from './useAirportData'

/**
 * The flight plan for the wind graphic while it's shown: its fixes, and its destination
 * runway's ILS (the destination airport loaded for its runways). Nothing is read while off.
 */
export function useFlightPlanView(enabled: boolean): FlightPlanView | undefined {
  const { state } = useFlightPlanRoute(enabled)
  const route = enabled && state.status === 'ready' ? state.route : undefined
  const destination = route?.plan.destinationAirport.ident
  const { runways } = useAirportData(destination ? { ident: destination } : null)
  if (!route) return undefined
  const runway = planRunwayName(route.plan.destinationRunway)
  const fixes = planFixes(route.waypoints, [
    route.plan.departureAirport.ident,
    route.plan.destinationAirport.ident,
  ])
  return { fixes, ils: ilsEndNamed(runways, runway) }
}
