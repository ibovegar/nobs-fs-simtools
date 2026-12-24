import { useState } from 'react'
import { WindCard } from '~/pages/Info/components'
import {
  type AirportSuggestion,
  airportDistances,
  airportLabel,
  airportMarker,
  airportQnh,
  airportQuery,
  airportWindView,
  landingRunwayEnd,
  rangeMenu,
  withAircraftRange,
} from '~/pages/Info/domain'
import {
  useAircraftFix,
  useAirportData,
  useAirportSearch,
  useAirportWind,
  useFlightPlanAirport,
  useFlightPlanView,
  useWind,
  useWindSource,
} from '~/pages/Info/hooks'
import { useSimKeyboardCapture } from '~/sim'

/**
 * The Airport tab: the wind card, with the picked airport's distances and QNH (from its
 * METAR), its ILS frequencies in the graphic, and the flight plan when shown. The wind card's state: whose wind is shown (the aircraft's, or a picked airport's METAR,
 * saved; the last airport stays in the field: a tap on it shows it again, the search
 * button beside it picks another),
 * and the airport dropdown while it's open. Only the wind shown is read from the
 * sim; the airport search runs only while the dropdown is open.
 */
export function WindPanel() {
  const {
    source,
    airport,
    headingUp,
    setHeadingUp,
    range,
    setRange,
    showPlan,
    setShowPlan,
    showAircraft,
    showAirport,
    recent,
  } = useWindSource()
  // With a flight plan: its departure runway at the start, its destination's after leaving.
  useFlightPlanAirport(showAirport)
  // UI-only: the dropdown and what is typed in it. Not saved: it starts closed.
  const [picking, setPicking] = useState(false)
  const [query, setQuery] = useState('')
  // While picking: the keypad is docked (it can be hidden to see the whole list).
  const [keypadShown, setKeypadShown] = useState(true)
  const keyboardCapture = useSimKeyboardCapture()

  const shownAirport = source === 'airport' ? airport : null
  // Where the aircraft is: for the airport on the aircraft's ring, or the aircraft on the
  // airport's, and the flight plan around it (read only when there is one of them to draw).
  const aircraft = useAircraftFix(airport !== null || showPlan)
  // The flight plan, while shown: its fixes and its destination's ILS.
  const plan = useFlightPlanView(showPlan)
  const aircraftWind = useWind(source === 'aircraft', headingUp, airportMarker(aircraft, airport))
  // Read for any picked airport: its QNH is shown in both views, its wind in its own.
  const metar = useAirportWind(airport)
  // Loaded for any picked airport: its elevation gives the DME distance in both views.
  const { runways, elevationM } = useAirportData(airport)
  const { groups, status } = useAirportSearch(picking, query, recent)

  const landing = landingRunwayEnd(runways, airport?.runway, aircraftWind.arrowDeg)
  const view = shownAirport
    ? airportWindView(metar, runways, shownAirport.runway, {
        airport: shownAirport,
        aircraft,
        headingUp,
        plan,
      })
    : // The picked airport's landing runway and the flight plan, to scale on a range ring.
      withAircraftRange(aircraftWind, { aircraft, landing, range, plan })
  // The range ring's range: only in the aircraft's view, with a runway or a plan to draw.
  const rangeButton =
    source === 'aircraft' && (landing || plan) ? rangeMenu(range, plan !== undefined) : undefined
  const qnh = airport ? airportQnh(metar, airport.ident) : undefined
  const distances = airportDistances(aircraft, airport, elevationM)
  // The last airport stays in the field while the aircraft's wind is shown.
  const rememberedAirport = airport ? airportLabel(airport) : ''

  // Always hand the sim its input back: the field may never have had focus (opened from
  // the search button, typed on the keypad), so its blur can't be relied on.
  const closePicker = () => {
    keyboardCapture.onBlur()
    setPicking(false)
    setQuery('')
  }
  // The keypad, the airports picked lately and the airports near you.
  const openPicker = () => {
    if (picking) return
    keyboardCapture.onFocus()
    setKeypadShown(true)
    setPicking(true)
  }
  // A tap on the field: back to the last airport; without one, the dropdown to pick one.
  // (The search button beside it opens the dropdown to pick another.)
  const tapField = () => {
    // Picking with the keypad hidden: a tap on the field brings it back.
    if (picking) {
      setKeypadShown(true)
      return
    }
    if (airport) showAirport(airport)
    else openPicker()
  }
  const selectAirport = (suggestion: AirportSuggestion) => {
    showAirport(suggestion.airport)
    closePicker()
  }
  const selectAircraft = () => {
    showAircraft()
    closePicker()
  }

  return (
    <WindCard
      view={view}
      distances={distances}
      qnh={qnh}
      aircraftSelected={source === 'aircraft'}
      headingUp={headingUp}
      onHeadingUpChange={setHeadingUp}
      showPlan={showPlan}
      onShowPlanChange={setShowPlan}
      rangeMenu={rangeButton}
      onRangeChange={setRange}
      fieldText={picking ? query : rememberedAirport}
      picking={picking}
      suggestionGroups={groups}
      status={status}
      onShowAircraft={selectAircraft}
      onFieldTap={tapField}
      onOpenPicker={openPicker}
      onFieldBlur={keyboardCapture.onBlur}
      onQueryChange={(text) => setQuery(airportQuery(text))}
      onSelectAirport={selectAirport}
      onClosePicker={closePicker}
      keypadShown={keypadShown}
      onKeypadShownChange={setKeypadShown}
    />
  )
}
