import { Search1Outlined } from '@lineiconshq/free-icons'
import { Button, Card, cx, Readout, ReadoutGroup, Stack, Switch, TextInput } from '@nobs/ui'
import { useRef } from 'react'
import type { AirportDistances, AirportSuggestion, WindView } from '~/pages/Info/domain'
import { AirportPicker } from './AirportPicker'
import styles from './WindCard.module.css'
import { WindCompass } from './WindCompass'

interface WindCardProps {
  view: WindView
  /** The distances to the picked airport (GPS and DME), under the graph; none without one. */
  distances: AirportDistances | undefined
  /** The aircraft's wind is shown (else an airport's). */
  aircraftSelected: boolean
  /** The wind graph is drawn heading up (else north up), for the aircraft or an airport. */
  headingUp: boolean
  onHeadingUpChange: (headingUp: boolean) => void
  /** In the airport field: what is typed while picking, else the last airport (or ''). */
  fieldText: string
  /** The airport dropdown is open. */
  picking: boolean
  suggestions: readonly AirportSuggestion[]
  status: string | undefined
  onShowAircraft: () => void
  /** The field was tapped: show its airport, or (none yet) open the dropdown. */
  onFieldTap: () => void
  /** The search button beside the field: open the dropdown. */
  onOpenPicker: () => void
  onFieldBlur: () => void
  onQueryChange: (query: string) => void
  onSelectAirport: (suggestion: AirportSuggestion) => void
  onClosePicker: () => void
}

/**
 * The wind as a graphic (WindCompass, its figures at the arrow), for the aircraft or an
 * airport, with the distances to the airport (GPS and DME) under it: the
 * Aircraft button, or the airport field (a tap shows the last airport again; the search
 * button beside it, or the field while empty, opens a dropdown of nearby airports and matches for a
 * code or name typed on its keypad, docked at the bottom of the panel).
 */
export function WindCard(props: WindCardProps) {
  const {
    view,
    distances,
    aircraftSelected,
    headingUp,
    onHeadingUpChange,
    fieldText,
    picking,
    suggestions,
    status,
    onShowAircraft,
    onFieldTap,
    onOpenPicker,
    onFieldBlur,
    onQueryChange,
    onSelectAirport,
    onClosePicker,
  } = props
  const fieldRef = useRef<HTMLInputElement>(null)

  const fieldClass = cx(!aircraftSelected && !picking && styles.fieldSelected)
  // Beside the field, always there (the row doesn't change once an airport is picked):
  // opens the dropdown to pick an airport.
  const searchButton = (
    <Button
      variant="soft"
      icon={Search1Outlined}
      aria-label="Find an airport"
      onClick={onOpenPicker}
    />
  )
  // A switch in the graph's top-right corner: your heading at the top, the compass (or an
  // airport's runways, as seen from the cockpit) turning as you turn. Over the graph, so it
  // moves nothing.
  const headingUpSwitch = (
    <Switch
      className={styles.headingUp}
      label="Heading up"
      checked={headingUp}
      onChange={onHeadingUpChange}
    />
  )
  const distanceReadouts = distances && (
    <ReadoutGroup divided>
      <Readout label="GPS" help={distances.gpsHelp} value={distances.gps} unit="nm" />
      <Readout label="DME" help={distances.dmeHelp} helpSize="lg" value={distances.dme} unit="nm" />
    </ReadoutGroup>
  )
  const picker = picking && (
    <AirportPicker
      query={fieldText}
      suggestions={suggestions}
      status={status}
      fieldRef={fieldRef}
      onQueryChange={onQueryChange}
      onSelect={onSelectAirport}
      onDone={onClosePicker}
    />
  )

  return (
    <Card>
      <Stack gap={3}>
        <Stack direction="row" align="center" gap={2}>
          <Button variant="soft" selected={aircraftSelected} onClick={onShowAircraft}>
            Aircraft
          </Button>
          <Stack grow>
            <TextInput
              ref={fieldRef}
              className={fieldClass}
              value={fieldText}
              placeholder="Airport: code or name"
              aria-label="Airport"
              autoComplete="off"
              spellCheck={false}
              readOnly={!picking}
              onClick={onFieldTap}
              onBlur={onFieldBlur}
              onChange={(event) => onQueryChange(event.target.value)}
            />
          </Stack>
          {searchButton}
        </Stack>
        {picker}
        <div className={styles.graph}>
          <WindCompass view={view} />
          {headingUpSwitch}
        </div>
        {distanceReadouts}
      </Stack>
    </Card>
  )
}
