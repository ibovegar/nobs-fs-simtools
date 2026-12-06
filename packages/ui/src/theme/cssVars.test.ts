import { describe, expect, it } from 'vitest'
import { buildCssVars } from './cssVars'
import { THEME_OPTIONS, themes } from './themes'

describe('buildCssVars scale', () => {
  it('leaves sizes unchanged at scale 1', () => {
    const vars = buildCssVars('comfort')
    expect(vars['--font-size']).toBe('18px')
    expect(vars['--sp-4']).toBe('16px')
    expect(vars['--ui-scale']).toBe('1')
  })

  it('multiplies density tokens and spacing', () => {
    const vars = buildCssVars('comfort', { scale: 1.5 })
    expect(vars['--font-size']).toBe('27px')
    expect(vars['--control-h']).toBe('84px')
    expect(vars['--scrollbar-w']).toBe('18px')
    expect(vars['--sp-4']).toBe('24px')
    expect(vars['--ui-scale']).toBe('1.5')
  })

  it('rounds to a tenth of a pixel', () => {
    expect(buildCssVars('compact', { scale: 1.3 })['--font-size-sm']).toBe('15.6px')
    expect(buildCssVars('compact', { scale: 1.1 })['--font-size']).toBe('14.3px')
  })

  it('text scale multiplies only the fonts, on top of the UI scale', () => {
    const vars = buildCssVars('comfort', { scale: 1.5, textScale: 1.2 })
    expect(vars['--font-size']).toBe('32.4px')
    expect(vars['--font-size-readout']).toBe('79.2px')
    expect(vars['--control-h']).toBe('84px')
    expect(vars['--sp-4']).toBe('24px')
    expect(vars['--text-scale']).toBe('1.2')
  })

  it('leaves colours alone', () => {
    expect(buildCssVars('comfort', { scale: 2 })['--accent']).toBe(themes.plum.accent.light)
  })
})

describe('buildCssVars colours and fonts', () => {
  it('derives alpha variants from the tokens, white written short or long', () => {
    const vars = buildCssVars('comfort')
    expect(vars['--accent-dim']).toBe('rgba(255, 61, 122, 0.14)')
    expect(vars['--popover-rim']).toBe('rgba(255, 255, 255, 0.05)')
    expect(vars['--popover-bg-top']).toMatch(/^rgba\(\d+, \d+, \d+, 0\.96\)$/)
  })

  it('uses the host fonts when given, else its own stacks', () => {
    expect(buildCssVars('comfort', { fonts: { sans: 'Sans' } })['--font-sans']).toBe('Sans')
    expect(buildCssVars('comfort')['--font-mono']).toContain('monospace')
  })
})

describe('buildCssVars themes', () => {
  it('paints plum by default', () => {
    expect(buildCssVars('comfort')['--bg']).toBe(themes.plum.background.default)
  })

  it('paints the chosen theme, sharing the accent', () => {
    const brown = buildCssVars('comfort', { theme: 'brown' })
    expect(brown['--bg']).toBe(themes.brown.background.default)
    expect(brown['--glow-rim']).toBe(themes.brown.glow.instrumentRim)
    expect(brown['--accent']).toBe(buildCssVars('comfort')['--accent'])
  })

  it('offers every theme in the picker', () => {
    expect(THEME_OPTIONS.map((o) => o.name).sort()).toEqual(Object.keys(themes).sort())
  })
})
