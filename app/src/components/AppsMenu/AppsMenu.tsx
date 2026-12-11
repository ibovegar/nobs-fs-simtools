import { DashboardSquare1Outlined } from '@lineiconshq/free-icons'
import { cx, Icon, type IconData, Popover, Stack, Typography } from '@nobs/ui'
import { type MouseEvent, useState } from 'react'
import styles from './AppsMenu.module.css'

/** One app in the menu (the shape of ~/pages' AppsMenuItem). */
export interface AppsMenuEntry {
  id: string
  label: string
  icon: IconData
  caption: string
  /** It can be opened now (its app runs); else it is shown greyed out. */
  available: boolean
}

interface AppsMenuProps {
  items: readonly AppsMenuEntry[]
  /** An app's page is open: the button is drawn like a selected tab. */
  selected: boolean
  onOpen: (id: string) => void
}

/**
 * The apps menu in the tab strip: a square button, like an icon-only tab, that opens a popover
 * with the companion apps (as the taskbar's hidden-icons button does in Windows). An app whose
 * program runs opens its page; the others are greyed out and say why.
 */
export function AppsMenu(props: AppsMenuProps) {
  const { items, selected, onOpen } = props
  const [anchor, setAnchor] = useState<HTMLButtonElement | null>(null)
  const open = anchor !== null

  const toggle = (event: MouseEvent<HTMLButtonElement>) =>
    setAnchor(open ? null : event.currentTarget)
  const choose = (id: string) => {
    setAnchor(null)
    onOpen(id)
  }
  const underline = selected && <span className={styles.underline} aria-hidden />

  return (
    <>
      <button
        type="button"
        className={cx(styles.button, (selected || open) && styles.selected)}
        aria-label="Apps"
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={toggle}
      >
        <span className={styles.content}>
          <Icon icon={DashboardSquare1Outlined} />
          {underline}
        </span>
      </button>
      <Popover
        open={open}
        anchorEl={anchor}
        onClose={() => setAnchor(null)}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
        transformOrigin={{ vertical: 'top', horizontal: 'right' }}
        size="md"
      >
        <Stack gap={1}>
          <Typography variant="label" color="dim">
            Apps
          </Typography>
          {items.map((item) => (
            <AppsMenuRow key={item.id} item={item} onChoose={choose} />
          ))}
        </Stack>
      </Popover>
    </>
  )
}

interface AppsMenuRowProps {
  item: AppsMenuEntry
  onChoose: (id: string) => void
}

/** An app: its logo, name and a line about it; tap to open its page. */
function AppsMenuRow(props: AppsMenuRowProps) {
  const { item, onChoose } = props

  return (
    <button
      type="button"
      role="menuitem"
      className={styles.row}
      disabled={!item.available}
      onClick={() => onChoose(item.id)}
    >
      <Icon icon={item.icon} size={32} className={styles.rowIcon} />
      <Stack gap={0}>
        <Typography component="span" color="bright">
          {item.label}
        </Typography>
        <Typography variant="caption" color="dim" component="span">
          {item.caption}
        </Typography>
      </Stack>
    </button>
  )
}
