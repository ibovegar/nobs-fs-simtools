import { Container, PageHeader, SegmentedControl } from '@nobs/ui'
import { AircraftPanel, WindPanel } from './containers'
import { useInfoTab } from './hooks'

const TABS = [
  { value: 'aircraft', label: 'Aircraft' },
  { value: 'airport', label: 'Airport' },
] as const

/**
 * Info page, as two tabs (the open one is remembered): Aircraft (AircraftPanel: callsign,
 * the sim's aircraft and its speeds, QNH) and Airport (WindPanel: the nav display, with
 * the aircraft's or a picked airport's wind). Only the open tab reads the sim. Fills the
 * panel's height, so the Airport tab's card (and its nav display) can grow into it.
 */
export function Info() {
  const [tab, setTab] = useInfoTab()

  return (
    <Container maxWidth={false} fill>
      <PageHeader>
        <SegmentedControl label="Info tab" options={TABS} value={tab} onChange={setTab} size="sm" />
      </PageHeader>
      {tab === 'airport' ? <WindPanel /> : <AircraftPanel />}
    </Container>
  )
}
