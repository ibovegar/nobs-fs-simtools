import { cx, Typography } from '@nobs/ui'
import type { ThemeSwatchModel } from '~/pages/Settings/domain'
import styles from './ThemeSwatch.module.css'

interface ThemeSwatchProps {
  swatch: ThemeSwatchModel
  /** The theme in use: ringed in the accent. */
  selected: boolean
  onSelect: () => void
}

/**
 * A colour theme as a round button: a circle painted in the theme's own colours, its name
 * under it. The whole button (circle and name) is the hit target.
 */
export function ThemeSwatch(props: ThemeSwatchProps) {
  const { swatch, selected, onSelect } = props
  const circleStyle = { background: swatch.background, borderColor: swatch.borderColor }
  const labelColor = selected ? 'bright' : 'mid'

  return (
    <button
      type="button"
      className={cx(styles.swatch, selected && styles.selected)}
      aria-pressed={selected}
      onClick={onSelect}
    >
      <span className={styles.ring}>
        <span className={styles.circle} style={circleStyle} />
      </span>
      <Typography variant="caption" color={labelColor}>
        {swatch.label}
      </Typography>
    </button>
  )
}
