import { spacing } from './spacing'
import { DEFAULT_THEME, type ThemeName, themes } from './themes'
import {
  type Density,
  type DensityTokens,
  densityTokens,
  type ThemeTokens,
  themeTokens,
} from './tokens'

/** The red, green and blue of a #rgb or #rrggbb colour. */
const hexChannels = (hex: string) => {
  const digits =
    hex.length === 4 ? `${hex[1]}${hex[1]}${hex[2]}${hex[2]}${hex[3]}${hex[3]}` : hex.slice(1)
  return [0, 2, 4].map((i) => Number.parseInt(digits.slice(i, i + 2), 16))
}

// Derived alpha variants are computed here rather than with CSS `color-mix()`, which
// older embedded browsers (e.g. the sim's Coherent UI engine) don't support.
const hexToRgba = (hex: string, alpha: number) => {
  const [r, g, b] = hexChannels(hex)
  return `rgba(${r}, ${g}, ${b}, ${alpha})`
}

/** Mix two hex colours: `amount` 0 is `a`, 1 is `b`. */
const mixHex = (a: string, b: string, amount: number) => {
  const from = hexChannels(a)
  const to = hexChannels(b)
  const mixed = from.map((c, i) =>
    Math.round(c + ((to[i] ?? c) - c) * amount)
      .toString(16)
      .padStart(2, '0'),
  )
  return `#${mixed.join('')}`
}

/** How far the glow's corner colour is toned toward the card colour: it stays a soft glow. */
const CARD_GLOW_DIM = 0.35
/** Where the glow's in-between colours sit on the fade (0 the corner, 1 the card colour). */
const CARD_GLOW_STEPS = [0.2, 0.4, 0.6, 0.8]

/**
 * The highlighted cards' glow: its corner colour (the theme's glow, toned down a little) and
 * four in-between colours toward the card colour along an S-curve (smoothstep), so the
 * gradient eases in and out with no visible edge.
 */
function cardGlowVars(t: ThemeTokens): Record<string, string> {
  const corner = mixHex(t.cardGlow, t.bgCard, CARD_GLOW_DIM)
  const vars: Record<string, string> = { '--card-glow': corner }
  CARD_GLOW_STEPS.forEach((x, i) => {
    const eased = x * x * (3 - 2 * x)
    vars[`--card-glow-${i + 1}`] = mixHex(corner, t.bgCard, eased)
  })
  return vars
}

function colorVars(t: ThemeTokens): Record<string, string> {
  return {
    '--bg': t.bg,
    '--bg-darker': t.bgDarker,
    '--bg-panel': t.bgPanel,
    '--bg-card': t.bgCard,
    '--bg-raised': t.bgRaised,
    '--bg-card-hi': t.bgCardHi,
    // Popovers (help tooltips): glass without blur (the sim has no backdrop-filter): a deep
    // tint darker than the cards, a touch lighter at the top, nearly opaque, with a faint rim
    // that is brighter along the top edge.
    '--popover-bg-top': hexToRgba(mixHex(t.bgPopover, t.textBright, 0.035), 0.96),
    '--popover-bg': hexToRgba(t.bgPopover, 0.94),
    '--popover-rim': hexToRgba(t.textBright, 0.05),
    '--popover-rim-top': hexToRgba(t.textBright, 0.1),

    '--border': t.border,
    '--border-subtle': t.borderSubtle,
    '--border-mid': t.borderMid,
    '--border-hover': t.borderHover,
    '--border-active': t.borderActive,

    '--text-dim': t.textDim,
    '--text-mid': t.textMid,
    '--text': t.text,
    '--text-bright': t.textBright,

    '--accent': t.accent,
    '--accent-main': t.accentMain,
    '--accent-dark': t.accentDark,
    '--accent-warm': t.accentWarm,
    '--accent-dim': hexToRgba(t.accentMain, 0.14),
    // Hover tint for accent-coloured controls; stronger than --accent-dim so it reads.
    '--accent-hover': hexToRgba(t.accentMain, 0.3),
    // Hover on a control that is already tinted with --accent-hover.
    '--accent-hover-strong': hexToRgba(t.accentMain, 0.5),
    '--accent-glow': hexToRgba(t.accent, 0.5),
    '--on-accent': t.onAccent,

    '--danger': t.danger,
    '--danger-main': t.dangerMain,
    '--danger-dim': hexToRgba(t.dangerMain, 0.14),
    '--danger-hover': hexToRgba(t.dangerMain, 0.3),

    '--green': t.green,
    '--green-dim': hexToRgba(t.green, 0.15),

    '--warning': t.warning,
    '--warning-dim': hexToRgba(t.warning, 0.15),

    '--yellow': t.yellow,

    // Highlighted cards (Card / Section `glow`, see styles/glow.module.css).
    ...cardGlowVars(t),
    '--glow-rim': t.glowRim,
  }
}

