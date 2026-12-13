import { DashboardSquare1Outlined } from '@lineiconshq/free-icons'
import { cx, Icon, type IconData, Popover, Stack, Typography } from '@nobs/ui'
import { type KeyboardEvent, type MouseEvent, useState } from 'react'
import styles from './AppsMenu.module.css'

/** One app in the menu (the shape of ~/pages' AppsMenuItem). */
export interface AppsMenuEntry {
  id: string
  label: string
  icon: IconData
  /** Its logo as a picture (an <img>, safe in the sim's browser), shown instead of the icon. */
  logo?: string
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
 * The apps menu in the tab strip: a narrow button, as tall as the tabs, that opens a popover
 * with the companion apps, each its logo and name (as the taskbar's hidden-icons button does in
 * Windows). An app whose program runs opens its page; the others are greyed out.
 */
export function AppsMenu(props: AppsMenuProps) {
  const { items, selected, onOpen } = props
  const [anchor, setAnchor] = useState<HTMLDivElement | null>(null)
  const open = anchor !== null

  const toggle = (event: MouseEvent<HTMLDivElement> | KeyboardEvent<HTMLDivElement>) =>
    setAnchor(open ? null : event.currentTarget)
  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key !== 'Enter' && event.key !== ' ') return
    event.preventDefault()
    toggle(event)
  }
  const choose = (id: string) => {
    setAnchor(null)
    onOpen(id)
  }
  const underline = selected && <span className={styles.underline} aria-hidden />

  return (
    <>
      {/* biome-ignore lint/a11y/useSemanticElements: a div like the toolkit's tabs, since the sim's browser centres a <button>'s content and the underline missed the bottom */}
      <div
        role="button"
        tabIndex={0}
        className={cx(styles.button, (selected || open) && styles.selected)}
        aria-label="Apps"
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={toggle}
        onKeyDown={onKeyDown}
      >
        <span className={styles.content}>
          <Icon icon={DashboardSquare1Outlined} />
          {underline}
        </span>
      </div>
      <Popover
        open={open}
        anchorEl={anchor}
        onClose={() => setAnchor(null)}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
        transformOrigin={{ vertical: 'top', horizontal: 'right' }}
        size="sm"
      >
        <Stack gap={1}>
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

/** An app: its logo and name; tap to open its page. */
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
      {item.logo ? (
        <img src={item.logo} alt="" className={styles.rowIcon} />
      ) : (
        <Icon icon={item.icon} size={24} className={styles.rowIcon} />
      )}
      <Typography component="span" color="bright" noWrap>
        {item.label}
      </Typography>
    </button>
  )
}
