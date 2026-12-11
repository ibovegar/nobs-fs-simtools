import { Card, Field, Stack, Stepper, Switch } from '@nobs/ui'
import type { CloakLimits, CloakSettings } from '~/pages/Mouse/domain'

interface FilterOptionsCardProps {
  settings: CloakSettings
  limits: CloakLimits
  onChange: (patch: Partial<CloakSettings>) => void
}

const HIDE_AFTER_HELP =
  'After you stop moving the mouse, the cursor keeps following this long, then is held still again.'
const RECENTRE_HELP =
  'How fast the deadzone catches up with a slow drift (the rig tilting the desk). Shorter tolerates more drift; longer lets slow, small moves through sooner.'

/** The filter's other settings, as in the CursorCloak window. */
export function FilterOptionsCard(props: FilterOptionsCardProps) {
  const { settings, limits, onChange } = props

  return (
    <Card title="Filter">
      <Stack gap={4}>
        <Switch
          label="Filter on"
          hint="Off: the mouse is never touched."
          checked={settings.enabled}
          onChange={(enabled) => onChange({ enabled })}
        />
        <Switch
          label="Only while MSFS is in front"
          hint="Elsewhere on the PC the mouse is untouched."
          checked={settings.simOnly}
          onChange={(simOnly) => onChange({ simOnly })}
        />
        <Switch
          label="Let everything through while a button is held"
          hint="For dragging knobs, levers and the camera."
          checked={settings.passWhileButtonHeld}
          onChange={(passWhileButtonHeld) => onChange({ passWhileButtonHeld })}
        />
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
