import { KeyboardOutlined, Search1Outlined } from '@lineiconshq/free-icons'
import { Button, Card, cx, Readout, ReadoutGroup, Stack, Switch, TextInput } from '@nobs/ui'
import { useRef } from 'react'
import type {
  AirportDistances,
  AirportQnh,
  AirportSuggestion,
  AirportSuggestionGroup,
  RangeChoice,
  RangeMenu as RangeMenuView,
  WindView,
} from '~/pages/Info/domain'
import { AirportPicker } from './AirportPicker'
import { RangeMenu } from './RangeMenu'
import styles from './WindCard.module.css'
import { WindCompass } from './WindCompass'

interface WindCardProps {
  view: WindView
  /** The distances to the picked airport (GPS and DME), under the graph; none without one. */
  distances: AirportDistances | undefined
  /** The picked airport's QNH (its METAR), beside the distances. */
  qnh: AirportQnh | undefined
  /** The aircraft's wind is shown (else an airport's). */
  aircraftSelected: boolean
  /** The wind graph is drawn heading up (else north up), for the aircraft or an airport. */
  headingUp: boolean
  onHeadingUpChange: (headingUp: boolean) => void
  /** The flight plan is drawn in the graphic (both views). */
  showPlan: boolean
  onShowPlanChange: (showPlan: boolean) => void
  /** The range ring's range, over the graph: only while the aircraft's view has an ILS. */
  rangeMenu: RangeMenuView | undefined
  onRangeChange: (range: RangeChoice) => void
  /** In the airport field: what is typed while picking, else the last airport (or ''). */
  fieldText: string
  /** The airport dropdown is open. */
  picking: boolean
  /** The dropdown's suggestions: most recent and closest, or the matches for what is typed. */
  suggestionGroups: readonly AirportSuggestionGroup[]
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
  /** While picking: the keypad is docked (else hidden, the field's button shows it). */
  keypadShown: boolean
  onKeypadShownChange: (shown: boolean) => void
}

/**
 * The wind as a graphic (WindCompass, its figures at the arrow), for the aircraft or an
 * airport, with the distances to the airport (GPS and DME) and its QNH under it: the
 * Aircraft button, or the airport field (a tap shows the last airport again; the search
 * button beside it, or the field while empty, opens a dropdown of nearby airports and matches for a
 * code or name typed on its keypad, docked at the bottom of the panel).
 */
export function WindCard(props: WindCardProps) {
  const {
    view,
    distances,
    qnh,
    aircraftSelected,
    headingUp,
    onHeadingUpChange,
    showPlan,
    onShowPlanChange,
    rangeMenu,
    onRangeChange,
    fieldText,
    picking,
    suggestionGroups,
    status,
    onShowAircraft,
    onFieldTap,
    onOpenPicker,
    onFieldBlur,
    onQueryChange,
    onSelectAirport,
    onClosePicker,
    keypadShown,
    onKeypadShownChange,
  } = props
  const fieldRef = useRef<HTMLInputElement>(null)

  const fieldClass = cx(!aircraftSelected && !picking && styles.fieldSelected)
  // Beside the field, always there (the row doesn't change once an airport is picked):
  // opens the dropdown to pick an airport; while picking with the keypad hidden, shows it.
  const keypadHidden = picking && !keypadShown
  const searchButton = keypadHidden ? (
    <Button
      variant="soft"
      icon={KeyboardOutlined}
      aria-label="Show keyboard"
      onClick={() => onKeypadShownChange(true)}
    />
  ) : (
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
  const toggles = (
    <Stack className={styles.toggles} gap={0} align="end">
      <Switch
        className={styles.toggle}
        label="Heading up"
        checked={headingUp}
        onChange={onHeadingUpChange}
      />
      <Switch
        className={styles.toggle}
        label="Show FP"
        checked={showPlan}
        onChange={onShowPlanChange}
      />
    </Stack>
  )
  const rangeButton = rangeMenu && <RangeMenu menu={rangeMenu} onChange={onRangeChange} />
  const qnhReadout = qnh && (
    <Readout
      className={styles.qnh}
      label="QNH"
      help={qnh.help}
      helpSize="lg"
      value={qnh.hpa}
      unit="hPa"
      aside={qnh.inhg}
      asideUnit="inHg"
    />
  )
  // While picking, the list takes the card: no graph or readouts under it.
  const distanceReadouts = !picking && distances && (
    <ReadoutGroup divided>
      <Readout label="GPS" help={distances.gpsHelp} value={distances.gps} unit="nm" />
      <Readout label="DME" help={distances.dmeHelp} helpSize="lg" value={distances.dme} unit="nm" />
      {qnhReadout}
    </ReadoutGroup>
  )
  const picker = picking && (
    <AirportPicker
      query={fieldText}
      groups={suggestionGroups}
      status={status}
      fieldRef={fieldRef}
      onQueryChange={onQueryChange}
      onSelect={onSelectAirport}
      onDone={onClosePicker}
      keypadShown={keypadShown}
      onHideKeypad={() => onKeypadShownChange(false)}
    />
  )
  const graph = !picking && (
    <div className={styles.graph}>
      <WindCompass view={view} />
      {rangeButton}
      {toggles}
    </div>
  )

  return (
    <Card className={styles.card}>
      <Stack gap={3} grow>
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
        {graph}
        {distanceReadouts}
      </Stack>
    </Card>
  )
}
