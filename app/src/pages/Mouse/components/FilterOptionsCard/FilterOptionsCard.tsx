import { Card, Field, Stack, Stepper, Switch } from '@nobs/ui'
import type { CloakLimits, CloakSettings } from '~/pages/Mouse/domain'

interface FilterOptionsCardProps {
  settings: CloakSettings
  limits: CloakLimits
  /** The app grows the ring and smooths the aim (CursorCloak 0.5 and later). */
  turbulence: boolean
  onChange: (patch: Partial<CloakSettings>) => void
}

const HIDE_AFTER_HELP =
  'After you stop moving the mouse, the cursor keeps following this long, then is held still again.'
const STEADY_AIM_HELP =
  "While the cursor follows your hand, its movement is smoothed: slow, careful aiming most, so turbulence doesn't throw your aim off; fast moves stay quick. 0 % sends the movement as it came."
const RECENTRE_HELP =
  'How fast the deadzone catches up with a slow drift (the rig tilting the desk). Shorter tolerates more drift; longer lets slow, small moves through sooner.'

/** The filter's other settings, as in the CursorCloak window. */
export function FilterOptionsCard(props: FilterOptionsCardProps) {
  const { settings, limits, turbulence, onChange } = props

  return (
    <Card title="Filter">
      <Stack gap={4}>
        <Switch
          label="Filter on"
          hint="Inside MSFS, in VR: elsewhere the mouse is never touched."
          checked={settings.enabled}
          onChange={(enabled) => onChange({ enabled })}
        />
        <Switch
          label="Let everything through while a button is held"
          hint="For dragging knobs, levers and the camera."
          checked={settings.passWhileButtonHeld}
          onChange={(passWhileButtonHeld) => onChange({ passWhileButtonHeld })}
        />
        {turbulence && (
          <Switch
            label="Grow the ring in turbulence"
            hint="Wider while the rig shakes harder, back to your size a few seconds after it calms."
            checked={settings.adaptive}
            onChange={(adaptive) => onChange({ adaptive })}
          />
        )}
        {turbulence && (
          <Field label="Steady aim" help={STEADY_AIM_HELP}>
            <Stepper
              value={settings.smoothingPct}
              onChange={(smoothingPct) => onChange({ smoothingPct })}
              steps={[10, 30]}
              min={0}
              max={100}
              unit="%"
            />
          </Field>
        )}
        <Field label="Hold again after" help={HIDE_AFTER_HELP}>
          <Stepper
            value={settings.hideAfterMs}
            onChange={(hideAfterMs) => onChange({ hideAfterMs })}
            steps={[100, 500]}
            min={limits.hideAfterMin}
            max={limits.hideAfterMax}
            unit="ms"
          />
        </Field>
        <Field label="Re-centre time" help={RECENTRE_HELP} helpSize="lg">
          <Stepper
            value={settings.recentreMs}
            onChange={(recentreMs) => onChange({ recentreMs })}
            steps={[50, 250]}
            min={limits.recentreMin}
            max={limits.recentreMax}
            unit="ms"
          />
        </Field>
      </Stack>
    </Card>
  )
}
