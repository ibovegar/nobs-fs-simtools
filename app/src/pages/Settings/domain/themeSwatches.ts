import type { Palette, ThemeName } from '@nobs/ui'

/** A theme as a round swatch: its name, and the colours that paint the circle. */
export interface ThemeSwatchModel {
  name: ThemeName
  label: string
  /** The circle's fill: the theme's glows fading into its card and page colours. */
  background: string
  /** Its rim: the theme's mid line colour. */
  borderColor: string
}

/**
 * The swatches for a theme picker, in the given order: each a diagonal fade from the theme's
 * lit rim and glow into its card and page colours, so the circle reads like the theme itself.
 */
export function themeSwatches(
  options: readonly { name: ThemeName; label: string }[],
  palettes: Readonly<Record<ThemeName, Palette>>,
): ThemeSwatchModel[] {
  return options.map(({ name, label }) => {
    const p = palettes[name]
    return {
      name,
      label,
      background: `linear-gradient(135deg, ${p.glow.instrumentRim} 0%, ${p.glow.card} 40%, ${p.background.card} 75%, ${p.background.default} 100%)`,
      borderColor: p.line.mid,
    }
  })
}
