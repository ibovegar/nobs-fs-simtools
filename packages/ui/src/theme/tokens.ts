import type { Palette } from './themes'

/**
 * The semantic colours: what each palette colour is for. Everything component CSS consumes
 * (via `var(--token)`) is derived from these in cssVars.ts, for the theme in use.
 */
export interface ThemeTokens {
  bg: string
  /** The header strip and the darkest wells (switch and segmented-control tracks). */
  bgDarker: string
  bgPanel: string
  bgCard: string
  /** Raised controls: soft buttons, accent icon buttons, a hovered tab. */
  bgRaised: string
  /** A raised surface hovered or selected (also hover on quiet controls). */
  bgCardHi: string
  /** Popovers (help tooltips): drawn as glass, see --popover-bg. */
  bgPopover: string
  border: string
  /** The outline of a card, section or disclosure: quieter than `border`. */
  borderSubtle: string
  borderMid: string
  /** A scrollbar thumb under the pointer, and while dragged. */
  borderHover: string
  borderActive: string
  textDim: string
  textMid: string
  text: string
  textBright: string
  accent: string
  accentMain: string
  accentDark: string
  /** The warm end of the accent gradient (the selected tab's underline). */
  accentWarm: string
  /** Text on filled accent / danger surfaces. */
  onAccent: string
  danger: string
  dangerMain: string
  green: string
  warning: string
  yellow: string
  /**
   * The theme's glow colour: the corner a highlighted card's glow starts from (Card / Section
   * `glow`), and the glow of instruments (the wind compass, the flight plan profile's fill).
   */
  cardGlow: string
  /** The rim line of a glowing dial (the wind compass). */
  glowRim: string
}

/** The roles for a theme's palette. */
export const themeTokens = (p: Palette): ThemeTokens => ({
  bg: p.background.default,
  bgDarker: p.background.darker,
  bgPanel: p.background.card,
  bgCard: p.background.card,
  bgRaised: p.background.raised,
  bgCardHi: p.background.raisedHover,
  bgPopover: p.background.popover,
  border: p.line.hairline,
  borderSubtle: p.line.subtle,
  borderMid: p.line.mid,
  borderHover: p.line.midHover,
  borderActive: p.line.midActive,
  textDim: p.text.dim,
  textMid: p.text.mid,
  text: p.text.main,
  textBright: p.text.bright,
  accent: p.accent.light,
  accentMain: p.accent.main,
  accentDark: p.accent.dark,
  accentWarm: p.accent.warm,
  onAccent: p.text.bright,
  danger: p.danger.light,
  dangerMain: p.danger.main,
  green: p.status.success,
  warning: p.status.warning,
  yellow: p.status.yellow,
  cardGlow: p.glow.card,
  glowRim: p.glow.instrumentRim,
})

/**
 * Density scales the interactive sizes. `comfort` targets VR (big hit targets read at
 * arm's length with a controller laser); `compact` targets a mouse on a monitor.
 */
export type Density = 'comfort' | 'compact'

export interface DensityTokens {
  controlHeight: string
  controlHeightLg: string
  fontSize: string
  fontSizeSm: string
  fontSizeLg: string
  fontSizeLabel: string
  fontSizeReadout: string
  radius: string
  /** Corner radius for small controls (e.g. 24px icon buttons), where `radius` reads round. */
  radiusSm: string
  iconSize: string
  /**
   * Width of ScrollArea's scrollbar (track and draggable thumb). Slim: dragging the page
   * scrolls it too, so the bar needn't be a big target.
   */
  scrollbarWidth: string
}

export const densityTokens: Record<Density, DensityTokens> = {
  comfort: {
    controlHeight: '56px',
    controlHeightLg: '72px',
    fontSize: '18px',
    fontSizeSm: '15px',
    fontSizeLg: '22px',
    fontSizeLabel: '12px',
    fontSizeReadout: '44px',
    radius: '10px',
    radiusSm: '5px',
    iconSize: '26px',
    scrollbarWidth: '12px',
  },
  compact: {
    controlHeight: '36px',
    controlHeightLg: '48px',
    fontSize: '13px',
    fontSizeSm: '12px',
    fontSizeLg: '15px',
    fontSizeLabel: '9px',
    fontSizeReadout: '30px',
    radius: '8px',
    radiusSm: '4px',
    iconSize: '18px',
    scrollbarWidth: '10px',
  },
}
