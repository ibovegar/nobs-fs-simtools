import { Badge, Button, Card, Field, SegmentedControl, Stack, Stepper, Typography } from '@nobs/ui'
import {
  type CloakLimits,
  type CloakMouse,
  type CloakSettings,
  helperNotice,
  type MouseOffMode,
  mouseNowView,
  pickLabel,
  wakeButtonText,
} from '~/pages/Mouse/domain'

interface MouseOffCardProps {
  settings: CloakSettings
  limits: CloakLimits
  mouse: CloakMouse
  onChange: (patch: Partial<CloakSettings>) => void
  onMouseOff: (off: boolean) => void
  onPick: () => void
}

const MODES = [
  { value: 'never', label: 'Never' },
  { value: 'button', label: 'By the button' },
  { value: 'idle', label: 'When idle' },
] as const satisfies readonly { value: MouseOffMode; label: string }[]

const HINT =
  'MSFS wakes its cursor on any movement the mouse reports, however small. Turned off, the mouse reports nothing; a button on your HOTAS or yoke turns it back on.'

const IDLE_HELP =
  'Turned off after this long without a deliberate move (a move past the ring, a click, the wheel), while MSFS is in front.'

/**
 * Turning the mouse off, as in the CursorCloak window: the mode, the idle time, the wake button
 * (Pick listens for the next button pressed), and turning it on or off now (with the VR
 * controllers: the mouse's own buttons are off with it). The admin setup is done on the desktop.
 */
export function MouseOffCard(props: MouseOffCardProps) {
  const { settings, limits, mouse, onChange, onMouseOff, onPick } = props
  const now = mouseNowView(settings, mouse)
  const notice = settings.mouseOff !== 'never' ? helperNotice(mouse) : undefined
  const badge = (
    <Badge tone={now.tone} dot>
      {now.label}
    </Badge>
  )

  return (
    <Card title="Turn the mouse off" hint={HINT} actions={badge}>
      <Stack gap={4}>
        <SegmentedControl
          label="Turn the mouse off"
          options={MODES}
          value={settings.mouseOff}
          onChange={(mouseOff) => onChange({ mouseOff })}
        />
        {settings.mouseOff === 'idle' && (
          <Field label="Idle for" help={IDLE_HELP}>
            <Stepper
              value={Math.round(settings.mouseOffAfterMs / 1000)}
              onChange={(seconds) => onChange({ mouseOffAfterMs: seconds * 1000 })}
              steps={[1, 5]}
              min={limits.mouseOffAfterMin / 1000}
              max={limits.mouseOffAfterMax / 1000}
              unit="s"
            />
          </Field>
        )}
        <Field label="Wake button">
          <Stack direction="row" gap={3} align="center">
            <Typography variant="caption" color={mouse.picking ? 'accent' : 'mid'}>
              {wakeButtonText(settings, mouse)}
            </Typography>
            <Button variant="soft" size="sm" disabled={mouse.picking} onClick={onPick}>
              {pickLabel(settings, mouse)}
            </Button>
          </Stack>
        </Field>
        {notice && (
          <Typography variant="caption" color="warning">
            {notice}
          </Typography>
        )}
        <Typography variant="caption" color="mid">
          {now.description}
        </Typography>
        {settings.mouseOff !== 'never' && (
          <Button
            variant="soft"
            fullWidth
            disabled={!mouse.off && mouse.blocker !== null}
            onClick={() => onMouseOff(!mouse.off)}
          >
            {mouse.off ? 'Turn the mouse on' : 'Turn the mouse off now'}
          </Button>
        )}
      </Stack>
    </Card>
  )
}
