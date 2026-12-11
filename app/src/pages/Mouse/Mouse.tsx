import { Badge, Card, Container, Typography } from '@nobs/ui'
import { DeadzoneCard, FilterOptionsCard } from '~/pages/Mouse/components'
import { connectionBadge } from '~/pages/Mouse/domain'
import { useCursorCloak } from '~/pages/Mouse/hooks'

const ABOUT =
  'Nobs CursorCloak, a small Windows app, holds the mouse cursor still while a motion rig only shakes the mouse, so it stays out of your view in VR. Move the mouse on purpose and the cursor follows.'
const NOT_RUNNING =
  'Start Nobs CursorCloak on this PC (Start menu, or let it start with Windows) to see and tune it here. SimTools works the same without it.'

/**
 * Mouse page: the Nobs CursorCloak app, if it runs on this PC. Whether it is connected, then
 * its deadzone (the circle diagram, radius, calibrate) and the filter's settings, changed in
 * the app at once. The app works on its own; this page is for tuning it without leaving the sim.
 */
export function Mouse() {
  const { connection, status, updateSettings, calibrate } = useCursorCloak()
  const badge = connectionBadge(connection)
  const connected = connection === 'connected' && status !== undefined
  const versionNote = connected && (
    <Typography variant="caption" color="dim">
      CursorCloak {status.version}
    </Typography>
  )
  const notRunning = connection === 'offline' && (
    <Typography variant="caption" color="mid">
      {NOT_RUNNING}
    </Typography>
  )
  const deadzone = connected && (
    <DeadzoneCard
      status={status}
      onRadiusChange={(radiusPx) => updateSettings({ radiusPx })}
      onCalibrate={calibrate}
    />
  )
  const options = connected && (
    <FilterOptionsCard
      settings={status.settings}
      limits={status.limits}
      onChange={updateSettings}
    />
  )
  const connectionBadgeElement = (
    <Badge tone={badge.tone} dot pulse={connection === 'connected'}>
      {badge.label}
    </Badge>
  )

  return (
    <Container maxWidth="sm">
      <Card title="CursorCloak" hint={ABOUT} actions={connectionBadgeElement}>
        {notRunning}
        {versionNote}
      </Card>
      {deadzone}
      {options}
    </Container>
  )
}
