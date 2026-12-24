import { Button, Card, Keypad, Readout, Stack } from '@nobs/ui'
import { useState } from 'react'
import { applySimbriefIdKey, isSimbriefIdFull } from '~/pages/Settings/domain'

interface SimbriefCardProps {
  pilotId: string
  onChange: (pilotId: string) => void
}

const DIGITS = ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9']

/**
 * The SimBrief Pilot ID (the number in SimBrief's Account Settings), with a button that
 * opens a numeric keypad (no typing in VR). Saved on every key; Done folds the keypad.
 */
export function SimbriefCard(props: SimbriefCardProps) {
  const { pilotId, onChange } = props
  // UI-only: whether the keypad is open. Not saved, it starts folded.
  const [editing, setEditing] = useState(false)

  const changeButton = !editing && (
    <Button variant="soft" onClick={() => setEditing(true)}>
      {pilotId ? 'Change' : 'Set'}
    </Button>
  )
  const keypad = editing && (
    <Keypad
      layout="numeric"
      disabledKeys={isSimbriefIdFull(pilotId) ? DIGITS : []}
      onKey={(key) => onChange(applySimbriefIdKey(pilotId, key))}
      onBackspace={() => onChange(pilotId.slice(0, -1))}
      onClear={() => onChange('')}
      onDone={() => setEditing(false)}
    />
  )

  return (
    <Card
      title="SimBrief"
      hint="When the sim has no flight plan, SimTools uses your latest SimBrief flight plan. Your Pilot ID is in SimBrief's Account Settings."
    >
      <Stack direction="row" align="center" gap={3}>
        <Stack grow>
          <Readout label="Pilot ID" value={pilotId || '—'} />
        </Stack>
        {changeButton}
      </Stack>
      {keypad}
    </Card>
  )
}
