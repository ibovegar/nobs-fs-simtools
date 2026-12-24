import { KeyboardOutlined } from '@lineiconshq/free-icons'
import { Button, Keypad, Stack, Typography } from '@nobs/ui'
import type { RefObject } from 'react'
import { Dock } from '~/components'
import type { AirportSuggestion, AirportSuggestionGroup } from '~/pages/Info/domain'
import styles from './AirportPicker.module.css'

interface AirportPickerProps {
  query: string
  /** Most recent, then closest; or the matches for what is typed (untitled). */
  groups: readonly AirportSuggestionGroup[]
  /** Under the list: searching, or why it's empty. */
  status: string | undefined
  /** The airport field: kept in view above the docked keypad. */
  fieldRef: RefObject<HTMLInputElement | null>
  onQueryChange: (query: string) => void
  onSelect: (suggestion: AirportSuggestion) => void
  /** Close without picking. */
  onDone: () => void
  /** The keypad is docked; hidden, the whole list is in view (the field's button brings it back). */
  keypadShown: boolean
  onHideKeypad: () => void
}

/**
 * The airport field's dropdown: the suggestions (the most recent airports, then the closest;
 * or the matches for what is typed) as big rows to tap, and an alphanumeric keypad (no keyboard in VR) in a
 * Dock at the bottom of the panel, with the field kept in view above it. The keypad can be
 * hidden to see the whole list.
 */
export function AirportPicker(props: AirportPickerProps) {
  const {
    query,
    groups,
    status,
    fieldRef,
    onQueryChange,
    onSelect,
    onDone,
    keypadShown,
    onHideKeypad,
  } = props
  const statusLine = status && (
    <Typography variant="caption" color="dim">
      {status}
    </Typography>
  )

  const keypad = keypadShown && (
    <Dock keepVisible={fieldRef}>
      <Stack gap={2}>
        <Stack direction="row" justify="end">
          <Button variant="ghost" size="sm" icon={KeyboardOutlined} onClick={onHideKeypad}>
            Hide keyboard
          </Button>
        </Stack>
        <Keypad
          layout="alphanumeric"
          onKey={(key) => onQueryChange(query + key)}
          onBackspace={() => onQueryChange(query.slice(0, -1))}
          onClear={() => onQueryChange('')}
          onDone={onDone}
        />
      </Stack>
    </Dock>
  )

  return (
    <Stack gap={2}>
      {groups.map((group) => (
        <SuggestionGroup key={group.key} group={group} onSelect={onSelect} />
      ))}
      {statusLine}
      {keypad}
    </Stack>
  )
}

interface SuggestionGroupProps {
  group: AirportSuggestionGroup
  onSelect: (suggestion: AirportSuggestion) => void
}

/** A block of suggestions under its title ('Most recent', 'Closest'); matches have none. */
function SuggestionGroup(props: SuggestionGroupProps) {
  const { group, onSelect } = props
  const title = group.title && (
    <Typography variant="label" color="dim">
      {group.title}
    </Typography>
  )

  return (
    <Stack gap={1}>
      {title}
      <Stack gap={0}>
        {group.suggestions.map((s) => (
          <SuggestionRow key={s.key} suggestion={s} onSelect={onSelect} />
        ))}
      </Stack>
    </Stack>
  )
}

interface SuggestionRowProps {
  suggestion: AirportSuggestion
  onSelect: (suggestion: AirportSuggestion) => void
}

/** One airport to tap: its code, its name, its longest runway, and how far it is. */
function SuggestionRow(props: SuggestionRowProps) {
  const { suggestion, onSelect } = props

  return (
    <button type="button" className={styles.row} onClick={() => onSelect(suggestion)}>
      <span className={styles.ident}>{suggestion.ident}</span>
      <span className={styles.name}>{suggestion.name}</span>
      <span className={styles.runway}>{suggestion.runwayText}</span>
      <span className={styles.distance}>{suggestion.distanceText}</span>
    </button>
  )
}
