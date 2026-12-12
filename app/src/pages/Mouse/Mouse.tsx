import { Badge, Card, Container } from '@nobs/ui'
import { DeadzoneCard, FilterOptionsCard, MouseOffCard } from '~/pages/Mouse/components'
import { connectionBadge } from '~/pages/Mouse/domain'
import { useCursorCloak } from '~/pages/Mouse/hooks'

const NOT_RUNNING =
  'Start Nobs CursorCloak on this PC (Start menu, or let it start with Windows) to tune it here.'

/**
 * The CursorCloak page (opened from the apps menu): the Nobs CursorCloak app's deadzone (the
 * circle diagram, radius, calibrate) and the filter's settings, changed in the app at once.
 * Connected, the deadzone card's badge shows what the filter does live (Holding / Following);
 * while the app doesn't answer, one card with a "Not running" badge takes the page's place.
 * Turning the mouse off has its own card, from an app that can (CursorCloak 0.3.0 and later).
 */
export function Mouse() {
  const { connection, status, updateSettings, calibrate, setMouseOff, pickWakeButton } =
    useCursorCloak()
  const badge = connectionBadge(connection)

  if (connection !== 'connected' || status === undefined) {
    const badgeElement = (
      <Badge tone={badge.tone} dot>
        {badge.label}
      </Badge>
    )
    return (
      <Container maxWidth="sm">
        <Card title="CursorCloak" hint={NOT_RUNNING} actions={badgeElement} />
      </Container>
    )
  }

  return (
    <Container maxWidth="sm">
      <DeadzoneCard
        status={status}
        onRadiusChange={(radiusPx) => updateSettings({ radiusPx })}
        onCalibrate={calibrate}
      />
      <FilterOptionsCard
        settings={status.settings}
        limits={status.limits}
        onChange={updateSettings}
      />
      {status.mouse && (
        <MouseOffCard
          settings={status.settings}
          limits={status.limits}
          mouse={status.mouse}
          onChange={updateSettings}
          onMouseOff={setMouseOff}
          onPick={pickWakeButton}
        />
      )}
    </Container>
  )
}
