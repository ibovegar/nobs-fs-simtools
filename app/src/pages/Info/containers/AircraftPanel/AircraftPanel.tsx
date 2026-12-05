import { Stack } from '@nobs/ui'
import { AircraftCard, CallsignCard, PressureCard } from '~/pages/Info/components'
import { useAircraftSpeeds, useInfo, usePressure } from '~/pages/Info/hooks'

/**
 * The Info page's Aircraft tab: the callsign (saved in the sim's storage, so it is still
 * there after closing the sim), the aircraft loaded in the sim (which SimTools'
 * per-aircraft data follows) with its speeds to fly, and the barometric pressure (QNH)
 * where it is.
 */
export function AircraftPanel() {
  const { callsign, setCallsign } = useInfo()
  const { aircraft, title, speeds } = useAircraftSpeeds()
  const pressure = usePressure()
  // Left out for an aircraft without speeds to show (the Rafale).
  const aircraftCard = !aircraft?.hideInfoCard && (
    <AircraftCard aircraftName={aircraft?.name} simTitle={title} speeds={speeds} />
  )

  return (
    <Stack>
      <CallsignCard callsign={callsign} onChange={setCallsign} />
      {aircraftCard}
      <PressureCard pressure={pressure} />
    </Stack>
  )
}
