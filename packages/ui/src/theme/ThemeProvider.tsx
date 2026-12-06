import { createContext, type ReactNode, use, useLayoutEffect, useMemo } from 'react'
import { applyCssVars, type ThemeFonts } from './cssVars'
import { DEFAULT_THEME, type ThemeName } from './themes'
import type { Density } from './tokens'

interface ThemeContextValue {
  /** The colour theme in use (colours read from CSS change with it). */
  theme: ThemeName
  density: Density
  /** UI scale (1 = 100%). Drawings sized in px (SVG charts) multiply by it. */
  scale: number
  /** Text size on top of `scale` (1 = 100%). */
  textScale: number
}

const ThemeContext = createContext<ThemeContextValue | null>(null)

interface ThemeProviderProps {
  /** The colour theme, see themes.ts. Default 'plum'. */
  theme?: ThemeName
  density?: Density
  /**
   * Multiplies every size (fonts, controls, spacing), e.g. 1.5 when a high-resolution VR
   * headset renders the UI small. Default 1.
   */
  scale?: number
  /** Multiplies the font sizes only, on top of `scale`. Default 1. */
  textScale?: number
  /** Override the sans / mono font stacks, e.g. with fonts only the host provides. */
  fonts?: ThemeFonts
  children: ReactNode
}

/**
 * Paints the Nobs theme (a colour theme from themes.ts, at a density and scale) as CSS custom
 * properties on `<html>` and exposes it to descendants via `useTheme()`. It is controlled:
 * persisting the user's choices is the host app's job, so the toolkit stays storage-agnostic.
 */
export function ThemeProvider(props: ThemeProviderProps) {
  const {
    theme = DEFAULT_THEME,
    density = 'compact',
    scale = 1,
    textScale = 1,
    fonts,
    children,
  } = props
  const fontSans = fonts?.sans
  const fontMono = fonts?.mono

  useLayoutEffect(() => {
    applyCssVars(density, document.documentElement, {
      theme,
      fonts: { sans: fontSans, mono: fontMono },
      scale,
      textScale,
    })
  }, [theme, density, fontSans, fontMono, scale, textScale])

  const value = useMemo(
    () => ({ theme, density, scale, textScale }),
    [theme, density, scale, textScale],
  )
  return <ThemeContext value={value}>{children}</ThemeContext>
}

export function useTheme(): ThemeContextValue {
  const ctx = use(ThemeContext)
  if (!ctx) throw new Error('useTheme() must be used inside <ThemeProvider>')
  return ctx
}
