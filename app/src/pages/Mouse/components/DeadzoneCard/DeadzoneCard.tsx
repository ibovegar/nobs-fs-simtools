import { Badge, Button, Card, Field, Stack, Stepper, Typography } from '@nobs/ui'
import { useState } from 'react'
import {
  type CloakStatus,
  calibrateLabel,
  deadzoneDiagram,
  radiusAtPoint,
  stateView,
} from '~/pages/Mouse/domain'
import { DeadzoneDiagram } from './DeadzoneDiagram'

interface DeadzoneCardProps {
  status: CloakStatus
  onRadiusChange: (radiusPx: number) => void
  onCalibrate: () => void
}

const LEGEND =
  'Grey dots: mouse movement held back. Pink: the cursor moved. Dashed: the vibration peak; keep the pink ring just outside it.'

const RADIUS_HELP =
  'Movement that stays inside the ring is filtered out, so the cursor stays hidden. Too small: the rig wakes the cursor. Too large: you must move the mouse further before it follows.'

/**
 * The deadzone, under the app's name: what the filter does now (its badge, live: also the sign
 * that the app is connected), the circle diagram (press and drag to resize the
 * ring), its radius on a stepper, and Calibrate. While dragging, the ring follows the pointer
 * and the new radius is sent when it is let go.
 */
export function DeadzoneCard(props: DeadzoneCardProps) {
  const { status, onRadiusChange, onCalibrate } = props
  const [dragRadius, setDragRadius] = useState<number | undefined>(undefined)
  const { settings, limits } = status
  const radius = dragRadius ?? settings.radiusPx
  // While dragging, only the ring being set (the grown one would hide where it goes).
  const model = deadzoneDiagram(
    radius,
    status.vibrationPx,
    status.trail,
    limits.rangePx,
    dragRadius === undefined ? status.radiusNowPx : radius,
  )
  const state = stateView(status.state)
  const stateBadge = (
    <Badge tone={state.tone} dot pulse>
      {state.label}
    </Badge>
  )
  const calibrationResult = status.calibrationResult && (
    <Typography variant="caption" color="mid">
      {status.calibrationResult}
    </Typography>
  )

  const drag = (x: number, y: number) =>
    setDragRadius(radiusAtPoint(x, y, limits.rangePx, limits.radiusMin, limits.radiusMax))
  const endDrag = () => {
    if (dragRadius !== undefined && dragRadius !== settings.radiusPx) onRadiusChange(dragRadius)
    setDragRadius(undefined)
  }

  return (
    <Card title="CursorCloak" hint={state.description} actions={stateBadge} glow>
      <Stack gap={4}>
        <DeadzoneDiagram model={model} onDrag={drag} onDragEnd={endDrag} />
        <Typography variant="caption" color="dim">
          {LEGEND}
        </Typography>
        <Field label="Radius" help={RADIUS_HELP} helpSize="lg">
          <Stepper
            value={radius}
            onChange={onRadiusChange}
            steps={[1, 5]}
            min={limits.radiusMin}
            max={limits.radiusMax}
            unit="px"
          />
        </Field>
        <Button variant="soft" fullWidth disabled={status.calibrating} onClick={onCalibrate}>
          {calibrateLabel(status)}
        </Button>
        {calibrationResult}
      </Stack>
    </Card>
  )
}
