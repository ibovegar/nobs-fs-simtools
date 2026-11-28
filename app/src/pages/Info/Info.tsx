import { Container, Stack } from '@nobs/ui'
import { AircraftCard, CallsignCard, PressureCard } from './components'
import { WindPanel } from './containers'
import { useAircraftSpeeds, useInfo, usePressure } from './hooks'

/**
 * Info page: what the pilot enters once and wants to keep, starting with the callsign
 * (saved in the sim's storage, so it is still there after closing the sim), and the
 * aircraft loaded in the sim (which SimTools' per-aircraft data follows) with its speeds
 * to fly, the wind (WindPanel: the aircraft's or an airport's) and the barometric
 * pressure (QNH) where it is.
 */
export function Info() {
  const { callsign, setCallsign } = useInfo()
  const { aircraft, title, speeds } = useAircraftSpeeds()
  const pressure = usePressure()
  // Left out for an aircraft without speeds to show (the Rafale).
  const aircraftCard = !aircraft?.hideInfoCard && (
    <AircraftCard aircraftName={aircraft?.name} simTitle={title} speeds={speeds} />
  )

  return (
    <Container maxWidth={false}>
      <Stack>
        <CallsignCard callsign={callsign} onChange={setCallsign} />
        {aircraftCard}
        <WindPanel />
        <PressureCard pressure={pressure} />
      </Stack>
    </Container>
  )
}