/** Each theme's colours, built the first time the theme is used. */
const colorVarsCache: Partial<Record<ThemeName, Record<string, string>>> = {}
const colorVarsFor = (theme: ThemeName) => {
  const cached = colorVarsCache[theme]
  if (cached) return cached
  const built = colorVars(themeTokens(themes[theme]))
  colorVarsCache[theme] = built
  return built
}

/**
 * Multiply a px length ('18px') by the UI scale, rounded to a tenth of a pixel so text and
 * edges stay crisp.
 */
const scalePx = (value: string, scale: number) =>
  scale === 1 ? value : `${Math.round(Number.parseFloat(value) * scale * 10) / 10}px`

function densityVars(d: DensityTokens, scale: number, textScale: number): Record<string, string> {
  const px = (value: string) => scalePx(value, scale)
  const font = (value: string) => scalePx(value, scale * textScale)
  return {
    '--control-h': px(d.controlHeight),
    '--control-h-lg': px(d.controlHeightLg),
    '--font-size': font(d.fontSize),
    '--font-size-sm': font(d.fontSizeSm),
    '--font-size-lg': font(d.fontSizeLg),
    '--font-size-label': font(d.fontSizeLabel),
    '--font-size-readout': font(d.fontSizeReadout),
    '--radius': px(d.radius),
    '--radius-sm': px(d.radiusSm),
    '--icon-size': px(d.iconSize),
    '--scrollbar-w': px(d.scrollbarWidth),
  }
}

// A plain loop rather than Object.fromEntries (ES2019), which older embedded browsers lack.
function spacingVars(scale: number): Record<string, string> {
  const vars: Record<string, string> = {}
  for (const [key, value] of Object.entries(spacing)) vars[`--sp-${key}`] = scalePx(value, scale)
  return vars
}

const DEFAULT_FONT_SANS = '"Segoe UI", system-ui, Roboto, sans-serif'
const DEFAULT_FONT_MONO = 'Consolas, "Roboto Mono", "Courier New", monospace'

/**
 * Font stacks, overridable by the host. Embedded browsers often only know the fonts their
 * host declares (MSFS: "Roboto-Regular", "RobotoMono-Regular") — a stack of unknown names
 * falls back to a font that may lack glyphs such as "—" or "°", which then render as boxes.
 */
export interface ThemeFonts {
  sans?: string
  mono?: string
}

export interface CssVarsOptions {
  /** The colour theme. Default 'plum'. */
  theme?: ThemeName
  /** Font stacks, see ThemeFonts. */
  fonts?: ThemeFonts
  /**
   * Multiplies every size (density tokens and the spacing scale), e.g. 1.5 for a
   * high-resolution VR headset where the UI otherwise renders small. Default 1.
   */
  scale?: number
  /** Multiplies the font sizes only, on top of `scale`. Default 1. */
  textScale?: number
}

/**
 * Every CSS custom property for a density and colour theme. Component CSS scales its own fixed sizes with
 * `calc(24px * var(--ui-scale))` (text: `var(--text-scale)` too).
 */
export function buildCssVars(
  density: Density,
  options: CssVarsOptions = {},
): Record<string, string> {
  const { theme = DEFAULT_THEME, fonts = {}, scale = 1, textScale = 1 } = options
  return {
    ...colorVarsFor(theme),
    ...densityVars(densityTokens[density], scale, textScale),
    ...spacingVars(scale),
    '--ui-scale': String(scale),
    '--text-scale': String(textScale),
    '--font-sans': fonts.sans || DEFAULT_FONT_SANS,
    '--font-mono': fonts.mono || DEFAULT_FONT_MONO,
  }
}

/** Write the CSS custom properties onto an element (default: `<html>`). */
export function applyCssVars(
  density: Density,
  target: HTMLElement = document.documentElement,
  options: CssVarsOptions = {},
) {
  target.style.colorScheme = 'dark'
  for (const [key, value] of Object.entries(buildCssVars(density, options))) {
    target.style.setProperty(key, value)
  }
}
