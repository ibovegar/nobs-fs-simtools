import { Button, Card } from '@nobs/ui'
import type { FlightPlanMessageView } from '~/pages/InFlight/domain'

interface FlightPlanMessageProps {
  message: FlightPlanMessageView
  onReload: () => void
}

/** Why there's no profile to show: no sim, still loading, or no flight plan. */
export function FlightPlanMessage(props: FlightPlanMessageProps) {
  const { message, onReload } = props
  const reloadButton = message.canReload && (
    <Button size="sm" variant="ghost" onClick={onReload}>
      Reload
    </Button>
  )

  return <Card title={message.title} hint={message.text} actions={reloadButton || undefined} />
}
