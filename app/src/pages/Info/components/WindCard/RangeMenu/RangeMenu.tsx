import { Button, Popover, Stack } from '@nobs/ui'
import { useState } from 'react'
import type { RangeChoice, RangeMenu as RangeMenuView, RangeOption } from '~/pages/Info/domain'
import styles from './RangeMenu.module.css'

interface RangeMenuProps {
  menu: RangeMenuView
  onChange: (range: RangeChoice) => void
}

/**
 * The range ring's range, over the graph's top-left corner (so it moves nothing): a button
 * that opens a menu of ranges, Auto or fixed, in short rows so it never needs scrolling.
 */
export function RangeMenu(props: RangeMenuProps) {
  const { menu, onChange } = props
  const [anchor, setAnchor] = useState<HTMLElement | null>(null)

  const choose = (range: RangeChoice) => {
    setAnchor(null)
    onChange(range)
  }

  return (
    <>
      <Button
        variant="soft"
        size="sm"
        className={styles.button}
        aria-haspopup="menu"
        aria-expanded={anchor !== null}
        onClick={(event) => setAnchor(anchor ? null : event.currentTarget)}
      >
        {menu.buttonText}
      </Button>
      <Popover
        open={anchor !== null}
        anchorEl={anchor}
        onClose={() => setAnchor(null)}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'left' }}
        transformOrigin={{ vertical: 'top', horizontal: 'left' }}
        size="lg"
      >
        <Stack gap={1}>
          {menu.rows.map((row) => (
            <RangeRow key={row[0]?.value} options={row} onChoose={choose} />
          ))}
        </Stack>
      </Popover>
    </>
  )
}

interface RangeRowProps {
  options: readonly RangeOption[]
  onChoose: (range: RangeChoice) => void
}

/** One row of the menu: its choices side by side, sharing the width. */
function RangeRow(props: RangeRowProps) {
  const { options, onChoose } = props

  return (
    <Stack direction="row" gap={1}>
      {options.map((option) => (
        <Button
          key={option.value}
          variant="soft"
          selected={option.selected}
          fullWidth
          onClick={() => onChoose(option.value)}
        >
          {option.label}
        </Button>
      ))}
    </Stack>
  )
}
