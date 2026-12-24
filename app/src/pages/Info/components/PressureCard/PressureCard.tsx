import { Card, Readout, ReadoutGroup } from '@nobs/ui'
import type { PressureCardView } from '~/pages/Info/domain'

interface PressureCardProps {
  pressure: PressureCardView
}

/**
 * A sea-level pressure (QNH) in hPa and inHg side by side: where the aircraft is, or at an
 * airport (its METAR).
 */
export function PressureCard(props: PressureCardProps) {
  const { pressure } = props

  return (
    <Card title={pressure.title} hint={pressure.hint}>
      <ReadoutGroup divided>
        <Readout label="QNH" help={pressure.qnhHelp} value={pressure.readouts.hpa} unit="hPa" />
        <Readout
          label="Altimeter"
          help={pressure.altimeterHelp}
          helpLabel="What is Altimeter?"
          value={pressure.readouts.inhg}
          unit="inHg"
        />
      </ReadoutGroup>
    </Card>
  )
}
