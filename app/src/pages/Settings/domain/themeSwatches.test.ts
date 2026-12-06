import type { Palette, ThemeName } from '@nobs/ui'
import { describe, expect, it } from 'vitest'
import { themeSwatches } from './themeSwatches'

/** A palette with every colour distinct, named after its place, so a test can see which went where. */
const fakePalette = (theme: string): Palette => ({
  background: {
    darker: `#${theme}-darker`,
    default: `#${theme}-default`,
    card: `#${theme}-card`,
    raised: `#${theme}-raised`,
    raisedHover: `#${theme}-raisedHover`,
    popover: `#${theme}-popover`,
  },
  line: {
    subtle: `#${theme}-subtle`,
    hairline: `#${theme}-hairline`,
    mid: `#${theme}-mid`,
    midHover: `#${theme}-midHover`,
    midActive: `#${theme}-midActive`,
  },
  text: { dim: '#dim', mid: '#mid', main: '#main', bright: '#bright' },
  accent: { light: '#a', main: '#a', dark: '#a', warm: '#a' },
  glow: {
    card: `#${theme}-glowCard`,
    instrumentRim: `#${theme}-glowRim`,
  },
  danger: { light: '#d', main: '#d' },
  status: { success: '#s', warning: '#w', yellow: '#y' },
})

const palettes = {
  navy: fakePalette('navy'),
  plum: fakePalette('plum'),
  taupe: fakePalette('taupe'),
  brown: fakePalette('brown'),
} satisfies Record<ThemeName, Palette>

describe('themeSwatches', () => {
  it('gives every option a swatch, in order', () => {
    const options = [
      { name: 'plum', label: 'Plum' },
      { name: 'brown', label: 'Brown' },
    ] as const
    expect(themeSwatches(options, palettes).map((s) => [s.name, s.label])).toEqual([
      ['plum', 'Plum'],
      ['brown', 'Brown'],
    ])
  })

  it("paints each swatch in its own theme's colours", () => {
    const [brown] = themeSwatches([{ name: 'brown', label: 'Brown' }], palettes)
    expect(brown?.background).toBe(
      'linear-gradient(135deg, #brown-glowRim 0%, #brown-glowCard 40%, #brown-card 75%, #brown-default 100%)',
    )
    expect(brown?.borderColor).toBe('#brown-mid')
  })
})
